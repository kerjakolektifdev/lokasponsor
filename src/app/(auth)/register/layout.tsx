import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';

export default function RegisterLayout({ children }: { children: ReactNode }) {
  if (process.env.MAINTENANCE_MODE === 'true') redirect('/maintenance');
  return children;
}
