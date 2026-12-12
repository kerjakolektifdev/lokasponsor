import {NextRequest,NextResponse} from 'next/server';
import {createElement as h} from 'react';
import {Document,Page,Text,View,renderToBuffer} from '@react-pdf/renderer';
import {getWorkspaceContext} from '@/lib/supabase/workspace';
import {documentThemes} from '@/config/document-themes';
import {createPdfStyles} from '@/config/pdf-styles';
import {writeAuditLog} from '@/lib/audit/write-audit-log';

function paragraph(title:string,body:unknown,styles:ReturnType<typeof createPdfStyles>){return h(View,null,h(Text,{style:styles.heading},title),h(Text,{style:styles.body},typeof body==='string'?body:'-'))}
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const ctx=await getWorkspaceContext();if(!ctx)return NextResponse.json({error:{code:'UNAUTHENTICATED'}},{status:401});
 const{id}=await params;const{data,error}=await ctx.supabase.from('proposals').select('id,title,content,template_id,subjects(name,type,audience_size,location,niche),templates(code)').eq('id',id).eq('organization_id',ctx.organizationId).is('deleted_at',null).maybeSingle();
 if(error||!data)return NextResponse.json({error:{code:'NOT_FOUND'}},{status:404});
 const content=data.content as Record<string,unknown>;const sections=(content.sections??{}) as Record<string,unknown>;const requestedTheme=(request.nextUrl.searchParams.get('theme')??data.templates?.[0]?.code) as keyof typeof documentThemes;const theme=documentThemes[requestedTheme]??documentThemes.minimalis;const styles=createPdfStyles(theme);
 const packageRows=Array.isArray(sections.sponsorshipPackages)?sections.sponsorshipPackages as {tier:string;price:number;benefits:string[]}[]:[];
 const children=[
  h(View,{key:'cover-band',style:styles.coverBand}),h(Text,{key:'brand',style:styles.brand},'LokaSponsor'),h(Text,{key:'eyebrow',style:styles.eyebrow},'PROPOSAL SPONSORSHIP'),h(Text,{key:'title',style:styles.title},data.title),
  paragraph('Ringkasan Eksekutif',content.executiveSummary,styles),paragraph('Tentang Program',sections.aboutProgram,styles),paragraph('Profil Audiens',sections.audienceProfile,styles),paragraph('Peluang Kemitraan',content.partnershipOpportunity,styles),paragraph('Kebutuhan Dukungan',content.fundingNeed,styles)
 ];
 if(packageRows.length){children.push(h(View,{key:'packages'},h(Text,{style:styles.heading},'Paket Sponsorship'),h(View,{style:styles.table},...packageRows.map(r=>h(View,{key:r.tier,style:styles.row},h(Text,{style:styles.cell},r.tier),h(Text,{style:styles.cell},`Rp ${Number(r.price).toLocaleString('id-ID')}`),h(Text,{style:styles.cell},r.benefits.join('; ')))))))}
 children.push(paragraph('Timeline',Array.isArray(sections.timeline)?(sections.timeline as {phase:string;activity:string}[]).map(v=>`${v.phase}: ${v.activity}`).join('\n'):'',styles),paragraph('Indikator Keberhasilan',Array.isArray(sections.kpi)?(sections.kpi as {metric:string;measurement:string}[]).map(v=>`${v.metric}: ${v.measurement}`).join('\n'):'',styles),paragraph('Estimasi ROI',sections.roi,styles),paragraph('Penutup',sections.closing,styles));
 const element=h(Document,{title:data.title,author:'LokaSponsor'},h(Page,{size:'A4',style:styles.page,wrap:true},...children,h(Text,{style:styles.footer,fixed:true},'Dibuat dengan LokaSponsor · Draft untuk ditinjau')));
 const buffer=await renderToBuffer(element);
 try {
  await writeAuditLog({organizationId:ctx.organizationId,actorId:ctx.user.id,action:'proposal.exported',entityType:'proposal',entityId:id,meta:{format:'pdf',theme:theme.name}});
 } catch {
  console.error('Proposal export audit log unavailable.', {proposalId:id,format:'pdf'});
 }
 return new NextResponse(new Uint8Array(buffer),{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="lokasponsor-proposal-${id}.pdf"`,'Cache-Control':'private, no-store'}})
}
