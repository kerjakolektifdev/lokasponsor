import {AdminShell} from '@/components/admin/AdminShell';
import {AdminSupportWorkspace} from '@/components/admin/AdminSupportWorkspace';
import {getAdminContext} from '@/features/admin/services/admin-context';
import {notFound} from 'next/navigation';

export default async function AdminSupportPage(){
 const ctx=await getAdminContext('users.read');
 if(!ctx)notFound();
 return <AdminShell active="Support Inbox"><div className="content" style={{paddingBottom:24}}>
  <div className="support-page-head"><div><p className="eyebrow">CUSTOMER SUPPORT</p><h1>Live support inbox</h1></div><div className="support-status"><i/>Support tim online</div></div>
  <AdminSupportWorkspace/>
 </div></AdminShell>;
}
