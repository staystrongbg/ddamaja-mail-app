import { EmailList } from '@/components/mail/email-list';

export default function DraftsPage() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-6 py-3">
        <h1 className="text-lg font-semibold">Drafts</h1>
      </div>
      <EmailList folderSlug="drafts" emptyMessage="No drafts yet" />
    </div>
  );
}
