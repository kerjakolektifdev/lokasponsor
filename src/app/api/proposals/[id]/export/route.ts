import {NextRequest,NextResponse} from 'next/server';
import {Document,Packer,Paragraph,TextRun,HeadingLevel,Footer,AlignmentType} from 'docx';
import {getWorkspaceContext} from '@/lib/supabase/workspace';
import {documentThemes} from '@/config/document-themes';
import {writeAuditLog} from '@/lib/audit/write-audit-log';
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const ctx=await getWorkspaceContext();if(!ctx)return NextResponse.json({error:{code:'UNAUTHENTICATED'}},{status:401});
 const{id}=await params;const{data,error}=await ctx.supabase.from('proposals').select('id,title,content,subjects(name,type,audience_size,location,niche),templates(code)').eq('id',id).eq('organization_id',ctx.organizationId).is('deleted_at',null).maybeSingle();
 if(error||!data)return NextResponse.json({error:{code:'NOT_FOUND'}},{status:404});
 const key=(request.nextUrl.searchParams.get('theme')??data.templates?.[0]?.code) as keyof typeof documentThemes;const theme=documentThemes[key]??documentThemes.minimalis;const content=data.content as Record<string,unknown>;const sections=(content.sections??{}) as Record<string,unknown>;
 const heading=(text:string,level:typeof HeadingLevel.HEADING_1|typeof HeadingLevel.HEADING_2=HeadingLevel.HEADING_1)=>new Paragraph({heading:level,children:[new TextRun({text,bold:true,color:theme.primary,font:theme.font})],spacing:{before:320,after:140},keepNext:true});
 const paragraph=(label:string,value:unknown)=>new Paragraph({children:[new TextRun({text:label?`${label}\n`:'' ,bold:Boolean(label),color:theme.secondary,font:theme.font}),new TextRun({text:typeof value==='string'?value:'-',color:theme.secondary,font:theme.font})],spacing:{after:240}});
 const children:Paragraph[]=[new Paragraph({children:[new TextRun({text:'LokaSponsor',bold:true,color:theme.primary,size:28,font:theme.font})],spacing:{after:180}}),new Paragraph({children:[new TextRun({text:'PROPOSAL SPONSORSHIP',bold:true,color:theme.muted,size:16,font:theme.font})],spacing:{after:240}}),new Paragraph({children:[new TextRun({text:data.title,bold:true,color:theme.secondary,size:36,font:theme.font})],spacing:{after:500}}),heading('Ringkasan Eksekutif'),paragraph('',content.executiveSummary),heading('Tentang Program'),paragraph('',sections.aboutProgram),heading('Profil Audiens'),paragraph('Nama program',data.subjects?.[0]?.name),paragraph('Jumlah audiens',Number(data.subjects?.[0]?.audience_size??0).toLocaleString('id-ID')),paragraph('Lokasi',data.subjects?.[0]?.location),paragraph('Niche',(data.subjects?.[0]?.niche??[]).join(', ')),heading('Peluang Kemitraan'),paragraph('',content.partnershipOpportunity),heading('Kebutuhan Dukungan'),paragraph('',content.fundingNeed)];
 const packages=Array.isArray(sections.sponsorshipPackages)?sections.sponsorshipPackages as {tier:string;price:number;benefits:string[]}[]:[];if(packages.length){children.push(heading('Paket Sponsorship'));for(const item of packages)children.push(paragraph(`${item.tier} · Rp ${Number(item.price).toLocaleString('id-ID')}`,item.benefits.join(' • ')))}
 const timeline=Array.isArray(sections.timeline)?sections.timeline as {phase:string;activity:string}[]:[];if(timeline.length){children.push(heading('Timeline'));for(const item of timeline)children.push(paragraph(item.phase,item.activity))}
 const kpis=Array.isArray(sections.kpi)?sections.kpi as {metric:string;measurement:string}[]:[];if(kpis.length){children.push(heading('Indikator Keberhasilan'));for(const item of kpis)children.push(paragraph(item.metric,item.measurement))}
 children.push(heading('Estimasi ROI'),paragraph('',sections.roi),heading('Penutup'),paragraph('',sections.closing),new Paragraph({children:[new TextRun({text:'Dokumen ini merupakan draft untuk ditinjau.',italics:true,color:theme.muted,font:theme.font})],spacing:{before:500}}));
 const doc=new Document({styles:{default:{document:{run:{font:theme.font,size:21,color:theme.secondary}}}},sections:[{properties:{page:{margin:{top:1417,bottom:1247,left:1247,right:1134}}},footers:{default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:'Dibuat dengan LokaSponsor',color:theme.muted,size:18,font:theme.font})]})]})},children}]});
 const buffer=await Packer.toBuffer(doc);
 try {
  await writeAuditLog({organizationId:ctx.organizationId,actorId:ctx.user.id,action:'proposal.exported',entityType:'proposal',entityId:id,meta:{format:'docx',theme:theme.name}});
 } catch {
  console.error('Proposal export audit log unavailable.', {proposalId:id,format:'docx'});
 }
 return new NextResponse(new Uint8Array(buffer),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','Content-Disposition':`attachment; filename="lokasponsor-proposal-${id}.docx"`,'Cache-Control':'private, no-store'}})
}
