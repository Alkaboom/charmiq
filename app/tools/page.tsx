import { requirePaidSubscription } from '@/lib/paid-subscription';

import ToolsView from './ToolsView';

export default async function ToolsPage() {
  await requirePaidSubscription({ loginNext: '/tools' });
  return <ToolsView />;
}
