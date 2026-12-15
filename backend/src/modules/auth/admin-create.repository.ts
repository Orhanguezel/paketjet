import { randomUUID } from 'node:crypto';
import { db } from '@/db/client';
import { isDuplicateError } from '@/modules/_shared';
import { profiles } from '@/modules/profiles';
import { userRoles } from '@/modules/userRoles';
import { users } from './schema';

type NewAdministrator = Pick<typeof users.$inferInsert, 'email' | 'password_hash'> & {
  full_name: string;
};

export async function repoCreateAdministrator(data: NewAdministrator): Promise<string | null> {
  const id = randomUUID();
  try {
    await db.transaction(async (tx) => {
      await tx.insert(users).values({ id, ...data });
      await tx.insert(userRoles).values({ id: randomUUID(), user_id: id, role: 'admin' });
      await tx.insert(profiles).values({ id, full_name: data.full_name });
    });
    return id;
  } catch (error) {
    if (isDuplicateError(error) || (error instanceof Error && isDuplicateError(error.cause))) {
      return null;
    }
    throw error;
  }
}
