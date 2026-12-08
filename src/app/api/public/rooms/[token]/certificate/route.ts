import {NextResponse} from 'next/server';
import {createElement as h} from 'react';
import {Document,Page,Text,Image,renderToBuffer} from '@react-pdf/renderer';
import QRCode from 'qrcode';
import {findPublicDealRoom} from '@/lib/deal-room';
import {certificatePdfStyles as styles} from '@/config/certificate-pdf-styles';
export const runtime='nodejs';
export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
 const{token}=await params;const found=await findPublicDealRoom(token);if(!found||!found.room.approved_at||!found.room.approved_document_hash)return NextResponse.json({error:{code:'CERTIFICATE_UNAVAILABLE'}},{status:404});
 const room=found.room;const verifyUrl=`${process.env.NEXT_PUBLIC_APP_URL??'http://localhost:3000'}/verify/${room.approved_document_hash}`;const qr=await QRCode.toDataURL(verifyUrl,{margin:1,width:280});
 const element=h(Document,{title:'Sertifikat Persetujuan LokaSponsor'},h(Page,{size:'A4',style:styles.page},
  h(Text,{style:styles.brand},'LokaSponsor · Sertifikat Persetujuan'),h(Text,{style:styles.title},'Persetujuan Proposal'),h(Text,{style:styles.body},'Dokumen berikut mencatat persetujuan elektronik sederhana terhadap proposal:'),h(Text,{style:styles.name},room.proposals?.[0]?.title??'Proposal Sponsorship'),h(Text,{style:styles.body},`Disetujui oleh: ${room.approved_by_name??'-'}`),h(Text,{style:styles.body},`Waktu persetujuan: ${new Date(room.approved_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})}`),h(Text,{style:styles.body},'Versi dokumen yang disetujui tercatat menggunakan hash SHA-256 berikut:'),h(Text,{style:styles.hash},room.approved_document_hash),h(Image,{src:qr,style:styles.qr}),h(Text,{style:styles.body},'Pindai QR untuk memverifikasi catatan persetujuan.'),h(Text,{style:styles.footer},'Persetujuan elektronik sederhana, bukan tanda tangan elektronik tersertifikasi.')));
 const buffer=await renderToBuffer(element);return new NextResponse(new Uint8Array(buffer),{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="lokasponsor-approval-certificate.pdf"','Cache-Control':'private, no-store'}})
}
