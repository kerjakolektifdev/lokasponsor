import { LandingPage } from '@/components/marketing/LandingPage';
import { MaintenancePage } from '@/components/marketing/MaintenancePage';
import { isMaintenanceMode } from '@/lib/maintenance-mode';

export default function Home() {
  if (isMaintenanceMode()) return <MaintenancePage />;
  return <LandingPage />;
}
