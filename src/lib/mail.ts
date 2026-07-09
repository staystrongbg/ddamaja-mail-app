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
