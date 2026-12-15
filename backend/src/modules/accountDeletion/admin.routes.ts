import type { FastifyInstance } from 'fastify';
import { adminFulfillDeletion, adminGetDeletion, adminListDeletions, adminRejectDeletion } from './admin.controller';

export async function registerAccountDeletionAdmin(app: FastifyInstance) {
  const B = '/account-deletions';
  app.get(B, adminListDeletions);
  app.get(`${B}/:id`, adminGetDeletion);
  app.post(`${B}/:id/fulfill`, adminFulfillDeletion);
  app.post(`${B}/:id/reject`, adminRejectDeletion);
}
