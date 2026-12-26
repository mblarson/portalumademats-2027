import type { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../lib/supabaseClient';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  const operation = { GET: 'check', POST: 'login', DELETE: 'logout' }[req.method || ''];
  if (!operation) return res.status(405).end();
  if (req.headers['sec-fetch-site'] === 'cross-site') return res.status(403).end();
  const cookie = 'umademats_admin';
  const login = operation === 'login';
  if (login && !req.headers['content-type']?.startsWith('application/json')) return res.status(415).end();
  const credential = login ? req.body?.password : req.cookies[cookie];
  if (typeof credential !== 'string' || !credential || credential.length > 256) return res.status(401).end();
  const {data, error} = await supabase.rpc('portal_admin_access', {operation, credential});
  if (error) return res.status(503).end();
  if (!data) return res.status(401).end();
  if (operation !== 'check') {
    const secure = process.env.NODE_ENV === 'production' || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader('Set-Cookie',cookie+'='+(login ? data : '')+'; Path=/api/admin-session; HttpOnly; SameSite=Strict; Max-Age='+(login ? 28800 : 0)+(secure ? '; Secure' : ''));
  }
  return res.status(204).end();
}
