'use client';

import {FormEvent,useEffect,useMemo,useRef,useState} from 'react';
import {Search,Send} from 'lucide-react';
import {createClient} from '@/lib/supabase/browser';
import {mergeSupportMessages,type SupportMessage} from '@/features/support/messages';

type Conversation={id:string;customer_id:string;customer_name:string;subject:string;status:string;priority:string;channel:string;last_message_at:string};

export function AdminSupportWorkspace(){
 const[conversations,setConversations]=useState<Conversation[]>([]);
 const[messages,setMessages]=useState<SupportMessage[]>([]);
 const[selected,setSelected]=useState<string|null>(null);
 const selectedRef=useRef<string|null>(null);
 const[query,setQuery]=useState('');
 const[message,setMessage]=useState('');
 const[notice,setNotice]=useState('');
 useEffect(()=>{
  fetch('/api/admin/support',{cache:'no-store'}).then(r=>r.json()).then(j=>{
   setConversations(j.data?.conversations??[]);
   if(j.data?.migrationRequired)setNotice('Migration 0024_support_center.sql belum diterapkan ke database.');
  }).catch(()=>setNotice('Data support tidak dapat dimuat.'));
 },[]);
 useEffect(()=>{
  if(!selected)return;
  const conversationId=selected;
  const supabase=createClient();
  const channel=supabase.channel(`support:${conversationId}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'support_messages',filter:`conversation_id=eq.${conversationId}`},payload=>{
   if(selectedRef.current!==conversationId)return;
   const message=payload.new as SupportMessage;
   setMessages(current=>mergeSupportMessages(current,[message]));
  }).subscribe();
  return()=>{void supabase.removeChannel(channel)};
 },[selected]);
 const filtered=useMemo(()=>conversations.filter(c=>`${c.subject} ${c.customer_name} ${c.customer_id}`.toLowerCase().includes(query.toLowerCase())),[conversations,query]);
 async function choose(id:string){
  selectedRef.current=id;
  setSelected(id);setMessages([]);
  fetch(`/api/admin/support/messages?conversationId=${encodeURIComponent(id)}`,{cache:'no-store'})
   .then(r=>r.json())
   .then(j=>{if(selectedRef.current===id)setMessages(current=>mergeSupportMessages(current,j.data??[]))})
   .catch(()=>setNotice('Riwayat pesan tidak dapat dimuat.'));
 }
 async function send(event:FormEvent){
  event.preventDefault();
  if(!selected||!message.trim())return;
  const conversationId=selected;
  const response=await fetch('/api/admin/support/messages',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({conversationId,message})});
  if(!response.ok){setNotice('Pesan gagal dikirim.');return;}
  const{data}=await response.json();
  if(selectedRef.current===conversationId)setMessages(current=>mergeSupportMessages(current,[data]));
  setMessage('');
 }
 const current=conversations.find(c=>c.id===selected);
 return <div>
  {notice&&<p className="form-note" style={{marginBottom:12}}>{notice}</p>}
  <div className="support-layout">
   <aside className="support-inbox">
    <div className="support-toolbar"><Search size={16}/><input className="input" aria-label="Cari percakapan" placeholder="Cari pelanggan atau percakapan" value={query} onChange={e=>setQuery(e.target.value)}/></div>
    <div className="support-tabs"><button className="support-tab active">Open</button><button className="support-tab">Unassigned</button><button className="support-tab">All</button></div>
    {filtered.length?filtered.map(c=>{
     const initials=c.customer_name.split(' ').map(v=>v[0]).join('').slice(0,2).toUpperCase();
     return <button key={c.id} className={`conversation-row ${selected===c.id?'active':''}`} onClick={()=>void choose(c.id)}>
      <span className="avatar">{initials||'US'}</span><span className="conversation-meta"><b>{c.customer_name}</b><p>{c.subject} · {c.channel} · {c.priority}</p></span><span className="conversation-time">{new Date(c.last_message_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</span>
     </button>;
    }):<div className="support-empty">Belum ada percakapan support.</div>}
   </aside>
   <section className="support-thread">
    <div className="thread-main">
     <header className="thread-header">{current?<div><b>{current.customer_name}</b><small>{current.subject} · {current.status} · ID {current.customer_id}</small></div>:<div><b>Support workspace</b><small>Pilih percakapan</small></div>}<span className="pill">{current?.priority??'Live'}</span></header>
     <div className="thread-messages">{messages.length?messages.map(m=><div key={m.id} className={`message-bubble ${m.sender_type==='admin'?'admin':''}`}><p>{m.body}</p><small>{m.sender_type==='admin'?'Anda':m.sender_type==='system'?'Balasan otomatis':'Pelanggan'} · {new Date(m.created_at).toLocaleString('id-ID')}</small></div>):<div className="support-empty">{selected?'Riwayat pesan belum tersedia.':'Pilih percakapan untuk melihat pesan.'}</div>}</div>
     <form className="thread-compose" onSubmit={send}><textarea className="input" aria-label="Balas pelanggan" placeholder="Tulis balasan..." value={message} onChange={e=>setMessage(e.target.value)}/><button className="btn" type="submit" disabled={!selected||!message.trim()}><Send size={15}/>Kirim</button></form>
    </div>
    <aside className="customer-panel"><h3>CUSTOMER 360</h3><div className="customer-detail">{current?<>Nama {current.customer_name}<br/>ID <code>{current.customer_id}</code><br/>Status {current.status}<br/>Channel {current.channel}</>:<>Pilih pelanggan untuk melihat ringkasan.</>}</div><h3>STATUS</h3><span className="pill green">{current?.status??'—'}</span></aside>
   </section>
  </div>
 </div>
}
