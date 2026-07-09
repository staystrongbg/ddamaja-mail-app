'use client';

import { useFolders } from '@/hooks/mail/use-folders';

export default function Inbox() {
  const { data: folders } = useFolders();

  const inbox = folders?.find(f => f.type === 'INBOX');

  return (
    <div className="flex flex-1 items-center justify-center text-gray-500">
      {inbox && <p>No emails yet</p>}
    </div>
  );
}
