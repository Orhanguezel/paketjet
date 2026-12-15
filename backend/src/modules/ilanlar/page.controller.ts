import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { getAuthUserId, handleRouteError } from '@/modules/_shared';
import { repoGetUserIlansPage } from './page.repository';
import { repoGetIlanById } from './repository';

const query = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) });
export async function listMyIlansPage(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { page, limit } = query.parse(req.query);
    return reply.header('Cache-Control', 'private, no-store').send(await repoGetUserIlansPage(getAuthUserId(req), page, limit));
  } catch (error) { return handleRouteError(reply, req, error, 'my_ilanlar_page_failed'); }
}

export async function getMyIlan(req: FastifyRequest, reply: FastifyReply) {
  try {
    const id = z.string().uuid().parse((req.params as { id: string }).id);
    const listing = await repoGetIlanById(id);
    if (!listing || listing.user_id !== getAuthUserId(req)) return reply.code(404).send({ error: { message: 'listing_not_found' } });
    return reply.header('Cache-Control', 'private, no-store').send(listing);
  } catch (error) { return handleRouteError(reply, req, error, 'my_ilan_failed'); }
}
