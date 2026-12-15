import type { FastifyReply, FastifyRequest } from 'fastify';
import { hash } from 'argon2';
import { handleRouteError } from '@/modules/_shared';
import { adminCreateAdministratorBody } from './admin.validation';
import { repoCreateAdministrator } from './admin-create.repository';

export async function adminCreateAdministrator(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { email, full_name, password } = adminCreateAdministratorBody.parse(req.body);
    const id = await repoCreateAdministrator({ email, full_name, password_hash: await hash(password) });
    if (!id) {
      return reply.code(409).send({ error: { message: 'user_exists' } });
    }
    return reply.code(201).send({ id });
  } catch (error) {
    return handleRouteError(reply, req, error, 'admin_create_administrator');
  }
}
