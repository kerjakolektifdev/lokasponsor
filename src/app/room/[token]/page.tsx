import { notFound, redirect } from 'next/navigation';
import { RoomClient } from '@/components/deal-rooms/RoomClient';
import { isMaintenanceMode } from '@/lib/maintenance-mode';
import { findPublicDealRoom } from '@/lib/deal-room';

export default async function DealRoom({ params }: { params: Promise<{ token: string }> }) {
  if (isMaintenanceMode()) redirect('/maintenance');
  const { token } = await params;
  if (!await findPublicDealRoom(token)) notFound();
  return <RoomClient token={token} />;
}
