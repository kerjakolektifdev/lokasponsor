import {AdminShell} from '@/components/admin/AdminShell';
import {PageHeader} from '@/components/layout/PageHeader';
import {getAdminContext} from '@/features/admin/services/admin-context';
import {createAdminClient} from '@/lib/supabase/admin';
import {notFound} from 'next/navigation';

export default async function TicketManagementPage(){
 const ctx=await getAdminContext('users.read');
 if(!ctx)notFound();
 const admin=createAdminClient();
 const{data,error}=await admin.from('support_tickets').select('id,title,customer_id,status,priority,created_at').order('updated_at',{ascending:false}).limit(100);
 return <AdminShell active="Ticket Management"><div className="content">
  <PageHeader eyebrow="SUPPORT OPERATIONS" title="Ticket Management" description="Kelola permintaan pelanggan dengan status dan prioritas nyata."/>
  <div className="card table-wrap">
   {error?.code==='PGRST205'?<p className="form-note">Migration <b>0024_support_center.sql</b> belum diterapkan ke Supabase.</p>:error?<p className="sub">Data ticket tidak tersedia.</p>:<table className="table"><thead><tr><th>Ticket</th><th>Pelanggan</th><th>Prioritas</th><th>Status</th><th>Dibuat</th></tr></thead><tbody>{(data??[]).map(ticket=><tr key={ticket.id}><td><b>{ticket.title}</b></td><td>{ticket.customer_id.slice(0,8)}…</td><td><span className={`pill ${ticket.priority==='urgent'?'red':ticket.priority==='high'?'amber':''}`}>{ticket.priority}</span></td><td><span className="pill green">{ticket.status}</span></td><td>{new Date(ticket.created_at).toLocaleDateString('id-ID')}</td></tr>)}</tbody></table>}
   {!error&&(data??[]).length===0&&<div className="support-empty">Belum ada ticket support.</div>}
  </div>
 </div></AdminShell>;
}
