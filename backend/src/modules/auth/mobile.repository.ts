import { timingSafeEqual } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { refresh_tokens, users } from './schema';
import { buildRefreshExpiryDate, createRefreshTokenRaw, sha256 } from './helpers';

function tokenId(raw: string): string | null {
  const match = /^([0-9a-f-]{36})\.([0-9a-f-]{36})$/i.exec(raw);
  return match?.[1] ?? null;
}

function matches(storedHash: string, raw: string): boolean {
  const stored = Buffer.from(storedHash, 'hex');
  const actual = Buffer.from(sha256(raw), 'hex');
  return stored.length === actual.length && timingSafeEqual(stored, actual);
}

/** The row lock makes a refresh token single use even under concurrent requests. */
export async function repoRotateMobileRefreshToken(raw: string) {
  const id = tokenId(raw);
  if (!id) return null;
  return db.transaction(async tx => {
    const [row] = await tx.select().from(refresh_tokens).where(eq(refresh_tokens.id, id)).for('update');
    if (!row || row.revoked_at || row.expires_at <= new Date() || !matches(row.token_hash, raw)) return null;
    const [user] = await tx.select().from(users).where(eq(users.id, row.user_id)).limit(1);
    if (!user?.is_active) return null;
    const next = createRefreshTokenRaw();
    await tx.update(refresh_tokens).set({ revoked_at: new Date(), replaced_by: next.jti }).where(eq(refresh_tokens.id, id));
    await tx.insert(refresh_tokens).values({ id: next.jti, user_id: user.id, token_hash: sha256(next.raw), expires_at: buildRefreshExpiryDate() });
    return { user, refresh: next.raw };
  });
}

export async function repoRevokeMobileRefreshToken(raw: string) {
  const id = tokenId(raw);
  if (!id) return;
  await db.transaction(async tx => {
    const [row] = await tx.select().from(refresh_tokens).where(eq(refresh_tokens.id, id)).for('update');
    if (row && !row.revoked_at && matches(row.token_hash, raw)) {
      await tx.update(refresh_tokens).set({ revoked_at: new Date() }).where(eq(refresh_tokens.id, id));
    }
  });
}
