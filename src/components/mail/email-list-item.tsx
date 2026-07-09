'use client';

import { formatEmailDate } from '@/lib/date-utils';
import { cn } from '@/lib/utils';
import { Paperclip, Star } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface EmailListItemProps {
  id: string;
  subject: string;
  fromName: string | null;
  fromAddress: string;
  bodyPreview: string;
  isRead: boolean;
  isStarred: boolean;
  receivedAt: Date;
  hasAttachments: boolean;
  selected?: boolean;
  onSelect?: (id: string) => void;
  onStar?: (id: string, starred: boolean) => void;
}

export function EmailListItem({
  id,
  subject,
  fromName,
  fromAddress,
  bodyPreview,
  isRead,
  isStarred,
  receivedAt,
  hasAttachments,
  selected,
  onSelect,
  onStar,
}: EmailListItemProps) {
  const params = useParams();
  const isActive = params?.id === id;

  return (
    <div
      className={cn(
        'group flex items-center border-b px-4 py-2.5 transition-colors',
        isActive
          ? 'border-l-2 border-l-blue-500 bg-blue-50 dark:bg-blue-950'
          : 'hover:bg-gray-50 dark:hover:bg-gray-800',
      )}
    >
      <div className="flex w-10 items-center justify-center">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelect?.(id)}
          className="h-4 w-4 rounded border-gray-300"
        />
      </div>
      <button
        onClick={() => onStar?.(id, !isStarred)}
        className="flex w-8 items-center justify-center"
      >
        <Star
          className={cn(
            'h-4 w-4',
            isStarred
              ? 'fill-yellow-400 text-yellow-400'
              : 'text-gray-300 opacity-0 transition-opacity group-hover:opacity-100 dark:text-gray-600',
          )}
        />
      </button>
      <Link
        href={`/mail/${id}`}
        className={cn('flex min-w-0 flex-1 items-center gap-3')}
      >
        <span
          className={cn(
            'w-44 truncate text-sm',
            isRead ? 'text-gray-700 dark:text-gray-300' : 'font-semibold text-gray-900 dark:text-gray-100',
          )}
        >
          {fromName || fromAddress}
        </span>
        <span className="flex min-w-0 flex-1 items-baseline gap-2">
          <span
            className={cn(
              'truncate text-sm',
              isRead ? 'text-gray-600 dark:text-gray-400' : 'font-medium text-gray-800 dark:text-gray-200',
            )}
          >
            {subject || '(no subject)'}
          </span>
          {bodyPreview && (
            <span className="hidden truncate text-xs text-gray-400 sm:inline">
              — {bodyPreview}
            </span>
          )}
        </span>
      </Link>
      <div className="flex w-24 items-center justify-end gap-2 text-xs text-gray-400">
        {hasAttachments && <Paperclip className="h-3.5 w-3.5" />}
        <span className="shrink-0 tabular-nums">{formatEmailDate(new Date(receivedAt))}</span>
      </div>
    </div>
  );
}
