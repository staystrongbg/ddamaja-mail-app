import { requireUserSession } from '@/lib/require-user-session';
import { unauthorized } from 'next/navigation';

import { Inbox } from './inbox';

export async function InboxWrapper() {
  const session = await requireUserSession();

  if (!session) {
    return unauthorized();
  }

  return <Inbox />;
}
