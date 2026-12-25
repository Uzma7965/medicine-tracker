import { createClient } from '@supabase/supabase-js';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
Deno.serve(async req => {
  const reply = (status: number) => Response.json({ deleted: status === 200 }, { status, headers });
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  if (req.method !== 'POST') return reply(405);
  try {
    const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return reply(401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const options = { auth: { persistSession: false, autoRefreshToken: false } };
    const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, options);
    const { data: { user }, error } = await client.auth.getUser(token);
    if (error || !user?.email) return reply(401);
    const { password, confirmation } = await req.json();
    if (confirmation !== 'DELETE' || typeof password !== 'string' || !password) return reply(400);
    const check = await client.auth.signInWithPassword({ email: user.email, password });
    if (check.error?.status === 429) return reply(429);
    if (check.error && check.error.code !== 'invalid_credentials') return reply(503);
    if (check.error || check.data.user?.id !== user.id) return reply(403);
    // Never accept a target user ID from the request.
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, options);
    const result = await admin.auth.admin.deleteUser(user.id);
    return reply(result.error ? 500 : 200);
  } catch {
    return reply(500);
  }
});
