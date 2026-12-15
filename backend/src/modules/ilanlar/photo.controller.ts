import type { FastifyReply, FastifyRequest } from 'fastify';
import type { MultipartFile } from '@fastify/multipart';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { getAuthUserId, handleRouteError } from '@/modules/_shared';
import { destroyCloudinaryById, getCloudinaryConfig, uploadBufferAuto } from '@/modules/storage/cloudinary';
import { repoAttachPhoto, repoGetPhotoCount, repoGetOwnerPhotos, repoOrderPhotos, repoRemovePhoto } from './photo.repository';

const id = z.string().uuid();
const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
function matchesPhotoType(bytes: Buffer, mime: string) {
  if (mime === 'image/jpeg') return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return mime === 'image/webp' && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
}

export async function listIlanPhotos(req: FastifyRequest, reply: FastifyReply) {
  try {
    const rows = await repoGetOwnerPhotos(id.parse((req.params as { id: string }).id), getAuthUserId(req));
    return rows ? reply.header('Cache-Control', 'private, no-store').send({ data: rows }) : reply.code(404).send({ error: { message: 'listing_not_found' } });
  } catch (error) { return handleRouteError(reply, req, error, 'ilan_photos_list'); }
}

export async function uploadIlanPhoto(req: FastifyRequest, reply: FastifyReply) {
  try {
    const ilanId = id.parse((req.params as { id: string }).id);
    const userId = getAuthUserId(req);
    const count = await repoGetPhotoCount(ilanId, userId);
    if (count === null) return reply.code(404).send({ error: { message: 'listing_not_found' } });
    if (count >= 8) return reply.code(409).send({ error: { message: 'photo_limit_reached' } });
    const file = await (req as FastifyRequest & { file: () => Promise<MultipartFile | undefined> }).file();
    if (!file || !allowed.has(file.mimetype)) return reply.code(400).send({ error: { message: 'invalid_photo' } });
    const bytes = await file.toBuffer();
    if (!bytes.length || bytes.length > 5 * 1024 * 1024) return reply.code(400).send({ error: { message: 'invalid_photo_size' } });
    if (!matchesPhotoType(bytes, file.mimetype)) return reply.code(400).send({ error: { message: 'invalid_photo' } });
    const cfg = await getCloudinaryConfig();
    if (!cfg) return reply.code(501).send({ error: { message: 'storage_not_configured' } });
    const uploaded = await uploadBufferAuto(cfg, bytes, { folder: `ilanlar/${ilanId}`, publicId: randomUUID(), mime: file.mimetype });
    let photo;
    try { photo = await repoAttachPhoto(ilanId, userId, uploaded.secure_url); }
    catch (error) { await destroyCloudinaryById(uploaded.public_id, 'image', cfg.driver).catch(() => {}); throw error; }
    if (!photo) {
      await destroyCloudinaryById(uploaded.public_id, 'image', cfg.driver).catch(() => {});
      return reply.code(409).send({ error: { message: 'photo_limit_or_listing_unavailable' } });
    }
    return reply.code(201).send(photo);
  } catch (error) { return handleRouteError(reply, req, error, 'ilan_photo_upload'); }
}

export async function deleteIlanPhoto(req: FastifyRequest, reply: FastifyReply) {
  try {
    const params = z.object({ id, photoId: id }).parse(req.params);
    const row = await repoRemovePhoto(params.id, params.photoId, getAuthUserId(req));
    if (!row) return reply.code(404).send({ error: { message: 'photo_not_found' } });
    const pathname = new URL(row.url, 'https://paketjet.invalid').pathname;
    const marker = `/ilanlar/${params.id}/`;
    const suffix = pathname.includes(marker) ? pathname.split(marker)[1] : '';
    if (suffix && /^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(suffix)) {
      const cfg = await getCloudinaryConfig();
      const publicId = cfg?.driver === 'local' ? `ilanlar/${params.id}/${suffix}` : `ilanlar/${params.id}/${suffix.replace(/\.[^.]+$/, '')}`;
      await destroyCloudinaryById(publicId, 'image', cfg?.driver).catch(error => req.log.warn({ error, photoId: params.photoId }, 'photo_asset_cleanup_failed'));
    }
    return reply.send({ ok: true });
  } catch (error) { return handleRouteError(reply, req, error, 'ilan_photo_delete'); }
}

export async function orderIlanPhotos(req: FastifyRequest, reply: FastifyReply) {
  try {
    const ilanId = id.parse((req.params as { id: string }).id);
    const { ids } = z.object({ ids: z.array(id).max(8).refine(values => new Set(values).size === values.length) }).parse(req.body);
    const result = await repoOrderPhotos(ilanId, getAuthUserId(req), ids);
    return result ? reply.send({ ok: true }) : reply.code(409).send({ error: { message: 'photo_order_conflict' } });
  } catch (error) { return handleRouteError(reply, req, error, 'ilan_photo_order'); }
}
