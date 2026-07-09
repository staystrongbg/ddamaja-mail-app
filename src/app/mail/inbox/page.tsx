import { EmailList } from '@/components/mail/email-list';

export default function InboxPage() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-6 py-3">
        <h1 className="text-lg font-semibold">Inbox</h1>
      </div>
      <EmailList folderSlug="inbox" emptyMessage="No emails yet" />
    </div>
  );
}
