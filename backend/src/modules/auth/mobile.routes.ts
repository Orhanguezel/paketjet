import type { FastifyInstance } from 'fastify';
import { fromZodSchema, okResponseSchema } from '@/modules/_shared';
import { signupBody, tokenBody } from './validation';
import { signup, token } from './controller';
import { mobileLogout, mobileRefresh } from './mobile.controller';
import { z } from 'zod';
import { googleAuth, mobileGoogleConfig } from './google.controller';
import { googleBody } from './validation';

const refreshBody = fromZodSchema(z.object({ refresh_token: z.string().min(70).max(150) }), 'MobileRefreshBody');
export async function registerMobileAuth(app: FastifyInstance) {
  const limit = { max: 20, timeWindow: '1 minute' };
  app.post('/auth/mobile/signup', { config: { rateLimit: limit }, schema: { tags: ['auth'], summary: 'Mobil hesap oluştur', body: fromZodSchema(signupBody, 'MobileSignupBody'), response: { 200: okResponseSchema } } }, signup);
  app.post('/auth/mobile/login', { config: { rateLimit: limit }, schema: { tags: ['auth'], summary: 'Mobil giriş', body: fromZodSchema(tokenBody, 'MobileLoginBody'), response: { 200: okResponseSchema } } }, token);
  app.post('/auth/mobile/refresh', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } }, schema: { tags: ['auth'], summary: 'Mobil oturum yenile', body: refreshBody, response: { 200: okResponseSchema } } }, mobileRefresh);
  app.post('/auth/mobile/logout', { config: { rateLimit: limit }, schema: { tags: ['auth'], summary: 'Mobil çıkış', body: refreshBody, response: { 204: { type: 'null' } } } }, mobileLogout);
  app.get('/auth/mobile/google-config', mobileGoogleConfig);
  app.post('/auth/mobile/google', { config: { rateLimit: limit }, schema: { tags: ['auth'], summary: 'Mobil Google girişi', body: fromZodSchema(googleBody, 'MobileGoogleBody'), response: { 200: okResponseSchema } } }, googleAuth);
}
