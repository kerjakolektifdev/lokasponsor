import { NextRequest,NextResponse } from 'next/server';
import { z } from 'zod';
import { getWorkspaceContext } from '@/lib/supabase/workspace';
import { proposalSchema } from '@/features/generate/schemas/proposal.schema';
import { generateProposal } from '@/features/generate/services/generate-proposal';
const createSchema=z.object({input:proposalSchema,templateId:z.string().uuid().optional()});
const response=(data:unknown,error:unknown,status=200)=>NextResponse.json({data,error}, {status});
export async function GET(){
 const ctx=await getWorkspaceContext();if(!ctx)return response(null,{code:'UNAUTHENTICATED',message:'Silakan masuk terlebih dahulu.'},401);
 const {data,error}=await ctx.supabase.from('proposals').select('id,title,status,tone,version,updated_at,subjects(name,type)').eq('organization_id',ctx.organizationId).is('deleted_at',null).order('updated_at',{ascending:false}).limit(100);
 if(error)return response(null,{code:'QUERY_FAILED',message:'Proposal belum dapat dimuat.'},503);return response(data,null);
}
export async function POST(request:NextRequest){
 const ctx=await getWorkspaceContext();if(!ctx)return response(null,{code:'UNAUTHENTICATED',message:'Silakan masuk terlebih dahulu.'},401);
 if(!['owner','admin','member'].includes(ctx.role))return response(null,{code:'FORBIDDEN',message:'Peran kamu hanya dapat melihat data.'},403);
 const parsed=createSchema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return response(null,{code:'VALIDATION_ERROR',message:'Periksa kembali data proposal.',details:parsed.error.flatten()},400);
 const {input,templateId}=parsed.data;
 const{data:subscription}=await ctx.supabase.from('subscriptions').select('plan_code').eq('organization_id',ctx.organizationId).maybeSingle();const plan=subscription?.plan_code??'free';const level:Record<string,number>={free:0,pro:1,business:2};let selectedTemplate=templateId;if(selectedTemplate){const{data:template}=await ctx.supabase.from('templates').select('id,min_plan,is_active').eq('id',selectedTemplate).maybeSingle();if(!template||!template.is_active)return response(null,{code:'TEMPLATE_NOT_FOUND',message:'Template tidak tersedia.'},404);if((level[template.min_plan]??99)>(level[plan]??0))return response(null,{code:'PLAN_REQUIRED',message:`Template ini tersedia mulai paket ${template.min_plan}.`},402)}else{const{data:defaultTemplate}=await ctx.supabase.from('templates').select('id').eq('code','minimalis').eq('is_active',true).maybeSingle();selectedTemplate=defaultTemplate?.id??undefined}
 const generated=generateProposal(input);
 const content={...generated,summary:{name:input.name,type:input.type,goal:input.goal,location:input.location,audienceSize:input.audienceSize,niche:input.niche,budget:input.budget}};
 const subject={type:input.type,name:input.name,description:input.goal,audience_size:input.audienceSize,location:input.location,niche:input.niche};
 const {data,error}=await ctx.supabase.rpc('create_proposal_record',{p_org:ctx.organizationId,p_subject:subject,p_title:generated.title,p_tone:input.tone,p_seed:hashSeed(input),p_content:content,p_template:selectedTemplate??null});
 if(error){const limit=error.message.includes('PLAN_LIMIT_REACHED');return response(null,{code:limit?'LIMIT_REACHED':'CREATE_FAILED',message:limit?'Batas proposal paket saat ini tercapai. Tingkatkan paket untuk membuat proposal baru.':'Proposal belum dapat disimpan.'},limit?402:503)}
 const created=Array.isArray(data)?data[0]:data;
 if(!created)return response(null,{code:'CREATE_FAILED',message:'Proposal belum dapat disimpan.'},503);
 return response(created,null,201);
}
function hashSeed(value:unknown){const text=JSON.stringify(value);let hash=2166136261;for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619)}return hash>>>0}
