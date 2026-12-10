import {NextResponse} from 'next/server';
import {getAdminContext} from '@/features/admin/services/admin-context';
import {createAdminClient} from '@/lib/supabase/admin';

export async function GET(){
  const ctx=await getAdminContext('users.read');
  if(!ctx)return NextResponse.json({error:'Forbidden'}, {status:403});
  const admin=createAdminClient();
  const[{data:conversations,error:conversationError},{data:tickets,error:ticketError}]=await Promise.all([
    admin.from('support_conversations').select('id,customer_id,subject,status,priority,channel,last_message_at,created_at').order('last_message_at',{ascending:false}).limit(100),
    admin.from('support_tickets').select('id,customer_id,conversation_id,title,status,priority,created_at').order('updated_at',{ascending:false}).limit(100),
  ]);
  if(conversationError&&conversationError.code==='PGRST205')return NextResponse.json({data:{conversations:[],tickets:[],migrationRequired:true}});
  if(conversationError||ticketError)return NextResponse.json({error:'Support data unavailable'}, {status:500});
  const customerIds=[...new Set((conversations??[]).map(conversation=>conversation.customer_id))];
  const{data:profiles,error:profileError}=customerIds.length
    ?await admin.from('profiles').select('user_id,full_name').in('user_id',customerIds)
    :{data:[],error:null};
  if(profileError)return NextResponse.json({error:'Customer profiles unavailable'}, {status:500});
  const names=new Map((profiles??[]).map(profile=>[profile.user_id,profile.full_name]));
  const conversationsWithNames=(conversations??[]).map(conversation=>({
    ...conversation,
    customer_name:names.get(conversation.customer_id)||'Pengguna',
  }));
  return NextResponse.json({data:{conversations:conversationsWithNames,tickets:tickets??[],migrationRequired:false}});
}
