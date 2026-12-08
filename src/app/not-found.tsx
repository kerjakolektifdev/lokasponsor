import { StatusPage } from '@/components/feedback/StatusPage';

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title="Halaman tidak ditemukan"
      description="Tautan ini mungkin sudah berubah atau alamatnya salah. Coba kembali ke beranda."
      action={{ label: 'Kembali ke beranda', href: '/' }}
      secondaryAction={{ label: 'Masuk ke workspace', href: '/login' }}
    />
  );
}
