import { redirect } from 'next/navigation';

import { isCurrentUserAdmin } from '@/lib/admin-guard';

import AdminView from './AdminView';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    redirect('/dashboard');
  }
  return <AdminView />;
}
