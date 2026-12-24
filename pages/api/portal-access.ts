import type { NextApiRequest, NextApiResponse } from 'next';
import { timingSafeEqual } from 'node:crypto';

// This validates the legacy UI prompts only. Supabase RLS must protect the data.
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const { area, password } = req.body ?? {};
  const expected = area === 'admin' ? process.env.PORTAL_ADMIN_PASSWORD :
    area === 'presence' ? process.env.PORTAL_PRESENCE_PASSWORD : undefined;
  if (!expected || typeof password !== 'string') return res.status(403).end();
  const actual = Buffer.from(password);
  const target = Buffer.from(expected);
  const allowed = actual.length === target.length && timingSafeEqual(actual, target);
  return res.status(allowed ? 204 : 403).end();
}
