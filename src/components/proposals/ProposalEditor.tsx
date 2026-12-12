'use client';
import {useEffect,useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {AppShell} from '@/components/layout/AppShell';
import {PageHeader} from '@/components/layout/PageHeader';
type Proposal={id:string;title:string;version:number;content:Record<string,unknown>};
export function ProposalEditor({id}:{id:string}) {
 const router=useRouter();
 const[data,setData]=useState<Proposal|null>(null);
 const[title,setTitle]=useState('');
 const[summary,setSummary]=useState('');
 const[opportunity,setOpportunity]=useState('');
 const[funding,setFunding]=useState('');
 const[busy,setBusy]=useState(false);
 const[loading,setLoading]=useState(true);
 const[message,setMessage]=useState('');
 async function load() {
  setLoading(true);setMessage('');
  try {
   const r=await fetch(`/api/proposals/${id}`);
   const j=await r.json().catch(()=>null);
   if(!r.ok)throw new Error(j?.error?.message??'Proposal tidak dapat dimuat.');
   const p=(Array.isArray(j?.data)?j.data[0]:j?.data) as Proposal|undefined;
   if(!p)throw new Error('Proposal tidak dapat dimuat.');
   setData(p);setTitle(p.title);setSummary(String(p.content.executiveSummary??''));setOpportunity(String(p.content.partnershipOpportunity??''));setFunding(String(p.content.fundingNeed??''));
  } catch(e){setMessage(e instanceof Error?e.message:'Proposal tidak dapat dimuat.')}
  finally{setLoading(false)}
 }
 useEffect(()=>{
  let active=true;
  fetch(`/api/proposals/${id}`).then(async r=>{
   const j=await r.json().catch(()=>null);
   if(!active)return;
   if(!r.ok){setMessage(j?.error?.message??'Proposal tidak dapat dimuat.');return;}
   const p=(Array.isArray(j?.data)?j.data[0]:j?.data) as Proposal|undefined;
   if(!p){setMessage('Proposal tidak dapat dimuat.');return;}
   setData(p);setTitle(p.title);setSummary(String(p.content.executiveSummary??''));setOpportunity(String(p.content.partnershipOpportunity??''));setFunding(String(p.content.fundingNeed??''));
  }).catch(()=>{if(active)setMessage('Proposal tidak dapat dimuat.')}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[id]);
 async function save(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!data)return;setBusy(true);setMessage('');const content={...data.content,executiveSummary:summary,partnershipOpportunity:opportunity,fundingNeed:funding,sections:{...((data.content.sections??{}) as Record<string,unknown>),executiveSummary:summary,partnershipOpportunity:opportunity,fundingNeed:funding}};try{const r=await fetch(`/api/proposals/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,content,expectedVersion:data.version,changeNote:'Penyuntingan manual'})});const j=await r.json();if(!r.ok)throw new Error(j.error?.message??'Proposal gagal disimpan.');const saved=(Array.isArray(j.data)?j.data[0]:j.data) as Proposal|undefined;if(!saved)throw new Error('Proposal gagal disimpan.');setData(saved);setTitle(saved.title);setSummary(String(saved.content.executiveSummary??summary));setOpportunity(String(saved.content.partnershipOpportunity??opportunity));setFunding(String(saved.content.fundingNeed??funding));setMessage('Perubahan tersimpan sebagai versi baru.');router.refresh()}catch(e){setMessage(e instanceof Error?e.message:'Proposal gagal disimpan.')}finally{setBusy(false)}}
 return <AppShell active="Proposal"><div className="content"><PageHeader eyebrow="PROPOSAL / EDITOR" title="Edit proposal" description="Perubahan disimpan sebagai versi baru. Konflik versi perlu dimuat ulang sebelum mencoba lagi."/><form className="card form-card" onSubmit={save}>{loading?<p className="sub">Memuat proposal…</p>:!data?<><p className="sub">Proposal belum dapat dimuat.</p><button type="button" className="btn secondary" onClick={()=>{setLoading(true);setMessage('');void load()}}>Coba lagi</button></>:<><div className="formfield"><label htmlFor="title">Judul proposal</label><input id="title" className="input" required minLength={2} maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/></div><div className="formfield"><label htmlFor="summary">Ringkasan eksekutif</label><textarea id="summary" className="input" rows={5} required value={summary} onChange={e=>setSummary(e.target.value)}/></div><div className="formfield"><label htmlFor="opportunity">Peluang kemitraan</label><textarea id="opportunity" className="input" rows={5} required value={opportunity} onChange={e=>setOpportunity(e.target.value)}/></div><div className="formfield"><label htmlFor="funding">Kebutuhan dukungan</label><textarea id="funding" className="input" rows={4} required value={funding} onChange={e=>setFunding(e.target.value)}/></div><button className="btn" disabled={busy}>{busy?'Menyimpan…':`Simpan sebagai versi ${data.version+1}`}</button></>}{message&&<p className={data?'form-note':'form-error'} role="status">{message}</p>}</form></div></AppShell>}
