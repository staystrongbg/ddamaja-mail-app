import { requireUserSession } from '@/lib/require-user-session';
import { unauthorized } from 'next/navigation';

import Inbox from './inbox';

export default async function InboxWrapper() {
  const session = await requireUserSession();

  if (!session) {
    return unauthorized();
  }

  return <Inbox />;
}
