// src/modules/accountDeletion/service.ts — admin incelemesi sonrasi silmenin yerine getirilmesi.
import type { FastifyBaseLogger } from 'fastify';
import { removeIdentityFile } from '@/modules/identity/file-store';
import { destroyCloudinaryById, getCloudinaryConfig } from '@/modules/storage';
import { repoInvalidateIlanCache } from '@/modules/_shared';
import { repoDeletePurgedAssets, repoListPurgeableAssets } from './purge.repository';
import { repoAdminGetDeletionRequest } from './repository';
import { repoDeletionBlockers, repoFulfillDeletion, type DeletionBlockers } from './fulfill.repository';
import { sendMailRaw } from '@/modules/mail/service';

export class DeletionConflict extends Error {
  statusCode = 409;
  constructor(code: string, public details?: unknown) { super(code); }
}

/** Islemi durduran nedenler. Bakiye engeli, admin iade/feragati teyit ederse kalkar. */
export function listBlockingReasons(b: DeletionBlockers, acknowledgeBalances: boolean): string[] {
  const reasons: string[] = [];
  if (b.open_payments > 0) reasons.push('open_payments');
  if (b.open_disputes > 0) reasons.push('open_disputes');
  if (!acknowledgeBalances && (b.credit_balance > 0 || b.wallet_balance > 0)) reasons.push('unsettled_balance');
  return reasons;
}

/** ilan_photos URL'sinden saglayici public id'si; ilanlar/photo.controller ile ayni kural. Taninmayan URL'de null. */
export function listingPhotoPublicId(ilanId: string, url: string, driver?: string) {
  const pathname = new URL(url, 'https://example.invalid').pathname;
  const marker = `/ilanlar/${ilanId}/`;
  const suffix = pathname.includes(marker) ? pathname.split(marker)[1] : '';
  if (!suffix || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(suffix)) return null;
  return driver === 'local' ? `ilanlar/${ilanId}/${suffix}` : `ilanlar/${ilanId}/${suffix.replace(/\.[^.]+$/, '')}`;
}

/** Commit sonrasi dosya temizligi. Hata kaydi geri almaz; loglanir ve elle temizlenir. */
async function purgeFiles(userId: string, requestId: string, identityFiles: string[], photos: { ilan_id: string; url: string }[], log: FastifyBaseLogger) {
  const warn = (err: unknown, what: string) => log.warn({ err, event: 'account_deletion_file_purge_failed', what, deletionRequestId: requestId }, 'account_deletion_file_purge_failed');
  for (const file of identityFiles) await removeIdentityFile(file).catch((err) => warn(err, 'identity'));
  const cfg = await getCloudinaryConfig().catch(() => null);
  for (const p of photos) {
    const publicId = listingPhotoPublicId(p.ilan_id, p.url, cfg?.driver);
    if (publicId) await destroyCloudinaryById(publicId, 'image', cfg?.driver).catch((err) => warn(err, 'listing_photo'));
  }
  const assets = await repoListPurgeableAssets(userId);
  const purgedIds: string[] = [];
  for (const a of assets) {
    const publicId = a.provider_public_id || (a.provider === 'local' ? a.path : a.path.replace(/\.[^.]+$/, ''));
    try {
      await destroyCloudinaryById(publicId, a.provider_resource_type || undefined, a.provider || undefined);
      purgedIds.push(a.id);
    } catch (err) { warn(err, 'avatar'); }
  }
  await repoDeletePurgedAssets(purgedIds);
  await repoInvalidateIlanCache('*').catch((err) => warn(err, 'listing_cache'));
  return purgedIds.length;
}

export async function getDeletionReview(id: string) {
  const request = await repoAdminGetDeletionRequest(id);
  if (!request) return null;
  const blockers = request.status === 'pending' ? await repoDeletionBlockers(request.user_id) : null;
  return { ...request, blockers, blocking_reasons: blockers ? listBlockingReasons(blockers, false) : [] };
}

export async function fulfillDeletionRequest(id: string, adminId: string, opts: { note?: string; acknowledge_balances: boolean }, log: FastifyBaseLogger) {
  const request = await repoAdminGetDeletionRequest(id);
  if (!request) return null;
  if (request.status !== 'pending') throw new DeletionConflict('deletion_request_not_pending');
  if (request.user_id === adminId) throw new DeletionConflict('cannot_fulfill_own_request');

  const blockers = await repoDeletionBlockers(request.user_id);
  const reasons = listBlockingReasons(blockers, opts.acknowledge_balances);
  if (reasons.length) throw new DeletionConflict('deletion_blocked', { reasons, blockers });
  if (opts.acknowledge_balances && (blockers.credit_balance > 0 || blockers.wallet_balance > 0) && !opts.note?.trim()) {
    throw new DeletionConflict('settlement_note_required');
  }

  const result = await repoFulfillDeletion(id, adminId, opts.note ?? null);
  if (!result) throw new DeletionConflict('deletion_request_not_pending');

  const avatarAssetsDeleted = await purgeFiles(result.userId, id, result.identityFiles, result.listingPhotos, log)
    .catch((err) => { log.error({ err, event: 'account_deletion_file_purge_failed', deletionRequestId: id }, 'account_deletion_file_purge_failed'); return null; });
  await sendMailRaw({
    to: request.user_email,
    subject: 'PaketJet hesap silme işlemi tamamlandı',
    text: 'PaketJet hesap silme talebiniz tamamlandı. Hesabınız kapatıldı ve silinebilecek kişisel veriler kaldırıldı. Yasal saklama yükümlülüğüne tabi işlem kayıtları saklanabilir.',
  }).catch((err) => log.error({ err, event: 'account_deletion_completion_mail_failed', deletionRequestId: id }, 'account_deletion_completion_mail_failed'));
  log.info({ event: 'account_deletion_fulfilled', deletionRequestId: id, adminId, balances: blockers }, 'account_deletion_fulfilled');
  return { ...result.summary, avatar_assets_deleted: avatarAssetsDeleted, balances_at_fulfillment: blockers };
}
