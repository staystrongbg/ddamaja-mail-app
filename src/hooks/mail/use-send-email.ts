'use client';

import { useMutation } from '@tanstack/react-query';

import { saveDraft, sendEmail } from '@/lib/mail';

export function useSendEmail() {
  return useMutation({
    mutationFn: (data: {
      to: string[];
      cc?: string[];
      bcc?: string[];
      subject: string;
      bodyHtml: string;
      bodyText: string;
    }) => sendEmail(data),
  });
}

export function useSaveDraft() {
  return useMutation({
    mutationFn: (data: {
      id?: string;
      to: string[];
      cc?: string[];
      bcc?: string[];
      subject: string;
      bodyHtml: string;
      bodyText: string;
    }) => saveDraft(data),
  });
}
