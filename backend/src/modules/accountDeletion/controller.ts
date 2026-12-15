// src/modules/accountDeletion/controller.ts — kullanicinin kendi silme talebi (web + mobil ayni API)
import type { FastifyReply, FastifyRequest } from 'fastify';
import { createHash } from 'crypto';
import { getAuthUserId, handleRouteError } from '@/modules/_shared/http';
import { repoGetUserById } from '@/modules/auth/repository';
import { createDeletionRequestSchema } from './validation';
import {
  DELETION_SLA_DAYS,
  repoCancelPendingDeletionRequest,
  repoCreateDeletionRequest,
  repoGetLatestDeletionRequest,
  repoGetPendingDeletionRequest,
} from './repository';
import type { AccountDeletionRequest } from './schema';

function toPublic(r: AccountDeletionRequest | null) {
  if (!r) return null;
  return {
    id: r.id, status: r.status, source: r.source, reason: r.reason, requested_at: r.requested_at,
    due_at: r.due_at, cancelled_at: r.cancelled_at, completed_at: r.completed_at,
    review_note: r.status === 'rejected' ? r.review_note : null,
  };
}

/** Oran siniri anahtari: oturum tokeni (mobil CGNAT arkasinda ayni IP'yi paylasan kullanicilar birbirini kilitlemez). */
export function deletionRateKey(req: FastifyRequest) {
  const token = req.headers.authorization ?? (req.cookies as Record<string, string | undefined> | undefined)?.access_token;
  return token ? createHash('sha256').update(token).digest('hex') : req.ip;
}

/** GET /account/deletion-request */
export async function getMyDeletionRequest(req: FastifyRequest, reply: FastifyReply) {
  try {
    const request = await repoGetLatestDeletionRequest(getAuthUserId(req));
    return reply.send({ request: toPublic(request), sla_days: DELETION_SLA_DAYS });
  } catch (e) {
    return handleRouteError(reply, req, e, 'get_my_deletion_request');
  }
}

/** POST /account/deletion-request */
export async function createMyDeletionRequest(req: FastifyRequest, reply: FastifyReply) {
  try {
    const userId = getAuthUserId(req);
    const body = createDeletionRequestSchema.parse(req.body ?? {});
    const user = await repoGetUserById(userId);
    if (!user) return reply.code(401).send({ error: { message: 'unauthorized' } });
    if (body.confirm_email.toLowerCase() !== String(user.email).toLowerCase()) {
      return reply.code(400).send({ error: { message: 'confirm_email_mismatch' } });
    }
    const existing = await repoGetPendingDeletionRequest(userId);
    if (existing) return reply.code(409).send({ error: { message: 'deletion_request_already_pending' }, request: toPublic(existing) });
    await repoCreateDeletionRequest({ user_id: userId, source: body.source, reason: body.reason });
    const created = await repoGetPendingDeletionRequest(userId);
    req.log.info({ event: 'account_deletion_requested', userId, source: body.source }, 'account_deletion_requested');
    return reply.code(201).send({ request: toPublic(created), sla_days: DELETION_SLA_DAYS });
  } catch (e) {
    // Esszamanli iki istek: tekil 'pending' anahtari ikincisini reddeder.
    if ((e as { cause?: { code?: string }; code?: string })?.cause?.code === 'ER_DUP_ENTRY' || (e as { code?: string })?.code === 'ER_DUP_ENTRY') {
      return reply.code(409).send({ error: { message: 'deletion_request_already_pending' } });
    }
    return handleRouteError(reply, req, e, 'create_my_deletion_request');
  }
}

/** DELETE /account/deletion-request — bekleyen talebi geri al */
export async function cancelMyDeletionRequest(req: FastifyRequest, reply: FastifyReply) {
  try {
    const userId = getAuthUserId(req);
    const affected = await repoCancelPendingDeletionRequest(userId);
    if (!affected) return reply.code(404).send({ error: { message: 'no_pending_deletion_request' } });
    req.log.info({ event: 'account_deletion_cancelled', userId }, 'account_deletion_cancelled');
    return reply.send({ request: toPublic(await repoGetLatestDeletionRequest(userId)) });
  } catch (e) {
    return handleRouteError(reply, req, e, 'cancel_my_deletion_request');
  }
}
