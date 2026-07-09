'use client';

import { useInfiniteQuery } from '@tanstack/react-query';

import { getEmails } from '@/lib/mail';

export function useEmails(folderSlug: string) {
  return useInfiniteQuery({
    queryKey: ['emails', folderSlug],
    queryFn: async ({ pageParam }) => {
      const result = await getEmails(folderSlug, pageParam);
      return result;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 15_000,
  });
}
