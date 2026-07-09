'use server';

import { FolderType } from '@/generated/prisma/enums';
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
  const items = emails.slice(0, limit).map((e) => ({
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
    recipients: email.recipients.map((r) => ({
      address: r.address,
      name: r.name,
      type: r.type,
    })),
    attachments: email.attachments.map((a) => ({
      id: a.id,
      filename: a.filename,
      contentType: a.contentType,
      size: a.size,
      isInline: a.isInline,
    })),
    folders: email.folders.map((ef) => ({
      id: ef.folder.id,
      name: ef.folder.name,
      type: ef.folder.type,
    })),
  };
}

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
}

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
