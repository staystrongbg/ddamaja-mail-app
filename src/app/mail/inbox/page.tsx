import InboxWrapper from '@/components/mail/inbox-wrapper';
import { Loader2 } from 'lucide-react';
import { Suspense } from 'react';

export default function InboxPage() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-6 py-3">
        <h1 className="text-lg font-semibold">Inbox</h1>
      </div>
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        }
      >
        <InboxWrapper />
      </Suspense>
    </div>
  );
}
