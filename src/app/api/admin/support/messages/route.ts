import {NextResponse} from 'next/server';
import {getAdminContext} from '@/features/admin/services/admin-context';
import {createAdminClient} from '@/lib/supabase/admin';
import {writeAuditLog} from '@/lib/audit/write-audit-log';

export async function GET(request:Request){
  const ctx=await getAdminContext('users.read');
  if(!ctx)return NextResponse.json({error:'Forbidden'}, {status:403});
  const conversationId=new URL(request.url).searchParams.get('conversationId');
  if(!conversationId)return NextResponse.json({error:'conversationId required'}, {status:400});
  const admin=createAdminClient();
  const{data,error}=await admin.from('support_messages').select('id,sender_type,body,created_at').eq('conversation_id',conversationId).order('created_at',{ascending:true}).limit(300);
  if(error)return NextResponse.json({error:'Messages unavailable'}, {status:500});
  return NextResponse.json({data:data??[]});
}

export async function POST(request:Request){
  const ctx=await getAdminContext('users.notes.write');
  if(!ctx)return NextResponse.json({error:'Forbidden'}, {status:403});
  const body=await request.json().catch(()=>null) as {conversationId?:string;message?:string}|null;
  const conversationId=body?.conversationId?.trim();
  const message=body?.message?.trim();
  if(!conversationId||!message||message.length>10000)return NextResponse.json({error:'Invalid message'}, {status:400});
  const admin=createAdminClient();
  const{data:conversation,error:conversationError}=await admin.from('support_conversations').select('id,customer_id').eq('id',conversationId).maybeSingle();
  if(conversationError||!conversation)return NextResponse.json({error:'Conversation not found'}, {status:404});
  const{data:inserted,error}=await admin.from('support_messages').insert({conversation_id:conversationId,sender_id:ctx.userId,sender_type:'admin',body:message}).select('id,conversation_id,sender_type,body,created_at').single();
  if(error)return NextResponse.json({error:'Could not send message'}, {status:500});
  await admin.from('support_conversations').update({assigned_admin_id:ctx.adminId,last_message_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',conversationId);
  await writeAuditLog({actorId:ctx.userId,action:'support.message.sent',entityType:'support_conversation',entityId:conversationId,meta:{messageId:inserted.id,requestId:ctx.requestId}});
  return NextResponse.json({data:inserted});
}
