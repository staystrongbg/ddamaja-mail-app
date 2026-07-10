import { z } from 'zod';

export const composeEmailSchema = z.object({
  to: z.array(z.string().email()).min(1, 'At least one recipient is required'),
  cc: z.array(z.string().email()).optional().default([]),
  bcc: z.array(z.string().email()).optional().default([]),
  subject: z.string().default(''),
  bodyHtml: z.string().default(''),
  bodyText: z.string().default(''),
});

export type ComposeEmailData = z.infer<typeof composeEmailSchema>;
