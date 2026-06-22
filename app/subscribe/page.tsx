import { redirect } from 'next/navigation';

/** Legacy route — all pricing lives on /upgrade (Instagram Light theme). */
export default function SubscribePage() {
  redirect('/upgrade');
}
