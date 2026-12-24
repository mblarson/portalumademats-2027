import type {NextApiRequest, NextApiResponse} from 'next';
import {timingSafeEqual} from 'node:crypto';
import {publishedOrientations} from '../../lib/lideraMaterials';

// Legacy leadership access returns only published content, never user profiles.
export default async function handler(req:NextApiRequest, res:NextApiResponse) {
  res.setHeader('Cache-Control','private, no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const expected = process.env.PORTAL_LIDERA_PASSWORD;
  if (!expected) return res.status(503).end();
  const supplied = typeof req.body?.password === 'string' ? req.body.password : '';
  const a = Buffer.from(supplied), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a,b)) return res.status(403).end();
  try {
    return res.status(200).json(await publishedOrientations());
  } catch {
    return res.status(502).end();
  }
}
