import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background px-4 py-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/settings" className="text-sm text-subtext hover:text-white">
          ← Settings
        </Link>
        <h1 className="mt-8 text-3xl font-bold text-white">Privacy policy</h1>
        <div className="mt-8 space-y-4 text-sm leading-relaxed text-subtext">
          <p>
            CharmIQ processes the content you submit — including conversation screenshots and pasted messages — solely
            to provide coaching suggestions. We use Supabase for authentication, database, and file storage, and
            Anthropic for AI generation.
          </p>
          <p>
            Do not upload content you do not have permission to share. You can delete your account from Settings, which
            removes your user profile from our auth provider subject to Supabase retention policies.
          </p>
          <p>For questions, contact support through your app provider.</p>
        </div>
      </div>
    </div>
  );
}
