import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { isMaintenanceMode } from '@/lib/maintenance-mode';

export default function RegisterLayout({ children }: { children: ReactNode }) {
  if (isMaintenanceMode()) redirect('/maintenance');
  return children;
}
