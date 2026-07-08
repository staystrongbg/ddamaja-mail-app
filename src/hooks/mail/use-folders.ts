'use client';

import { useQuery } from '@tanstack/react-query';

import { getUserFolders } from '@/lib/mail';

export function useFolders() {
  return useQuery({
    queryKey: ['mail-folders'],
    queryFn: async () => {
      const folders = await getUserFolders();
      if (!folders) throw new Error('Not authenticated');
      return folders;
    },
    staleTime: 30_000,
  });
}
