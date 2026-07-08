import { FolderSidebar } from '@/components/mail/folder-sidebar';

export default function MailLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[calc(100vh-8rem)] overflow-hidden rounded-lg border">
      <FolderSidebar />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
