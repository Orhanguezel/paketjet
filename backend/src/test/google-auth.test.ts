import { afterAll, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { OAuth2Client } from "google-auth-library";
import { eq } from "drizzle-orm";
import { env } from "@/core/env";
import { db } from "@/db/client";
import { users } from "@/modules/auth/schema";
import { closeTestApp, getTestApp, randomEmail, registerUser } from "./setup";

const mutableEnv = env as unknown as Record<string, string>;
const original = mutableEnv.GOOGLE_CLIENT_ID;
const originalAndroid = mutableEnv.GOOGLE_ANDROID_CLIENT_ID;
let payload: Record<string, unknown> | null = null;
const verify = spyOn(OAuth2Client.prototype, "verifyIdToken").mockImplementation((async (opts: { audience?: string | string[] }) => {
  if (!payload || !(Array.isArray(opts.audience) ? opts.audience.includes("test-client.apps.googleusercontent.com") : opts.audience === "test-client.apps.googleusercontent.com")) throw new Error("bad token");
  return { getPayload: () => payload };
}) as never);
afterAll(async () => { verify.mockRestore(); mutableEnv.GOOGLE_CLIENT_ID = original; mutableEnv.GOOGLE_ANDROID_CLIENT_ID = originalAndroid; await closeTestApp(); });
beforeEach(() => { mutableEnv.GOOGLE_CLIENT_ID = "test-client.apps.googleusercontent.com"; mutableEnv.GOOGLE_ANDROID_CLIENT_ID = ''; payload = null; });

const post = async (body: Record<string, unknown>) => (await getTestApp()).inject({ method: "POST", url: "/api/auth/google", payload: { id_token: "x".repeat(40), ...body } });

describe("google login", () => {
  it('mobile Google returns a refresh token only with a configured native audience', async () => {
    const app = await getTestApp();
    expect((await app.inject({ method: 'GET', url: '/api/auth/mobile/google-config' })).json().android).toBe(false);
    mutableEnv.GOOGLE_ANDROID_CLIENT_ID = 'test-client.apps.googleusercontent.com';
    payload = { email: randomEmail(), email_verified: true, name: 'Mobil Google' };
    const mobile = await app.inject({ method: 'POST', url: '/api/auth/mobile/google', payload: { id_token: 'x'.repeat(40), rules_accepted: true, kvkk_explicit_consent: true } });
    expect(mobile.statusCode).toBe(200);
    expect(mobile.headers['cache-control']).toBe('no-store');
    expect(mobile.json().refresh_token).toMatch(/^[0-9a-f-]{36}\.[0-9a-f-]{36}$/);
  });
  it("is closed and hides the button without a client id", async () => {
    mutableEnv.GOOGLE_CLIENT_ID = "";
    const app = await getTestApp();
    expect((await app.inject({ method: "GET", url: "/api/auth/google-config" })).json()).toEqual({ configured: false, clientId: null });
    expect((await post({})).statusCode).toBe(503);
  });

  it("rejects forged tokens and unverified Google emails", async () => {
    expect((await post({})).json()).toMatchObject({ error: { message: "invalid_google_token" } });
    payload = { email: randomEmail(), email_verified: false, name: "X" };
    expect((await post({})).statusCode).toBe(403);
    payload = { email: randomEmail(), name: "X" }; // alan yoksa da kabul edilmez
    expect((await post({})).statusCode).toBe(403);
  });

  it("a new user must accept the terms and KVKK before an account is created", async () => {
    const email = randomEmail();
    payload = { email, email_verified: true, name: "Google Kullanici" };
    const first = await post({});
    expect(first.statusCode).toBe(409);
    expect(first.json()).toMatchObject({ error: { message: "consent_required" }, profile: { email } });
    expect(await db.select().from(users).where(eq(users.email, email))).toHaveLength(0);
    expect((await post({ rules_accepted: true })).statusCode).toBe(409);

    const ok = await post({ rules_accepted: true, kvkk_explicit_consent: true, role: "carrier" });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().user).toMatchObject({ email, role: "carrier" });
    expect(String(ok.headers["set-cookie"])).toContain("access_token=");
    const [row] = await db.select().from(users).where(eq(users.email, email));
    expect(row).toMatchObject({ email_verified: 1, kvkk_explicit_consent: 1 });
    expect(row!.rules_accepted_version).toBeTruthy();
    expect(row!.kvkk_consent_version).toBeTruthy();
    // ikinci giris onay istemez
    expect((await post({})).statusCode).toBe(200);
  });

  it("an existing account signs in with its verified Google email; disabled accounts stay closed", async () => {
    const email = randomEmail();
    const existing = await registerUser(await getTestApp(), { email, password: "Test1234!" });
    payload = { email: email.toUpperCase(), email_verified: true, name: "Var Olan" };
    const res = await post({});
    expect(res.statusCode).toBe(200);
    expect(res.json().user.id).toBe(existing.body.user.id);
    await db.update(users).set({ is_active: 0 }).where(eq(users.email, email));
    expect((await post({})).statusCode).toBe(403);
  });
});

describe("google profile picture", () => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jJ1sAAAAASUVORK5CYII=", "base64");
  const realFetch = globalThis.fetch;
  const fetched: string[] = [];
  beforeEach(() => {
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes("googleusercontent.com")) { fetched.push(url); return new Response(png, { headers: { "content-type": "image/png", "content-length": String(png.length) } }); }
      return realFetch(input, init);
    }) as typeof fetch;
  });
  afterAll(() => { globalThis.fetch = realFetch; });
  const avatar = async (email: string) => {
    const [u] = await db.select().from(users).where(eq(users.email, email));
    const { repoGetProfileById } = await import("@/modules/profiles");
    return (await repoGetProfileById(u!.id))?.avatar_url ?? "";
  };

  it("copies the Google photo for a user without one, never overwrites a chosen photo", async () => {
    const email = randomEmail();
    payload = { email, email_verified: true, name: "Foto", picture: "https://lh3.googleusercontent.com/a/abc=s96-c" };
    expect((await post({ rules_accepted: true, kvkk_explicit_consent: true })).statusCode).toBe(200);
    const first = await avatar(email);
    expect(first).toContain("avatars");
    expect(first).not.toContain("googleusercontent");
    expect(fetched.at(-1)).toContain("=s256-c");
    const image = await (await getTestApp()).inject({ method: "GET", url: new URL(first, "http://localhost").pathname });
    expect(image.statusCode).toBe(200);

    const { repoUpsertProfile } = await import("@/modules/profiles");
    const [u] = await db.select().from(users).where(eq(users.email, email));
    await repoUpsertProfile(u!.id, { avatar_url: "/uploads/kendi-secimim.png" });
    const before = fetched.length;
    expect((await post({})).statusCode).toBe(200);
    expect(await avatar(email)).toBe("/uploads/kendi-secimim.png");
    expect(fetched.length).toBe(before);
  });

  it("ignores pictures from other hosts", async () => {
    const email = randomEmail();
    payload = { email, email_verified: true, name: "Yabanci", picture: "https://evil.example/x.png" };
    expect((await post({ rules_accepted: true, kvkk_explicit_consent: true })).statusCode).toBe(200);
    expect(await avatar(email)).toBe("");
  });
});
