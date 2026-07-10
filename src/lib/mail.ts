'use server';

import { FolderType, RecipientType } from '@/generated/prisma/enums';
import { prisma } from '@/lib/prisma';
import { requireUserSession } from '@/lib/require-user-session';
import { unauthorized } from 'next/navigation';
import nodemailer from 'nodemailer';

import { emailFrom, gmailServicePassword } from './constants';

const DEFAULT_FOLDERS: { name: string; type: FolderType; icon: string; order: number }[] = [
  { name: 'Inbox', type: 'INBOX' as FolderType, icon: 'Inbox', order: 0 },
  { name: 'Starred', type: 'STARRED' as FolderType, icon: 'Star', order: 1 },
  { name: 'Sent', type: 'SENT' as FolderType, icon: 'Send', order: 2 },
  { name: 'Drafts', type: 'DRAFTS' as FolderType, icon: 'FileEdit', order: 3 },
  { name: 'Spam', type: 'SPAM' as FolderType, icon: 'AlertTriangle', order: 4 },
  { name: 'Trash', type: 'TRASH' as FolderType, icon: 'Trash2', order: 5 },
  { name: 'Archive', type: 'ARCHIVE' as FolderType, icon: 'Archive', order: 6 },
];

// Seeds the 7 system folders (Inbox, Sent, Drafts, etc.) for the current user.
// Called automatically by getUserFolders() on first mail app visit.
// No-op if folders already exist.
export async function ensureUserFolders() {
  const session = await requireUserSession();
  if (!session) return unauthorized();

  const existingCount = await prisma.folder.count({
    where: { userId: session.user.id },
  });

  if (existingCount > 0) return;

  await prisma.folder.createMany({
    data: DEFAULT_FOLDERS.map(f => ({
      name: f.name,
      type: f.type,
      icon: f.icon,
      order: f.order,
      userId: session.user.id,
    })),
  });
}

// Returns all folders for the current user with unread counts.
// Used by the sidebar to render folder names, icons, and unread badges.
// Auto-seeds folders on first visit via ensureUserFolders().
export async function getUserFolders() {
  const session = await requireUserSession();
  if (!session) return null;

  await ensureUserFolders();

  const folders = await prisma.folder.findMany({
    where: { userId: session.user.id },
    orderBy: { order: 'asc' },
    include: {
      _count: {
        select: { emails: { where: { email: { isRead: false } } } },
      },
    },
  });
  return folders.map(f => ({
    id: f.id,
    name: f.name,
    type: f.type,
    icon: f.icon,
    order: f.order,
    unreadCount: f._count.emails,
  }));
}

// Returns a map of folder type → unread count (e.g. { INBOX: 3, SENT: 0 }).
// Lighter than getUserFolders when only badge numbers are needed (e.g. polling).
export async function getUnreadCounts() {
  const session = await requireUserSession();
  if (!session) return {};

  const folders = await prisma.folder.findMany({
    where: { userId: session.user.id },
    include: {
      _count: {
        select: { emails: { where: { email: { isRead: false } } } },
      },
    },
  });

  return Object.fromEntries(folders.map(f => [f.type, f._count.emails]));
}

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: emailFrom,
    pass: gmailServicePassword,
  },
});

// Fetches paginated emails in a folder using cursor-based pagination.
// - folderSlug: lowercased folder type ("inbox", "sent", etc.)
// - cursor: last email ID from the previous page (optional, null for first page)
// - limit: page size (default 50)
// Returns { items, nextCursor, folderName }.
// nextCursor is null when there are no more pages.
export async function getEmails(folderSlug: string, cursor?: string, limit = 50) {
  const session = await requireUserSession();
  if (!session) return { items: [], nextCursor: null };

  const folder = await prisma.folder.findFirst({
    where: { userId: session.user.id, type: folderSlug.toUpperCase() as any },
  });
  if (!folder) return { items: [], nextCursor: null };

  const emails = await prisma.email.findMany({
    take: limit + 1,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    where: {
      userId: session.user.id,
      folders: { some: { folderId: folder.id } },
    },
    orderBy: { receivedAt: 'desc' },
    include: {
      recipients: true,
      attachments: { take: 1 },
    },
  });

  const hasMore = emails.length > limit;
  const items = emails.slice(0, limit).map(e => ({
    id: e.id,
    subject: e.subject,
    fromName: e.fromName,
    fromAddress: e.fromAddress,
    bodyPreview: e.bodyText.slice(0, 120) || e.bodyHtml.replace(/<[^>]*>/g, '').slice(0, 120),
    isRead: e.isRead,
    isStarred: e.isStarred,
    isDraft: e.isDraft,
    receivedAt: e.receivedAt,
    sentAt: e.sentAt,
    hasAttachments: e.attachments.length > 0,
    recipientCount: e.recipients.length,
  }));

  return {
    items,
    nextCursor: hasMore ? items[items.length - 1]?.id : null,
    folderName: folder.name,
  };
}

// Fetches a single email by ID with all relations (recipients, attachments, folders, labels).
// Automatically marks the email as read when fetched.
// Only returns the email if it belongs to the current user.
export async function getEmail(id: string) {
  const session = await requireUserSession();
  if (!session) return null;

  const email = await prisma.email.findFirst({
    where: { id, userId: session.user.id },
    include: {
      recipients: true,
      attachments: true,
      folders: { include: { folder: true } },
      labels: { include: { label: true } },
    },
  });

  if (!email) return null;

  if (!email.isRead) {
    await prisma.email.update({ where: { id }, data: { isRead: true } });
  }

  return {
    id: email.id,
    subject: email.subject,
    bodyHtml: email.bodyHtml,
    bodyText: email.bodyText,
    fromName: email.fromName,
    fromAddress: email.fromAddress,
    isRead: true,
    isStarred: email.isStarred,
    isDraft: email.isDraft,
    sentAt: email.sentAt,
    receivedAt: email.receivedAt,
    createdAt: email.createdAt,
    recipients: email.recipients.map(r => ({
      address: r.address,
      name: r.name,
      type: r.type,
    })),
    attachments: email.attachments.map(a => ({
      id: a.id,
      filename: a.filename,
      contentType: a.contentType,
      size: a.size,
      isInline: a.isInline,
    })),
    folders: email.folders.map(ef => ({
      id: ef.folder.id,
      name: ef.folder.name,
      type: ef.folder.type,
    })),
  };
}

// Bulk-updates isRead/isStarred flags on multiple emails.
// Used by toolbar actions: mark read, mark unread, toggle star.
// Only updates emails belonging to the current user.
// When toggling starred, also manages the STARRED folder link.
export async function updateEmailStatus(
  ids: string[],
  data: { isRead?: boolean; isStarred?: boolean },
) {
  const session = await requireUserSession();
  if (!session) return;

  await prisma.email.updateMany({
    where: { id: { in: ids }, userId: session.user.id },
    data,
  });

  if (data.isStarred === true) {
    const starredFolder = await prisma.folder.findFirst({
      where: { userId: session.user.id, type: 'STARRED' },
    });
    if (starredFolder) {
      const existing = await prisma.emailFolder.findMany({
        where: { emailId: { in: ids }, folderId: starredFolder.id },
        select: { emailId: true },
      });
      const existingIds = new Set(existing.map(e => e.emailId));
      const toCreate = ids.filter(id => !existingIds.has(id));
      if (toCreate.length > 0) {
        await prisma.emailFolder.createMany({
          data: toCreate.map(emailId => ({ emailId, folderId: starredFolder.id })),
          skipDuplicates: true,
        });
      }
    }
  }

  if (data.isStarred === false) {
    const starredFolder = await prisma.folder.findFirst({
      where: { userId: session.user.id, type: 'STARRED' },
    });
    if (starredFolder) {
      await prisma.emailFolder.deleteMany({
        where: { emailId: { in: ids }, folderId: starredFolder.id },
      });
    }
  }
}

// Moves selected emails to the Archive folder by reassigning their folder relation.
export async function archiveEmails(ids: string[]) {
  const session = await requireUserSession();
  if (!session) return;

  const archiveFolder = await prisma.folder.findFirst({
    where: { userId: session.user.id, type: 'ARCHIVE' as any },
  });

  if (!archiveFolder) return;

  await prisma.emailFolder.updateMany({
    where: { emailId: { in: ids }, folder: { userId: session.user.id } },
    data: { folderId: archiveFolder.id },
  });
}

// Moves selected emails to the Trash folder by reassigning their folder relation.
// Finds the current user's TRASH folder, then bulk-updates the EmailFolder join records.
export async function trashEmails(ids: string[]) {
  const session = await requireUserSession();
  if (!session) return;

  const trashFolder = await prisma.folder.findFirst({
    where: { userId: session.user.id, type: 'TRASH' as any },
  });

  if (!trashFolder) return;

  await prisma.emailFolder.updateMany({
    where: { emailId: { in: ids }, folder: { userId: session.user.id } },
    data: { folderId: trashFolder.id },
  });
}

// Creates and sends an email: stores in sender's Sent folder, delivers
// to registered recipients' Inboxes, and sends via SMTP to external addresses.
// Also creates EmailRecipient records for To/Cc/Bcc.
export async function sendEmail(data: {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  bodyHtml: string;
  bodyText: string;
}) {
  const session = await requireUserSession();
  if (!session) throw new Error('Unauthorized');

  const sentFolder = await prisma.folder.findFirst({
    where: { userId: session.user.id, type: 'SENT' },
  });
  const inboxFolder = await prisma.folder.findFirst({
    where: { userId: session.user.id, type: 'INBOX' },
  });
  if (!sentFolder || !inboxFolder) throw new Error('System folders not found');

  const now = new Date();

  const email = await prisma.email.create({
    data: {
      subject: data.subject,
      bodyHtml: data.bodyHtml,
      bodyText: data.bodyText,
      fromAddress: session.user.email,
      fromName: session.user.name,
      userId: session.user.id,
      sentAt: now,
      isDraft: false,
      recipients: {
        create: [
          ...data.to.map(a => ({ address: a, name: null, type: 'TO' as RecipientType })),
          ...(data.cc ?? []).map(a => ({ address: a, name: null, type: 'CC' as RecipientType })),
          ...(data.bcc ?? []).map(a => ({ address: a, name: null, type: 'BCC' as RecipientType })),
        ],
      },
      folders: {
        create: { folderId: sentFolder.id },
      },
    },
  });

  const allRecipientAddresses = [...data.to, ...(data.cc ?? []), ...(data.bcc ?? [])];

  const registeredUsers = await prisma.user.findMany({
    where: { email: { in: allRecipientAddresses } },
  });

  for (const user of registeredUsers) {
    const userInbox = await prisma.folder.findFirst({
      where: { userId: user.id, type: 'INBOX' },
    });
    if (userInbox) {
      await prisma.email.create({
        data: {
          subject: data.subject,
          bodyHtml: data.bodyHtml,
          bodyText: data.bodyText,
          fromAddress: session.user.email,
          fromName: session.user.name,
          userId: user.id,
          sentAt: now,
          isRead: false,
          recipients: {
            create: [
              ...data.to.map(a => ({ address: a, name: null, type: 'TO' as RecipientType })),
              ...(data.cc ?? []).map(a => ({
                address: a,
                name: null,
                type: 'CC' as RecipientType,
              })),
              ...(data.bcc ?? []).map(a => ({
                address: a,
                name: null,
                type: 'BCC' as RecipientType,
              })),
            ],
          },
          folders: {
            create: { folderId: userInbox.id },
          },
        },
      });
    }
  }

  const externalRecipients = allRecipientAddresses.filter(
    a => !registeredUsers.some(u => u.email === a),
  );
  if (externalRecipients.length > 0) {
    try {
      await transporter.verify();
      await transporter.sendMail({
        from: emailFrom,
        to: externalRecipients.join(', '),
        subject: data.subject,
        text: data.bodyText || undefined,
        html: data.bodyHtml || undefined,
      });
    } catch (error) {
      console.error('Failed to send external email:', error);
    }
  }

  return { id: email.id };
}

// Saves or updates a draft email in the user's Drafts folder.
// If id is provided, updates the existing draft; otherwise creates a new one.
export async function saveDraft(data: {
  id?: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  bodyHtml: string;
  bodyText: string;
}) {
  const session = await requireUserSession();
  if (!session) throw new Error('Unauthorized');

  const draftsFolder = await prisma.folder.findFirst({
    where: { userId: session.user.id, type: 'DRAFTS' },
  });
  if (!draftsFolder) throw new Error('Drafts folder not found');

  if (data.id) {
    await prisma.email.update({
      where: { id: data.id, userId: session.user.id },
      data: {
        subject: data.subject,
        bodyHtml: data.bodyHtml,
        bodyText: data.bodyText,
        fromAddress: session.user.email,
        fromName: session.user.name,
      },
    });

    await prisma.emailRecipient.deleteMany({ where: { emailId: data.id } });
    await prisma.emailRecipient.createMany({
      data: [
        ...data.to.map(a => ({
          emailId: data.id!,
          address: a,
          name: null,
          type: 'TO' as RecipientType,
        })),
        ...(data.cc ?? []).map(a => ({
          emailId: data.id!,
          address: a,
          name: null,
          type: 'CC' as RecipientType,
        })),
        ...(data.bcc ?? []).map(a => ({
          emailId: data.id!,
          address: a,
          name: null,
          type: 'BCC' as RecipientType,
        })),
      ],
    });

    return { id: data.id };
  }

  const email = await prisma.email.create({
    data: {
      subject: data.subject,
      bodyHtml: data.bodyHtml,
      bodyText: data.bodyText,
      fromAddress: session.user.email,
      fromName: session.user.name,
      userId: session.user.id,
      isDraft: true,
      recipients: {
        create: [
          ...data.to.map(a => ({ address: a, name: null, type: 'TO' as RecipientType })),
          ...(data.cc ?? []).map(a => ({ address: a, name: null, type: 'CC' as RecipientType })),
          ...(data.bcc ?? []).map(a => ({ address: a, name: null, type: 'BCC' as RecipientType })),
        ],
      },
      folders: {
        create: { folderId: draftsFolder.id },
      },
    },
  });

  return { id: email.id };
}

// Sends a real email via Gmail SMTP using nodemailer.
// Used when composing to external (non-registered) recipients.
// The from address is the app's configured Gmail address.
export async function sendMail({
  email,
  sendTo,
  subject,
  text,
  html,
}: {
  email: string;
  sendTo?: string;
  subject: string;
  text?: string;
  html?: string;
}) {
  try {
    const isVerified = await transporter.verify();
  } catch (error) {
    console.error('Something Went Wrong', error);
    return;
  }
  const info = await transporter.sendMail({
    from: email,
    to: sendTo,
    subject: subject,
    text: text ? text : '',
    html: html ? html : '',
  });
  console.log('Message Sent', info.messageId);
  console.log('Mail sent to', sendTo);
  return info;
}
