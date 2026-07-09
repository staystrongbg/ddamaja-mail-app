'use client';

import { useQuery } from '@tanstack/react-query';

import { getEmail } from '@/lib/mail';

export function useEmail(id: string) {
  return useQuery({
    queryKey: ['email', id],
    queryFn: () => getEmail(id),
    staleTime: 30_000,
  });
}
