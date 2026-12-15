// src/modules/accountDeletion/admin.controller.ts — admin incelemesi: listele, incele, yerine getir, reddet
import type { FastifyReply, FastifyRequest } from 'fastify';
import { getAuthUserId, handleRouteError, parsePage, sendNotFound } from '@/modules/_shared/http';
import { adminFulfillDeletionSchema, adminListDeletionSchema, adminRejectDeletionSchema } from './validation';
import { repoAdminListDeletionRequests, repoRejectDeletionRequest } from './repository';
import { DeletionConflict, fulfillDeletionRequest, getDeletionReview } from './service';

const idOf = (req: FastifyRequest) => String((req.params as Record<string, string>).id);

function sendConflict(reply: FastifyReply, e: DeletionConflict) {
  return reply.code(409).send({ error: { message: e.message, details: e.details ?? null } });
}

/** GET /admin/account-deletions */
export async function adminListDeletions(req: FastifyRequest, reply: FastifyReply) {
  try {
    const q = req.query as Record<string, string>;
    const { status } = adminListDeletionSchema.parse(q);
    const { limit, offset } = parsePage(q);
    const result = await repoAdminListDeletionRequests({ status, limit, offset });
    reply.header('x-total-count', result.total);
    return reply.send(result.items);
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_list_account_deletions');
  }
}

/** GET /admin/account-deletions/:id — engeller ve bakiyelerle birlikte */
export async function adminGetDeletion(req: FastifyRequest, reply: FastifyReply) {
  try {
    const review = await getDeletionReview(idOf(req));
    return review ? reply.send(review) : sendNotFound(reply);
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_get_account_deletion');
  }
}

/** POST /admin/account-deletions/:id/fulfill */
export async function adminFulfillDeletion(req: FastifyRequest, reply: FastifyReply) {
  try {
    const body = adminFulfillDeletionSchema.parse(req.body ?? {});
    const result = await fulfillDeletionRequest(idOf(req), getAuthUserId(req), body, req.log);
    return result ? reply.send({ ok: true, summary: result }) : sendNotFound(reply);
  } catch (e) {
    if (e instanceof DeletionConflict) return sendConflict(reply, e);
    return handleRouteError(reply, req, e, 'admin_fulfill_account_deletion');
  }
}

/** POST /admin/account-deletions/:id/reject — gerekce zorunlu, kullaniciya gosterilir */
export async function adminRejectDeletion(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { note } = adminRejectDeletionSchema.parse(req.body ?? {});
    const affected = await repoRejectDeletionRequest(idOf(req), getAuthUserId(req), note);
    if (!affected) return reply.code(409).send({ error: { message: 'deletion_request_not_pending' } });
    req.log.info({ event: 'account_deletion_rejected', deletionRequestId: idOf(req) }, 'account_deletion_rejected');
    return reply.send({ ok: true });
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_reject_account_deletion');
  }
}
