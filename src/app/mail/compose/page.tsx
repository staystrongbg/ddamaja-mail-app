'use client';

import { ComposeForm } from '@/components/mail/compose-form';
import { useSaveDraft, useSendEmail } from '@/hooks/mail/use-send-email';

export default function ComposePage() {
  const sendMutation = useSendEmail();
  const saveDraftMutation = useSaveDraft();

  return (
    <div className="flex h-full flex-col">
      <ComposeForm
        onSend={async (data) => {
          await sendMutation.mutateAsync(data);
        }}
        onSaveDraft={async (data) => {
          await saveDraftMutation.mutateAsync(data);
        }}
      />
    </div>
  );
}
