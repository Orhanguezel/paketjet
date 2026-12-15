import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { getPrimaryRole } from '@/modules/userRoles';
import { handleRouteError } from '@/modules/_shared';
import { ACCESS_MAX_AGE, getJWTFromReq } from './helpers';
import { repoRevokeMobileRefreshToken, repoRotateMobileRefreshToken } from './mobile.repository';

const refreshBody = z.object({ refresh_token: z.string().min(70).max(150) });

export async function mobileRefresh(req: FastifyRequest, reply: FastifyReply) {
  try {
    const parsed = refreshBody.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: { message: 'invalid_body' } });
    const rotated = await repoRotateMobileRefreshToken(parsed.data.refresh_token);
    if (!rotated) return reply.code(401).send({ error: { message: 'invalid_refresh' } });
    const { user, refresh } = rotated;
    const role = await getPrimaryRole(user.id);
    const access = getJWTFromReq(req).sign({ sub: user.id, email: user.email ?? undefined, role, v: user.auth_version }, { expiresIn: `${ACCESS_MAX_AGE}s` });
    return reply.header('Cache-Control', 'no-store').send({ access_token: access, refresh_token: refresh, token_type: 'bearer' });
  } catch (error) { return handleRouteError(reply, req, error, 'mobile_auth_refresh'); }
}

export async function mobileLogout(req: FastifyRequest, reply: FastifyReply) {
  try {
    const parsed = refreshBody.safeParse(req.body);
    if (parsed.success) await repoRevokeMobileRefreshToken(parsed.data.refresh_token);
    return reply.header('Cache-Control', 'no-store').code(204).send();
  } catch (error) { return handleRouteError(reply, req, error, 'mobile_auth_logout'); }
}
