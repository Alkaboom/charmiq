import { requirePaidSubscription } from '@/lib/paid-subscription';

import ChatView from './ChatView';

export default async function ChatPage({ params }: { params: { id: string } }) {
  const { id } = params;
  await requirePaidSubscription({ loginNext: `/chat/${id}` });
  return <ChatView />;
}
