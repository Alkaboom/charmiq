import { requirePaidSubscription } from '@/lib/paid-subscription';

import CreateView from './CreateView';

export default async function CreateCharacterPage() {
  await requirePaidSubscription({ loginNext: '/create' });
  return <CreateView />;
}
