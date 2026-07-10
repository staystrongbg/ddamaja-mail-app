'use client';

import { Archive, CheckCheck, Mail, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface EmailToolbarProps {
  selectedCount: number;
  totalCount: number;
  onSelectAll: () => void;
  onMarkRead: () => void;
  onMarkUnread: () => void;
  onTrash: () => void;
  onArchive: () => void;
  allSelected: boolean;
}

export function EmailToolbar({
  selectedCount,
  totalCount,
  onSelectAll,
  onMarkRead,
  onMarkUnread,
  onTrash,
  onArchive,
  allSelected,
}: EmailToolbarProps) {
  return (
    <div className="flex items-center gap-2 border-b px-4 py-2">
      <input
        type="checkbox"
        checked={allSelected}
        onChange={onSelectAll}
        className="h-4 w-4 rounded border-gray-300"
      />
      {selectedCount > 0 && (
        <span className="text-xs text-gray-500">{selectedCount} selected</span>
      )}
      <div className="ml-2 flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onMarkRead}
          disabled={selectedCount === 0}
          title="Mark as read"
        >
          <CheckCheck className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onMarkUnread}
          disabled={selectedCount === 0}
          title="Mark as unread"
        >
          <Mail className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onArchive}
          disabled={selectedCount === 0}
          title="Archive"
        >
          <Archive className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onTrash}
          disabled={selectedCount === 0}
          title="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
