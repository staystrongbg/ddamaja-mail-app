'use client';

import { useFolders } from '@/hooks/mail/use-folders';
import { authClient } from '@/lib/auth-client';
import { Loader2Icon } from 'lucide-react';
import { unauthorized } from 'next/navigation';

export default function Inbox() {
  const session = authClient.useSession();
  const { data: folders, isLoading } = useFolders();

  if (session.isPending) {
    return (
      <div className="flex items-center justify-center">
        <Loader2Icon className="animate-spin" />
      </div>
    );
  }

  if (!session.data) {
    return unauthorized();
  }

  const inbox = folders?.find(f => f.type === 'INBOX');

  return (
    <div className="flex flex-1 items-center justify-center text-gray-500">
      {inbox && <p>No emails yet</p>}
      {isLoading && <p>Loading...</p>}
    </div>
  );
}
