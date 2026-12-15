#!/usr/bin/env python3
import argparse
from contextlib import closing
from datetime import datetime, timedelta, timezone
import fcntl
import json
import os
from pathlib import Path
import re
import sqlite3
import subprocess
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import uuid4


LABELS = {
    "listing_created": "Yeni ilan açıldı",
    "listing_active": "İlan yayına alındı",
    "bank_reported": "Havale bildirildi, doğrulama bekliyor",
    "completed": "Ödeme doğrulandı",
    "review": "Ödeme inceleme bekliyor",
    "refunded": "İade tamamlandı",
    "setup_probe": "Telegram kurulum testi",
}
PANEL = "https://panel.paketjet.com/admin/"
TELEGRAM_KEYS = (
    "telegram_notifications_enabled", "telegram_bot_token", "telegram_default_chat_id",
)


def mysql(query):
    result = subprocess.run(
        ["/usr/bin/mysql", "--batch", "--raw", "--skip-column-names", "paketjet"],
        input="SET time_zone = '+00:00'; START TRANSACTION READ ONLY;\n" + query + "\nCOMMIT;",
        text=True, capture_output=True, timeout=20, check=False,
    )
    if result.returncode:
        raise RuntimeError("PaketJet olay kaynağı sorgulanamadı")
    return [json.loads(line) for line in result.stdout.splitlines()]


def stamp(value):
    return value.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")


def fetch_events(start, end):
    lower, upper = stamp(start), stamp(end)
    return mysql(f"""
SELECT JSON_OBJECT('id', CONCAT('listing:', id), 'entity', id, 'kind', 'listing_created',
                   'time', created_at, 'state', status)
FROM ilanlar
WHERE is_sample = 0 AND created_at >= '{lower}' AND created_at < '{upper}'
UNION ALL
SELECT JSON_OBJECT('id', CONCAT('listing-event:', e.id), 'entity', e.ilan_id, 'kind', 'listing_active',
                   'time', e.created_at, 'state', i.status)
FROM listing_events e JOIN ilanlar i ON i.id = e.ilan_id
WHERE i.is_sample = 0 AND e.status = 'active' AND NOT (e.previous_status <=> 'active')
  AND e.created_at >= '{lower}' AND e.created_at < '{upper}'
UNION ALL
SELECT JSON_OBJECT('id', CONCAT('payment:', e.id), 'entity', e.payment_ref, 'kind', e.event,
                   'time', e.created_at, 'state', s.state, 'amount', CAST(s.amount AS CHAR),
                   'provider', s.provider, 'purchase', s.kind)
FROM payment_events e JOIN payment_sessions s ON s.payment_ref = e.payment_ref
WHERE s.provider <> 'bank_test' AND e.event IN ('bank_reported', 'completed', 'review', 'refunded')
  AND e.created_at >= '{lower}' AND e.created_at < '{upper}';
""")


def open_queue(state):
    db = sqlite3.connect(state / "queue.sqlite3", timeout=10)
    db.row_factory = sqlite3.Row
    db.executescript("""
        CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS events (
            id TEXT PRIMARY KEY, occurred_at TEXT NOT NULL, payload TEXT NOT NULL,
            lola_reviewed_at TEXT, telegram_message_id INTEGER
        );
    """)
    return db


def collect(db):
    now = datetime.now(timezone.utc)
    with db:
        db.execute("INSERT OR IGNORE INTO metadata VALUES ('started', ?)", (now.isoformat(),))
        db.execute("INSERT OR IGNORE INTO metadata VALUES ('cursor', ?)", (now.isoformat(),))
    state = dict(db.execute("SELECT key, value FROM metadata"))
    start = max(datetime.fromisoformat(state["started"]),
                datetime.fromisoformat(state["cursor"]) - timedelta(minutes=5))
    if start >= now:
        return 0
    events = fetch_events(start, now)
    before = db.total_changes
    with db:
        db.executemany("INSERT OR IGNORE INTO events (id, occurred_at, payload) VALUES (?, ?, ?)",
                       [(e["id"], e["time"], json.dumps(e, ensure_ascii=False)) for e in events])
        inserted = db.total_changes - before
        db.execute("UPDATE metadata SET value = ? WHERE key = 'cursor'", (now.isoformat(),))
    return inserted


def telegram_call(token, method, data):
    request = Request(f"https://api.telegram.org/bot{token}/{method}", data=json.dumps(data).encode(),
                      headers={"Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=10) as response:
            result = json.load(response)
    except HTTPError as error:
        raise RuntimeError(f"Telegram HTTP {error.code}") from None
    except (URLError, TimeoutError, ValueError):
        raise RuntimeError("Telegram yanıtı alınamadı") from None
    if result.get("ok") is not True:
        raise RuntimeError("Telegram gönderimi onaylamadı")
    return result["result"]


def send_telegram(db):
    settings = {}
    for row in mysql("""
        SELECT JSON_OBJECT('key', `key`, 'value', value) FROM site_settings
        WHERE `key` IN ('telegram_notifications_enabled', 'telegram_bot_token', 'telegram_default_chat_id')
          AND locale IN ('tr', '*') ORDER BY (locale = '*'), updated_at;
    """):
        settings[row["key"]] = row["value"].strip()
    enabled, token, chat = (settings.get(key, "") for key in TELEGRAM_KEYS)
    credentials = os.environ.get("CREDENTIALS_DIRECTORY")
    if credentials and (route := Path(credentials, "telegram-route")).is_file():
        token, chat = json.loads(route.read_text())
    if enabled.lower() not in {"1", "true", "yes", "on"} or not token or not chat:
        return "bağlantı bekliyor"
    channel = bool(credentials and route.is_file() and re.fullmatch(r"-100[0-9]+", chat))
    if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", token) or not (channel or re.fullmatch(r"[1-9][0-9]*", chat)):
        raise RuntimeError("Telegram botu ve geçerli hedef kimliği gerekli")
    rows = db.execute("SELECT id, payload FROM events WHERE telegram_message_id IS NULL "
                      "ORDER BY occurred_at, id LIMIT 10").fetchall()
    if not rows:
        return "bekleyen olay yok"
    destination = telegram_call(token, "getChat", {"chat_id": int(chat)})
    if destination.get("type") != ("channel" if channel else "private") or destination.get("id") != int(chat):
        raise RuntimeError("Telegram hedefinin kimliği veya sohbet türü doğrulanamadı")
    for row in rows:
        event = json.loads(row["payload"])
        listing = event["kind"].startswith("listing_")
        lines = [f"PaketJet · {LABELS[event['kind']]}", f"Kayıt: {event['entity']}"]
        if "amount" in event:
            lines.append(f"Tutar: {event['amount']} TL")
        if event["kind"] != "setup_probe":
            lines.append(PANEL + ("ilanlar" if listing else "payments"))
        receipt = telegram_call(token, "sendMessage", {
            "chat_id": int(chat), "text": "\n".join(lines),
            "link_preview_options": {"is_disabled": True},
        })
        with db:
            db.execute("UPDATE events SET telegram_message_id = ? WHERE id = ?",
                       (receipt["message_id"], row["id"]))
    return f"{len(rows)} teslim"


def main():
    parser = argparse.ArgumentParser(description="Track and deliver PaketJet operations events.")
    parser.add_argument("command", choices=("poll", "pending", "has-pending", "ack", "test-lola", "test-telegram", "status"))
    parser.add_argument("ids", nargs="*")
    args = parser.parse_args()
    os.umask(0o077)
    state = Path(os.environ.get("PAKETJET_OPERATIONS_STATE", "/var/lib/paketjet-operations"))
    state.mkdir(mode=0o700, parents=True, exist_ok=True)
    with (state / "poll.lock").open("a") as lock, closing(open_queue(state)) as db:
        if args.command == "poll":
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            print(f"Yeni olay: {collect(db)}", flush=True)
            print(f"Telegram: {send_telegram(db)}")
        elif args.command in ("test-lola", "test-telegram"):
            now = stamp(datetime.now(timezone.utc))
            channel = args.command.removeprefix("test-")
            event = {"id": f"setup:{channel}-{uuid4()}", "kind": "setup_probe", "time": now,
                     "entity": "PaketJet operasyon bildirimleri"}
            with db:
                db.execute("INSERT INTO events VALUES (?, ?, ?, ?, ?)",
                           (event["id"], now, json.dumps(event), now if channel == "telegram" else None,
                            0 if channel == "lola" else None))
            print(event["id"])
        elif args.command == "ack":
            with db:
                db.executemany("UPDATE events SET lola_reviewed_at = ? WHERE id = ? AND lola_reviewed_at IS NULL",
                               [(stamp(datetime.now(timezone.utc)), id_) for id_ in args.ids])
        elif args.command == "status":
            print(dict(db.execute("""SELECT COUNT(*) AS total,
                  COUNT(CASE WHEN lola_reviewed_at IS NULL THEN 1 END) AS lola_pending,
                  COUNT(CASE WHEN telegram_message_id IS NULL THEN 1 END) AS telegram_pending,
                  COUNT(CASE WHEN telegram_message_id > 0 THEN 1 END) AS telegram_delivered
                  FROM events""").fetchone()))
        else:
            rows = db.execute("SELECT payload FROM events WHERE lola_reviewed_at IS NULL "
                              "ORDER BY occurred_at, id LIMIT 20").fetchall()
            if args.command == "has-pending":
                return 0 if rows else 3
            print("[" + ",".join(row["payload"] for row in rows) + "]")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (RuntimeError, OSError, subprocess.TimeoutExpired) as error:
        sys.exit(str(error))
