import { requirePaidSubscription } from '@/lib/paid-subscription';

import ChatsView from './ChatsView';

export default async function ChatsPage() {
  await requirePaidSubscription({ loginNext: '/chats' });
  return <ChatsView />;
}
