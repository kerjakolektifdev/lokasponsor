import {NextResponse} from 'next/server';
import {getAuthenticatedContext} from '@/lib/supabase/auth-context';
import {SUPPORT_ACKNOWLEDGEMENT} from '@/features/support/messages';

export async function GET(request:Request){
 const authContext=await getAuthenticatedContext();
 if(!authContext)return NextResponse.json({error:'Unauthorized'}, {status:401});
 const{supabase,user}=authContext;
 const conversationId=new URL(request.url).searchParams.get('conversationId');
 if(!conversationId)return NextResponse.json({error:'conversationId required'}, {status:400});
 const{data:conversation}=await supabase.from('support_conversations').select('id').eq('id',conversationId).eq('customer_id',user.id).maybeSingle();
 if(!conversation)return NextResponse.json({error:'Conversation not found'}, {status:404});
 const{data,error}=await supabase.from('support_messages').select('id,sender_type,body,created_at').eq('conversation_id',conversationId).order('created_at',{ascending:true}).limit(300);
 if(error)return NextResponse.json({error:'Messages unavailable'}, {status:500});
 return NextResponse.json({data:data??[]});
}

export async function POST(request:Request){
 const authContext=await getAuthenticatedContext();
 if(!authContext)return NextResponse.json({error:'Unauthorized'}, {status:401});
 const{supabase,user}=authContext;
 const body=await request.json().catch(()=>null) as {conversationId?:string;message?:string}|null;
 const conversationId=body?.conversationId?.trim();
 const message=body?.message?.trim();
 if(!conversationId||!message||message.length>10000)return NextResponse.json({error:'Invalid message'}, {status:400});
 const{data:conversation}=await supabase.from('support_conversations').select('id').eq('id',conversationId).eq('customer_id',user.id).maybeSingle();
 if(!conversation)return NextResponse.json({error:'Conversation not found'}, {status:404});
 const{data:previousMessages,error:historyError}=await supabase.from('support_messages').select('id').eq('conversation_id',conversationId).eq('sender_type','customer').limit(1);
 if(historyError)return NextResponse.json({error:'Could not check conversation history'}, {status:500});
 const sendAcknowledgement=(previousMessages??[]).length===0;
 const{data,error}=await supabase.from('support_messages').insert({conversation_id:conversationId,sender_id:user.id,sender_type:'customer',body:message}).select('id,sender_type,body,created_at').single();
 if(error)return NextResponse.json({error:'Could not send message'}, {status:500});
 let autoReply=null;
 if(sendAcknowledgement){
  const{data:reply,error:replyError}=await supabase.from('support_messages').insert({conversation_id:conversationId,sender_id:user.id,sender_type:'system',body:SUPPORT_ACKNOWLEDGEMENT}).select('id,sender_type,body,created_at').single();
  if(replyError){
   await supabase.from('support_conversations').update({last_message_at:data.created_at,updated_at:data.created_at}).eq('id',conversationId);
   return NextResponse.json({data,error:'Pesan terkirim, tetapi konfirmasi otomatis belum dapat dikirim.'},{status:503});
  }
  autoReply=reply;
 }
 const lastMessageAt=autoReply?.created_at??data.created_at;
 await supabase.from('support_conversations').update({last_message_at:lastMessageAt,updated_at:lastMessageAt}).eq('id',conversationId);
 return NextResponse.json({data,autoReply});
}
