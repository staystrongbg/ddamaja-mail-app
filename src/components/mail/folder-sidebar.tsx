'use client';

import { useFolders } from '@/hooks/mail/use-folders';
import { cn } from '@/lib/utils';
import { AlertTriangle, Archive, FileEdit, Inbox, Send, Star, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const iconMap: Record<string, React.ElementType> = {
  Inbox,
  Star,
  Send,
  FileEdit,
  AlertTriangle,
  Trash2,
  Archive,
};

const labelMap: Record<string, string> = {
  inbox: 'Inbox',
  sent: 'Sent',
  drafts: 'Drafts',
  starred: 'Starred',
  trash: 'Trash',
  spam: 'Spam',
  archive: 'Archive',
};

export function FolderSidebar() {
  const { data: folders } = useFolders();
  const pathname = usePathname();

  return (
    <aside className="flex w-60 flex-col gap-1 border-r p-4">
      <Link
        href="/mail/compose"
        className="mb-4 flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Compose
      </Link>
      <nav className="flex flex-col gap-1">
        {folders?.map(folder => {
          const Icon = iconMap[folder.icon ?? 'Inbox'] || Inbox;
          const folderSlug = folder.type.toLowerCase(); // create slug from folder type
          const href = folderSlug === 'inbox' ? '/mail/inbox' : `/mail/${folderSlug}`;
          const isActive = pathname === href || (folderSlug === 'inbox' && pathname === '/mail');

          return (
            <Link
              key={folder.id}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-blue-50 font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{labelMap[folderSlug] || folder.name}</span>
              {folder.unreadCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-medium text-white">
                  {folder.unreadCount > 99 ? '99+' : folder.unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
