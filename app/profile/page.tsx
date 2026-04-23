import { requirePaidSubscription } from '@/lib/paid-subscription';

import ProfileView from './ProfileView';

export default async function ProfilePage() {
  await requirePaidSubscription({ loginNext: '/profile' });
  return <ProfileView />;
}
