'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { trashEmails, updateEmailStatus } from '@/lib/mail';

export function useEmailActions() {
  const queryClient = useQueryClient();

  const toggleStar = useMutation({
    mutationFn: ({ ids, isStarred }: { ids: string[]; isStarred: boolean }) =>
      updateEmailStatus(ids, { isStarred }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails'] });
    },
  });

  const toggleRead = useMutation({
    mutationFn: ({ ids, isRead }: { ids: string[]; isRead: boolean }) =>
      updateEmailStatus(ids, { isRead }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails'] });
    },
  });

  const trash = useMutation({
    mutationFn: (ids: string[]) => trashEmails(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails'] });
    },
  });

  return { toggleStar, toggleRead, trash };
}
