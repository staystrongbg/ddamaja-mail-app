'use client';

import { useFolders } from '@/hooks/mail/use-folders';
import { cn } from '@/lib/utils';
import { AlertTriangle, Archive, FileEdit, Inbox, Send, Star, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';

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
  const { data: folders, isLoading } = useFolders();
  const pathname = usePathname();

  return (
    <aside className="flex w-60 flex-col gap-1 border-r p-4">
      <Button variant="default" size="default" asChild className="mb-4">
        <Link href="/mail/compose" className="">
          Compose
        </Link>
      </Button>
      <nav className="flex flex-col gap-1">
        {isLoading ? (
          <div className="m-2 flex flex-col gap-8">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))}
          </div>
        ) : (
          folders?.map(folder => {
            const Icon = iconMap[folder.icon ?? 'Inbox'] || Inbox;
            const folderSlug = folder.type.toLowerCase(); // construc folder type
            const href = `/mail/${folderSlug}`;
            const isActive = pathname === href;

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
          })
        )}
      </nav>
    </aside>
  );
}
