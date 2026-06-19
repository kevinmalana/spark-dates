import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  const authHeader = req.headers.get('Authorization')
  if (authHeader !== `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
  }
  
  // Use native postgres via pg module in edge runtime
  // Actually in Deno edge functions we can use postgres directly
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  
  // Run SQL via the internal pg connection available in edge functions
  const { Pool } = await import('https://deno.land/x/postgres@v0.17.0/mod.ts')
  
  const dbUrl = Deno.env.get('SUPABASE_DB_URL') || 
    `postgresql://postgres:${Deno.env.get('DB_PASSWORD')}@db.pbxzwmkhctzpkncidxin.supabase.co:5432/postgres`
  
  const pool = new Pool(dbUrl, 1, true)
  const connection = await pool.connect()
  
  const migrations = [
    `ALTER TABLE public.events ADD COLUMN IF NOT EXISTS host_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL`,
    `CREATE TABLE IF NOT EXISTS public.messages (id UUID DEFAULT gen_random_uuid() PRIMARY KEY, match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE, sender_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE, content TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now() NOT NULL)`,
  ]
  
  const results = []
  for (const sql of migrations) {
    try {
      await connection.queryArray(sql)
      results.push({ sql: sql.substring(0, 60), status: 'OK' })
    } catch (e) {
      results.push({ sql: sql.substring(0, 60), status: 'ERROR', error: e.message })
    }
  }
  
  connection.release()
  await pool.end()
  
  return new Response(JSON.stringify({ results }), {
    headers: { 'Content-Type': 'application/json' }
  })
})
