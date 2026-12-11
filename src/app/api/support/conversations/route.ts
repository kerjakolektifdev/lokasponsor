import {NextResponse} from 'next/server';
import {getAuthenticatedContext} from '@/lib/supabase/auth-context';

export async function GET(){
 const authContext=await getAuthenticatedContext();
 if(!authContext)return NextResponse.json({error:'Unauthorized'}, {status:401});
 const{supabase,user}=authContext;
 const{data,error}=await supabase.from('support_conversations').select('id,subject,status,priority,channel,last_message_at,created_at').eq('customer_id',user.id).order('last_message_at',{ascending:false}).limit(50);
 if(error?.code==='PGRST205')return NextResponse.json({data:{conversations:[],migrationRequired:true}});
 if(error)return NextResponse.json({error:'Support unavailable'}, {status:500});
 return NextResponse.json({data:{conversations:data??[],migrationRequired:false}});
}

export async function POST(){
 const authContext=await getAuthenticatedContext();
 if(!authContext)return NextResponse.json({error:'Unauthorized'}, {status:401});
 const{supabase,user}=authContext;
 const{data,error}=await supabase.from('support_conversations').insert({customer_id:user.id,subject:'Percakapan baru',status:'open'}).select('id,subject,status,priority,channel,last_message_at,created_at').single();
 if(error)return NextResponse.json({error:'Could not create conversation'}, {status:500});
 return NextResponse.json({data},{status:201});
}
