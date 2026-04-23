import { requirePaidSubscription } from '@/lib/paid-subscription';

import DashboardView from './DashboardView';

export default async function DashboardPage() {
  await requirePaidSubscription({ loginNext: '/dashboard' });
  return <DashboardView />;
}
