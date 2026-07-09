'use client';

import { useEmail } from '@/hooks/mail/use-email';
import { formatEmailDate } from '@/lib/date-utils';
import { cn } from '@/lib/utils';
import { Loader2, Paperclip, Reply, ReplyAll, Star, Trash2 } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';

interface EmailViewProps {
  id: string;
}

export function EmailView({ id }: EmailViewProps) {
  const { data: email, isLoading } = useEmail(id);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (!email) {
    return (
      <div className="flex flex-1 items-center justify-center text-gray-500">
        Email not found
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-2 border-b px-6 py-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/mail/compose?replyTo=${email.id}`}>
            <Reply className="mr-1 h-4 w-4" />
            Reply
          </Link>
        </Button>
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/mail/compose?replyAll=${email.id}`}>
            <ReplyAll className="mr-1 h-4 w-4" />
            Reply All
          </Link>
        </Button>
        <div className="flex-1" />
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Star
            className={cn(
              'h-4 w-4',
              email.isStarred
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-gray-400',
            )}
          />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Trash2 className="h-4 w-4 text-gray-400" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
          {email.subject || '(no subject)'}
        </h1>

        <div className="mt-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300">
            {(email.fromName || email.fromAddress).charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="font-medium text-gray-900 dark:text-gray-100">
                  {email.fromName || email.fromAddress}
                </span>
                {email.fromName && (
                  <span className="ml-2 text-sm text-gray-500">
                    {email.fromAddress}
                  </span>
                )}
              </div>
              <span className="shrink-0 text-sm text-gray-400">
                {email.sentAt
                  ? new Date(email.sentAt).toLocaleString()
                  : formatEmailDate(new Date(email.receivedAt))}
              </span>
            </div>
            <div className="mt-1 space-y-0.5 text-sm text-gray-500">
              {email.recipients
                .filter((r) => r.type === 'TO')
                .map((r, i) => (
                  <div key={i}>
                    <span className="text-gray-400">To:</span> {r.name || r.address}
                  </div>
                ))}
              {email.recipients.filter((r) => r.type === 'CC').length > 0 && (
                <div>
                  <span className="text-gray-400">Cc:</span>{' '}
                  {email.recipients
                    .filter((r) => r.type === 'CC')
                    .map((r) => r.name || r.address)
                    .join(', ')}
                </div>
              )}
            </div>
          </div>
        </div>

        {email.attachments.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 rounded-lg border bg-gray-50 p-3 dark:bg-gray-800">
            {email.attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-sm dark:bg-gray-900"
              >
                <Paperclip className="h-4 w-4 text-gray-400" />
                <span className="text-gray-700 dark:text-gray-300">{att.filename}</span>
                <span className="text-xs text-gray-400">
                  ({Math.round(att.size / 1024)} KB)
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 border-t pt-6">
          {email.bodyHtml ? (
            <div
              className="prose prose-sm max-w-none dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: email.bodyHtml }}
            />
          ) : (
            <pre className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
              {email.bodyText}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
