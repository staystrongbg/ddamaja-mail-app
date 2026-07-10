'use client';

import { RecipientInput } from '@/components/mail/recipient-input';
import { Button } from '@/components/ui/button';
import { composeEmailSchema } from '@/validations/mail';
import Placeholder from '@tiptap/extension-placeholder';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Italic, List, Save, Send, Strikethrough, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

interface ComposeFormProps {
  onSend: (data: {
    to: string[];
    cc: string[];
    bcc: string[];
    subject: string;
    bodyHtml: string;
    bodyText: string;
  }) => Promise<void>;
  onSaveDraft?: (data: {
    to: string[];
    cc: string[];
    bcc: string[];
    subject: string;
    bodyHtml: string;
    bodyText: string;
  }) => Promise<void>;
  initialData?: {
    to?: string[];
    cc?: string[];
    bcc?: string[];
    subject?: string;
    bodyHtml?: string;
  };
}

export function ComposeForm({ onSend, onSaveDraft, initialData }: ComposeFormProps) {
  const router = useRouter();
  const [to, setTo] = useState<string[]>(initialData?.to ?? []);
  const [cc, setCc] = useState<string[]>(initialData?.cc ?? []);
  const [bcc, setBcc] = useState<string[]>(initialData?.bcc ?? []);
  const [showCc, setShowCc] = useState((initialData?.cc?.length ?? 0) > 0);
  const [showBcc, setShowBcc] = useState((initialData?.bcc?.length ?? 0) > 0);
  const [subject, setSubject] = useState(initialData?.subject ?? '');
  const [isSending, setIsSending] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: 'Write your message...' }),
    ],
    content: initialData?.bodyHtml ?? '',
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none min-h-[300px] px-4 py-3',
      },
    },
  });

  const handleSend = async () => {
    const bodyHtml = editor?.getHTML() ?? '';
    const bodyText = editor?.getText() ?? '';

    const result = composeEmailSchema.safeParse({ to, cc, bcc, subject, bodyHtml, bodyText });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }

    setIsSending(true);
    try {
      await onSend(result.data);
      toast.success('Email sent');
      router.push('/mail/sent');
    } catch {
      toast.error('Failed to send email');
    } finally {
      setIsSending(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!onSaveDraft) return;
    const bodyHtml = editor?.getHTML() ?? '';
    const bodyText = editor?.getText() ?? '';
    await onSaveDraft({ to, cc, bcc, subject, bodyHtml, bodyText });
    toast.success('Draft saved');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <h1 className="text-lg font-semibold">New Message</h1>
        <div className="flex items-center gap-2">
          {onSaveDraft && (
            <Button variant="ghost" size="sm" onClick={handleSaveDraft}>
              <Save className="mr-1 h-4 w-4" />
              Save
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.back()}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-3 border-b px-4 py-3">
        <RecipientInput label="To:" values={to} onChange={setTo} placeholder="Add recipients" />

        {showCc && (
          <RecipientInput label="Cc:" values={cc} onChange={setCc} placeholder="Add cc recipients" />
        )}
        {showBcc && (
          <RecipientInput label="Bcc:" values={bcc} onChange={setBcc} placeholder="Add bcc recipients" />
        )}

        <div className="flex items-center gap-3 text-xs text-gray-500">
          {!showCc && (
            <button type="button" onClick={() => setShowCc(true)} className="hover:text-blue-600">
              Cc
            </button>
          )}
          {!showBcc && (
            <button type="button" onClick={() => setShowBcc(true)} className="hover:text-blue-600">
              Bcc
            </button>
          )}
        </div>

        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          className="w-full border-0 bg-transparent text-sm outline-none placeholder:text-gray-400"
        />
      </div>

      {editor && (
        <div className="flex items-center gap-1 border-b px-4 py-1.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`rounded p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 ${
              editor.isActive('bold') ? 'bg-gray-100 dark:bg-gray-800' : ''
            }`}
          >
            <Bold className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`rounded p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 ${
              editor.isActive('italic') ? 'bg-gray-100 dark:bg-gray-800' : ''
            }`}
          >
            <Italic className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`rounded p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 ${
              editor.isActive('strike') ? 'bg-gray-100 dark:bg-gray-800' : ''
            }`}
          >
            <Strikethrough className="h-4 w-4" />
          </button>
          <div className="mx-1 h-5 w-px bg-gray-300" />
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`rounded p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 ${
              editor.isActive('bulletList') ? 'bg-gray-100 dark:bg-gray-800' : ''
            }`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <EditorContent editor={editor} />
      </div>

      <div className="flex items-center justify-between border-t px-4 py-3">
        <Button onClick={handleSend} disabled={isSending || to.length === 0}>
          <Send className="mr-2 h-4 w-4" />
          {isSending ? 'Sending...' : 'Send'}
        </Button>
      </div>
    </div>
  );
}
