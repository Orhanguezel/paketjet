import type { FastifyInstance } from 'fastify';
import { requireAuth } from '@/common/middleware/auth';
import { cancelMyDeletionRequest, createMyDeletionRequest, deletionRateKey, getMyDeletionRequest } from './controller';

export async function registerAccountDeletion(app: FastifyInstance) {
  const B = '/account/deletion-request';
  app.get(B, { preHandler: [requireAuth] }, getMyDeletionRequest);
  app.post(B, { preHandler: [requireAuth], config: { rateLimit: { max: 5, timeWindow: '1 minute', keyGenerator: deletionRateKey } } }, createMyDeletionRequest);
  app.delete(B, { preHandler: [requireAuth] }, cancelMyDeletionRequest);
}
