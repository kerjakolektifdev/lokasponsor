import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';

export async function GET(request:Request){
 const supabase=await createClient();
 const{data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Unauthorized'}, {status:401});
 const conversationId=new URL(request.url).searchParams.get('conversationId');
 if(!conversationId)return NextResponse.json({error:'conversationId required'}, {status:400});
 const{data:conversation}=await supabase.from('support_conversations').select('id').eq('id',conversationId).eq('customer_id',user.id).maybeSingle();
 if(!conversation)return NextResponse.json({error:'Conversation not found'}, {status:404});
 const{data,error}=await supabase.from('support_messages').select('id,sender_type,body,created_at').eq('conversation_id',conversationId).order('created_at',{ascending:true}).limit(300);
 if(error)return NextResponse.json({error:'Messages unavailable'}, {status:500});
 return NextResponse.json({data:data??[]});
}

export async function POST(request:Request){
 const supabase=await createClient();
 const{data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Unauthorized'}, {status:401});
 const body=await request.json().catch(()=>null) as {conversationId?:string;message?:string}|null;
 const conversationId=body?.conversationId?.trim();
 const message=body?.message?.trim();
 if(!conversationId||!message||message.length>10000)return NextResponse.json({error:'Invalid message'}, {status:400});
 const{data:conversation}=await supabase.from('support_conversations').select('id').eq('id',conversationId).eq('customer_id',user.id).maybeSingle();
 if(!conversation)return NextResponse.json({error:'Conversation not found'}, {status:404});
 const{data,error}=await supabase.from('support_messages').insert({conversation_id:conversationId,sender_id:user.id,sender_type:'customer',body:message}).select('id,sender_type,body,created_at').single();
 if(error)return NextResponse.json({error:'Could not send message'}, {status:500});
 await supabase.from('support_conversations').update({last_message_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',conversationId);
 return NextResponse.json({data});
}
