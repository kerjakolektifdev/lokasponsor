import 'server-only';
import { createHash } from 'node:crypto';
import { createClient } from '@/lib/supabase/server';

function getSessionIdentity(token:string){
  const payload=token.split('.')[1];
  if(!payload)return null;
  try{const normalized=payload.replace(/-/g,'+').replace(/_/g,'/');const claims=JSON.parse(Buffer.from(normalized,'base64').toString('utf8')) as {session_id?:string};return claims.session_id?createHash('sha256').update(claims.session_id).digest('hex'):null;}catch{return null;}
}
export async function getWorkspaceContext() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;
  const {data:{session}}=await supabase.auth.getSession();
  const identity=session?.access_token?getSessionIdentity(session.access_token):null;
  if(identity){
    const {data:existing}=await supabase.from('user_sessions').select('id,revoked_at').eq('user_id',user.id).eq('session_id',identity).maybeSingle();
    if(existing?.revoked_at){await supabase.auth.signOut();return null;}
    const{error}=await supabase.rpc('touch_user_session',{p_session_id:identity});if(error)return null;
  }
  const { data: profile } = await supabase.from('profiles').select('status').eq('user_id',user.id).maybeSingle();
  if (profile?.status === 'suspended') return null;
  const { data: membership, error } = await supabase
    .from('memberships')
    .select('organization_id,role,organizations(id,name,slug,plan_cache)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error || !membership) return null;
  return { supabase, user, organizationId: membership.organization_id, role: membership.role, organization: membership.organizations };
}
