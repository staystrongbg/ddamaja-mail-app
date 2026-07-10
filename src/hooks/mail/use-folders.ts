'use client';

import { getUserFolders } from '@/lib/mail';
import { useQuery } from '@tanstack/react-query';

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
