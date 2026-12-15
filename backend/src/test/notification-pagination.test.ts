import { expect, test } from 'bun:test';
import { parseNotificationListParams } from '@/modules/notifications/helpers';

test('notification page advances the database offset; explicit offset remains supported', () => {
  expect(parseNotificationListParams({ page: '2', limit: '20' })).toMatchObject({ limit: 20, offset: 20 });
  expect(parseNotificationListParams({ page: '3', limit: '20' })).toMatchObject({ limit: 20, offset: 40 });
  expect(parseNotificationListParams({ page: '3', limit: '20', offset: '5' })).toMatchObject({ limit: 20, offset: 5 });
});
