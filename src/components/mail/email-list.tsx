'use client';

import { useEmailActions } from '@/hooks/mail/use-email-actions';
import { useEmails } from '@/hooks/mail/use-emails';
import { Loader2 } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';

import { EmailListItem } from './email-list-item';
import { EmailToolbar } from './email-toolbar';

interface EmailListProps {
  folderSlug: string;
  emptyMessage?: string;
}

export function EmailList({ folderSlug, emptyMessage = 'No emails yet' }: EmailListProps) {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useEmails(folderSlug);
  const { toggleStar, toggleRead, trash, archive } = useEmailActions();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const allEmails = data?.pages.flatMap(p => p.items) ?? [];
  const observerRef = useRef<IntersectionObserver | null>(null);
  const lastEmailRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (isFetchingNextPage) return;
      if (observerRef.current) observerRef.current.disconnect();
      observerRef.current = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && hasNextPage) {
          fetchNextPage();
        }
      });
      if (node) observerRef.current.observe(node);
    },
    [isFetchingNextPage, hasNextPage, fetchNextPage],
  );

  const handleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === allEmails.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allEmails.map(e => e.id)));
    }
  };

  const handleStar = (id: string, isStarred: boolean) => {
    toggleStar.mutate({ ids: [id], isStarred });
  };

  const handleTrash = () => {
    if (selectedIds.size > 0) {
      trash.mutate(Array.from(selectedIds));
      setSelectedIds(new Set());
    }
  };

  const handleArchive = () => {
    if (selectedIds.size > 0) {
      archive.mutate(Array.from(selectedIds));
      setSelectedIds(new Set());
    }
  };

  const handleMarkRead = () => {
    if (selectedIds.size > 0) {
      toggleRead.mutate({ ids: Array.from(selectedIds), isRead: true });
      setSelectedIds(new Set());
    }
  };

  const handleMarkUnread = () => {
    if (selectedIds.size > 0) {
      toggleRead.mutate({ ids: Array.from(selectedIds), isRead: false });
      setSelectedIds(new Set());
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <EmailToolbar
        selectedCount={selectedIds.size}
        totalCount={allEmails.length}
        onSelectAll={handleSelectAll}
        onMarkRead={handleMarkRead}
        onMarkUnread={handleMarkUnread}
        onTrash={handleTrash}
        onArchive={handleArchive}
        allSelected={selectedIds.size === allEmails.length && allEmails.length > 0}
      />
      <div className="flex-1 overflow-y-auto">
        {allEmails.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">
            {emptyMessage}
          </div>
        ) : (
          <div>
            {allEmails.map((email, index) => (
              <div key={email.id} ref={index === allEmails.length - 1 ? lastEmailRef : undefined}>
                <EmailListItem
                  {...email}
                  selected={selectedIds.has(email.id)}
                  onSelect={handleSelect}
                  onStar={handleStar}
                />
              </div>
            ))}
            {isFetchingNextPage && (
              <div className="flex justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
