import { LandingPage } from '@/components/marketing/LandingPage';
import { MaintenancePage } from '@/components/marketing/MaintenancePage';

export default function Home() {
  if (process.env.MAINTENANCE_MODE === 'true') return <MaintenancePage />;
  return <LandingPage />;
}
