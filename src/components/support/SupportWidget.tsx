'use client';

import {FormEvent,useEffect,useState} from 'react';
import {Headset,Send,X} from 'lucide-react';
import {createClient} from '@/lib/supabase/browser';
import {mergeSupportMessages,type SupportMessage} from '@/features/support/messages';

type Conversation={id:string;subject:string};

export function SupportWidget(){
 const[open,setOpen]=useState(false);
 const[conversation,setConversation]=useState<Conversation|null>(null);
 const[messages,setMessages]=useState<SupportMessage[]>([]);
 const[body,setBody]=useState('');
 useEffect(()=>{
  if(!open||!conversation)return;
  const supabase=createClient();
  const channel=supabase.channel(`customer-support:${conversation.id}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'support_messages',filter:`conversation_id=eq.${conversation.id}`},payload=>{
   const message=payload.new as SupportMessage;
   setMessages(current=>mergeSupportMessages(current,[message]));
  }).subscribe();
  return()=>{void supabase.removeChannel(channel)};
 },[open,conversation]);
 useEffect(()=>{
  if(!open)return;
  fetch('/api/support/conversations',{cache:'no-store'}).then(r=>r.json()).then(async j=>{
   let current=j.data?.conversations?.[0];
   if(!current&&!j.data?.migrationRequired){
    const created=await fetch('/api/support/conversations',{method:'POST'});
    const createdJson=await created.json();current=createdJson.data;
   }
   if(!current)return;
   setConversation(current);
   const response=await fetch(`/api/support/messages?conversationId=${encodeURIComponent(current.id)}`,{cache:'no-store'});
   const messageJson=await response.json();setMessages(current=>mergeSupportMessages(current,messageJson.data??[]));
  }).catch(()=>{});
 },[open]);
 async function send(event:FormEvent){
  event.preventDefault();
  if(!conversation||!body.trim())return;
  const response=await fetch('/api/support/messages',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({conversationId:conversation.id,message:body})});
  if(!response.ok)return;
  const{data}=await response.json();setMessages(current=>mergeSupportMessages(current,[data]));setBody('');
 }
 return <>{open?<section className="support-widget" aria-label="Live support"><header><div><b>Dukungan LokaSponsor</b><small>Tim support akan membalas di sini</small></div><button type="button" aria-label="Tutup chat" onClick={()=>setOpen(false)}><X size={17}/></button></header><div className="support-widget-messages">{messages.map(message=><div key={message.id} className={`widget-message ${message.sender_type==='customer'?'mine':''}`}><p>{message.body}</p></div>)}</div><form onSubmit={send}><input value={body} onChange={e=>setBody(e.target.value)} placeholder="Tulis pesan..." aria-label="Pesan"/><button type="submit" aria-label="Kirim pesan"><Send size={16}/></button></form></section>:<button type="button" className="support-fab" aria-label="Buka live support" onClick={()=>setOpen(true)}><Headset size={20}/></button>}</>;
}
