import Link from 'next/link';import {notFound} from 'next/navigation';import {AppShell} from '@/components/layout/AppShell';import {PageHeader} from '@/components/layout/PageHeader';import {getWorkspaceContext} from '@/lib/supabase/workspace';import {ExportLinks} from '@/components/proposals/ExportLinks';
import {PrintProposalButton} from '@/components/proposals/PrintProposalButton';

export default async function ProposalPreview({params}:{params:Promise<{id:string}>}){
 const{id}=await params;
 const ctx=await getWorkspaceContext();
 if(!ctx)notFound();
 const{data,error}=await ctx.supabase
  .from('proposals')
  .select('id,title,status,tone,version,content,updated_at,subjects(name,type,audience_size,location,niche),templates(code)')
  .eq('id',id)
  .eq('organization_id',ctx.organizationId)
  .is('deleted_at',null)
  .maybeSingle();
 if(error||!data)notFound();
 const content=data.content as Record<string,unknown>;
 const sections=(content.sections??{}) as Record<string,unknown>;
 const text=(value:unknown)=>typeof value==='string'?value:'';
 const packages=Array.isArray(sections.sponsorshipPackages)?sections.sponsorshipPackages as {tier:string;price:number;benefits:string[]}[]:[];
 const timeline=Array.isArray(sections.timeline)?sections.timeline as {phase:string;activity:string}[]:[];
 const kpis=Array.isArray(sections.kpi)?sections.kpi as {metric:string;measurement:string}[]:[];
 return <AppShell active="Proposal"><div className="content">
  <PageHeader eyebrow="PROPOSAL / PREVIEW" title={data.title} description={`Versi ${data.version} · Diperbarui ${new Date(data.updated_at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'})}`}/>
  <div className="card proposal-document">
   <div className="proposal-doc-head"><b>LokaSponsor</b><span>PROPOSAL SPONSORSHIP</span></div>
   <h1>{data.title}</h1>
   <section><h2>Ringkasan Eksekutif</h2><p>{text(content.executiveSummary)}</p></section>
   <section><h2>Tentang Program</h2><p>{text(sections.aboutProgram)}</p></section>
   <section><h2>Profil Audiens</h2><p>{data.subjects?.[0]?.name??'Program'} · {Number(data.subjects?.[0]?.audience_size??0).toLocaleString('id-ID')} audiens · {data.subjects?.[0]?.location??'Lokasi belum ditentukan'}</p><p>{text(sections.audienceProfile)}</p></section>
   <section><h2>Peluang Kemitraan</h2><p>{text(content.partnershipOpportunity)}</p></section>
   <section><h2>Kebutuhan Dukungan</h2><p>{text(content.fundingNeed)}</p></section>
   {packages.length>0&&<section><h2>Paket Sponsorship</h2>{packages.map(item=><div key={item.tier} style={{marginBottom:12}}><b>{item.tier} · Rp {Number(item.price).toLocaleString('id-ID')}</b><p>{item.benefits.join(' • ')}</p></div>)}</section>}
   {timeline.length>0&&<section><h2>Timeline</h2>{timeline.map(item=><p key={item.phase}><b>{item.phase}</b><br/>{item.activity}</p>)}</section>}
   {kpis.length>0&&<section><h2>Indikator Keberhasilan</h2>{kpis.map(item=><p key={item.metric}><b>{item.metric}</b><br/>{item.measurement}</p>)}</section>}
   <section><h2>Estimasi ROI</h2><p>{text(sections.roi)}</p></section>
   <section><h2>Penutup</h2><p>{text(sections.closing)}</p></section>
   <footer>Dibuat dengan LokaSponsor · Dokumen ini merupakan draft untuk ditinjau</footer>
  </div>
  <div className="action-row"><Link href={`/proposals/${id}/edit`} className="btn">Edit proposal</Link><Link href={`/proposals/${id}/versions`} className="btn secondary">Riwayat versi</Link><ExportLinks proposalId={id} initialTheme={data.templates?.[0]?.code??'minimalis'}/><PrintProposalButton/></div>
 </div></AppShell>;
}
