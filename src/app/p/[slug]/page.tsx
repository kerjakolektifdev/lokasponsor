import type {Metadata} from 'next';
import {notFound,redirect} from 'next/navigation';import Link from 'next/link';import {createAdminClient} from '@/lib/supabase/admin';import {isFeatureEnabled} from '@/features/admin/services/feature-flags';import {isMaintenanceMode} from '@/lib/maintenance-mode';

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
const{slug}=await params;
const admin=createAdminClient();
const{data}=await admin.from('media_kits').select('title,content,organizations(name)').eq('slug',slug).eq('visibility','public').is('deleted_at',null).not('published_at','is',null).maybeSingle();
if(!data)return{title:'Media Kit tidak ditemukan',robots:{index:false,follow:false}};
const content=data.content as{tagline?:string;description?:string};
const title=data.organizations?.[0]?.name??data.title;
return{
title,
description:content.description??content.tagline??`Media kit ${title} di LokaSponsor`,
alternates:{canonical:`/p/${slug}`},
openGraph:{title,description:content.description??content.tagline??`Media kit ${title} di LokaSponsor`,url:`/p/${slug}`,type:'website'}
};
}
export default async function PublicMediaKit({params}:{params:Promise<{slug:string}>}){if(isMaintenanceMode())redirect('/maintenance');const{slug}=await params;const admin=createAdminClient();const{data,error}=await admin.from('media_kits').select('title,slug,theme_code,content,organization_id,created_by,organizations(name,logo_url,website)').eq('slug',slug).eq('visibility','public').is('deleted_at',null).not('published_at','is',null).maybeSingle();if(error||!data||!await isFeatureEnabled('media_kits',data.organization_id,data.created_by))notFound();const c=data.content as {tagline?:string;description?:string;audienceSize?:number;engagementRate?:number;regions?:string[];contactEmail?:string};return <main className="public-kit"><header className="public-kit-header"><Link href="/" className="brand"><span className="brandmark">L</span>LokaSponsor</Link><span className="pill">Media Kit</span></header><section className="public-kit-hero"><span className="eyebrow">PROFIL KEMITRAAN</span><h1>{data.organizations?.[0]?.name??data.title}</h1><p>{c.tagline??''}</p><p>{c.description??''}</p></section><section className="public-kit-stats"><div className="card"><span className="statlabel">Jangkauan audiens</span><strong>{Number(c.audienceSize??0).toLocaleString('id-ID')}</strong></div><div className="card"><span className="statlabel">Engagement rate</span><strong>{Number(c.engagementRate??0).toLocaleString('id-ID')}%</strong></div><div className="card"><span className="statlabel">Wilayah</span><strong>{(c.regions??[]).length}</strong></div></section><section className="card public-kit-contact"><h2>Tertarik berkolaborasi?</h2><p className="sub">Hubungi pengelola untuk membahas peluang sponsorship.</p>{c.contactEmail?<a className="btn" href={`mailto:${c.contactEmail}`}>Hubungi melalui email</a>:<p className="sub">Kontak belum dipublikasikan.</p>}</section><footer>Dibuat dengan LokaSponsor</footer></main>}
