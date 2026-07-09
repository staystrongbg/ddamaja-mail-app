import { EmailView } from '@/components/mail/email-view';
import { Loader2 } from 'lucide-react';
import { Suspense } from 'react';

export default async function EmailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex h-full flex-col">
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        }
      >
        <EmailView id={id} />
      </Suspense>
    </div>
  );
}
