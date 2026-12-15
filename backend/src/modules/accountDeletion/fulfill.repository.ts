// src/modules/accountDeletion/fulfill.repository.ts — silme oncesi engeller + anonimlestirme islemi.
// Odeme, satin alma, kontor hareketi, sozlesme onayi ve puanlama kayitlari SILINMEZ (VUK/TTK saklama,
// ihtilaf delili); anonimlestirilmis kullanici kimligine bagli kalir. Kisisel veri tasiyan alanlar temizlenir.
import { db } from '@/db/client';
import { randomBytes } from 'crypto';
import { and, eq, inArray, or, sql } from 'drizzle-orm';
import { hash as argonHash } from 'argon2';
import { users, refresh_tokens } from '@/modules/auth/schema';
import { userRoles } from '@/modules/userRoles/schema';
import { profiles } from '@/modules/profiles/schema';
import { notifications } from '@/modules/notifications/schema';
import { apiKeys } from '@/modules/partner-api/schema';
import { identityDocuments } from '@/modules/identity/schema';
import { ilanlar, ilanPhotos } from '@/modules/ilanlar/schema';
import { wallets } from '@/modules/wallet/schema';
import { userCredits } from '@/modules/purchases/schema';
import { paymentSessions } from '@/modules/purchases/session.schema';
import { disputes } from '@/modules/disputes/schema';
import { supportTickets } from '@/modules/support/schema';
import { accountDeletionRequests } from './schema';

const OPEN_PAYMENT_STATES = ['initializing', 'pending', 'review', 'refund_pending'];
const OPEN_DISPUTE_STATES = ['open', 'under_review'] as const;

/** Notr, marka icermeyen ve gecersiz TLD'li anonim adres (RFC 2606 .invalid). */
export function anonymizedEmail(userId: string) {
  return `deleted-${userId}@account-deleted.invalid`;
}

export async function repoDeletionBlockers(userId: string) {
  const [pay] = await db.select({ n: sql<number>`COUNT(*)` }).from(paymentSessions)
    .where(and(eq(paymentSessions.user_id, userId), inArray(paymentSessions.state, OPEN_PAYMENT_STATES)));
  const [dis] = await db.select({ n: sql<number>`COUNT(*)` }).from(disputes)
    .where(and(inArray(disputes.status, [...OPEN_DISPUTE_STATES]), or(eq(disputes.opened_by, userId), eq(disputes.opened_against, userId))));
  const [credit] = await db.select({ balance: userCredits.balance }).from(userCredits).where(eq(userCredits.user_id, userId)).limit(1);
  const [wallet] = await db.select({ balance: wallets.balance }).from(wallets).where(eq(wallets.user_id, userId)).limit(1);
  return {
    open_payments: Number(pay?.n ?? 0),
    open_disputes: Number(dis?.n ?? 0),
    credit_balance: Number(credit?.balance ?? 0),
    wallet_balance: parseFloat(String(wallet?.balance ?? '0')),
  };
}

export type DeletionBlockers = Awaited<ReturnType<typeof repoDeletionBlockers>>;

/**
 * Tek transaction: talebi kilitler, kullaniciyi anonimlestirir, oturumlari dusurur, kisisel kayitlari siler.
 * Talep artik 'pending' degilse hicbir sey yapmaz ve null doner (cift tiklama / yaris durumu).
 */
export async function repoFulfillDeletion(requestId: string, adminId: string, note: string | null) {
  const placeholderHash = await argonHash(randomBytes(32).toString('hex'));
  return db.transaction(async (tx) => {
    const [req] = await tx.select().from(accountDeletionRequests).where(eq(accountDeletionRequests.id, requestId)).for('update');
    if (!req || req.status !== 'pending') return null;
    const userId = req.user_id;

    const idDocs = await tx.select({ file_path: identityDocuments.file_path }).from(identityDocuments).where(eq(identityDocuments.user_id, userId));
    const [profile] = await tx.select({ avatar_url: profiles.avatar_url }).from(profiles).where(eq(profiles.id, userId)).limit(1);

    await tx.update(users).set({
      email: anonymizedEmail(userId), full_name: null, phone: null, password_hash: placeholderHash,
      is_active: 0, email_verified: 0, reset_token: null, reset_token_expires: null,
      last_sign_in_at: null, auth_version: sql`${users.auth_version} + 1`, updated_at: new Date(),
    }).where(eq(users.id, userId));
    await tx.delete(refresh_tokens).where(eq(refresh_tokens.user_id, userId));
    await tx.delete(userRoles).where(eq(userRoles.user_id, userId));
    await tx.delete(profiles).where(eq(profiles.id, userId));
    await tx.delete(notifications).where(eq(notifications.user_id, userId));
    await tx.delete(apiKeys).where(eq(apiKeys.user_id, userId));
    await tx.delete(identityDocuments).where(eq(identityDocuments.user_id, userId));

    // Ilan fotograflari kisisel veri (plaka, yuz, adres) tasiyabilir; satin alma delili degildir, silinir.
    const photos = await tx.select({ ilan_id: ilanPhotos.ilan_id, url: ilanPhotos.url }).from(ilanPhotos)
      .innerJoin(ilanlar, eq(ilanlar.id, ilanPhotos.ilan_id)).where(eq(ilanlar.user_id, userId));
    if (photos.length) await tx.delete(ilanPhotos).where(inArray(ilanPhotos.ilan_id, [...new Set(photos.map((p) => p.ilan_id))]));

    // Ilanlar satin alma kayitlarina bagli olabilir; silinmez, yayindan kalkar ve iletisim alanlari temizlenir.
    const listingRes = await tx.update(ilanlar).set({
      status: 'removed', contact_phone: '', contact_email: null, contact_name: null,
      contact_address: null, description: null, content_declared_ip: null,
    }).where(eq(ilanlar.user_id, userId));
    await tx.update(wallets).set({ status: 'closed' }).where(eq(wallets.user_id, userId));
    await tx.update(supportTickets).set({ name: '-', email: anonymizedEmail(userId), ip: null, user_agent: null }).where(eq(supportTickets.user_id, userId));

    const summary = {
      anonymized_at: new Date().toISOString(),
      listings_removed: Number((listingRes as unknown as [{ affectedRows?: number }])[0]?.affectedRows ?? 0),
      identity_documents_deleted: idDocs.length,
      listing_photos_deleted: photos.length,
      had_avatar: Boolean(profile?.avatar_url),
      retained: ['ilan_purchases', 'payment_sessions', 'ilan_purchase_payments', 'credit_package_purchases', 'credit_ledger',
        'wallet_transactions', 'purchase_terms_acceptances', 'purchase_ratings', 'disputes', 'booking_messages', 'audit_logs',
        'kvkk_consent_fields'],
    };
    await tx.update(accountDeletionRequests).set({
      status: 'completed', reviewed_by: adminId, reviewed_at: new Date(), review_note: note,
      completed_at: new Date(), retention_summary: summary,
    }).where(eq(accountDeletionRequests.id, requestId));
    return { userId, summary, identityFiles: idDocs.map((d) => d.file_path), listingPhotos: photos };
  });
}
