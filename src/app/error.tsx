'use client';

import { useEffect } from 'react';
import { StatusPage } from '@/components/feedback/StatusPage';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      code="500"
      title="Ada gangguan sementara"
      description="Halaman ini tidak dapat dimuat saat ini. Coba muat ulang, atau kembali ke beranda."
      action={{ label: 'Coba lagi', onClick: reset }}
      secondaryAction={{ label: 'Ke beranda', href: '/' }}
    />
  );
}
