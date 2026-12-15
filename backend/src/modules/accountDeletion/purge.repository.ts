// src/modules/accountDeletion/purge.repository.ts — kullaniciya ait avatar dosyalarinin storage kayitlari.
// Yalniz avatars/{userId} klasoru hedeflenir. Admin olarak yukledigi site varliklari (logo, sayfa gorseli)
// user_id tasisa da bu klasorde olmadigi icin SILINMEZ. Ilan fotograflari ilan_photos'ta URL olarak durur
// ve fulfill transaction'inda toplanir.
import { db } from '@/db/client';
import { eq, inArray, like, or } from 'drizzle-orm';
import { storageAssets } from '@/modules/storage';

export type PurgeableAsset = { id: string; path: string; provider: string; provider_public_id: string | null; provider_resource_type: string | null };

export async function repoListPurgeableAssets(userId: string): Promise<PurgeableAsset[]> {
  const folder = `avatars/${userId}`;
  return db.select({
    id: storageAssets.id, path: storageAssets.path, provider: storageAssets.provider,
    provider_public_id: storageAssets.provider_public_id, provider_resource_type: storageAssets.provider_resource_type,
  }).from(storageAssets).where(or(eq(storageAssets.folder, folder), like(storageAssets.folder, `${folder}/%`)));
}

export async function repoDeletePurgedAssets(ids: string[]) {
  if (!ids.length) return 0;
  await db.delete(storageAssets).where(inArray(storageAssets.id, ids));
  return ids.length;
}
