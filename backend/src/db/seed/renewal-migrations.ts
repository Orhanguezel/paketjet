/**
 * Versiyonlu yenileme migration'lari: tek dosya listesi, tek checksum, tek kayit tablosu.
 * Mevcut DB `scripts/renewal-migrate.ts` ile yukseltilir; sifirdan seed edilen DB ayni
 * dosyalari zaten calistirdigi icin ayni kaydi yazar ve yukseltici onlari tekrar uygulamaz.
 */
import { createHash } from 'node:crypto';
import type mysql from 'mysql2/promise';

/** 064 ornek ilan verisidir; uretime yukseltme olarak uygulanmaz. */
const RENEWAL_MIGRATION_PATTERN = /^(05[3-9]|06[0-35-9]|07[0-8])_/;

export const isRenewalMigration = (file: string) => RENEWAL_MIGRATION_PATTERN.test(file);

export const renewalChecksum = (content: string) => createHash('sha256').update(content).digest('hex');

export async function repoEnsureRenewalLog(conn: mysql.Connection) {
  await conn.query(
    'CREATE TABLE IF NOT EXISTS renewal_migrations (name VARCHAR(100) PRIMARY KEY, checksum CHAR(64) NOT NULL, applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3))',
  );
}

export async function repoGetRenewalChecksum(conn: mysql.Connection, name: string) {
  const [rows] = await conn.query('SELECT checksum FROM renewal_migrations WHERE name=?', [name]);
  return (rows as { checksum: string }[])[0]?.checksum ?? null;
}

/** Seed dosyayi yeniden calistirdiysa DB o dosyanin guncel icerigini tasir; kayit da onu gosterir. */
export async function repoRecordRenewalMigration(conn: mysql.Connection, name: string, checksum: string) {
  await conn.query(
    'INSERT INTO renewal_migrations (name, checksum) VALUES (?, ?) ON DUPLICATE KEY UPDATE checksum = VALUES(checksum), applied_at = CURRENT_TIMESTAMP(3)',
    [name, checksum],
  );
}
