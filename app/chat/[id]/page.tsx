import ChatView from './ChatView';

export default async function ChatPage({ params }: { params: { id: string } }) {
  const { id } = params;
  return <ChatView />;
}
