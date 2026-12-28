'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Mail, Phone, Reply, RotateCcw, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { topicLabel } from '@/lib/contactTopics';
import { getDisplayEmail } from '@/lib/avatar';
import type { ContactMessage } from '@/types';
import { runAdminAction } from './AdminCatalogPanels';

type Tr = (en: string, bn: string) => string;
type Notify = (message: string, tone?: 'default' | 'success' | 'error') => void;

function formatWhen(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

/**
 * Admin inbox for customer support messages. Replying saves the answer on the message —
 * the customer reads it in their account under Messages — and marks it resolved.
 */
export function SupportInbox({
  messages,
  onChanged,
  notify,
  tr,
}: {
  messages: ContactMessage[];
  onChanged: () => Promise<void> | void;
  notify: Notify;
  tr: Tr;
}) {
  const [filter, setFilter] = useState<'open' | 'answered' | 'all'>('open');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      open: messages.filter((m) => !m.resolved).length,
      answered: messages.filter((m) => m.resolved).length,
      all: messages.length,
    }),
    [messages]
  );

  const visible = useMemo(
    () =>
      messages.filter((m) => (filter === 'all' ? true : filter === 'open' ? !m.resolved : m.resolved)),
    [messages, filter]
  );

  const sendReply = async (m: ContactMessage) => {
    const reply = (drafts[m.id] ?? '').trim();
    if (!reply) {
      notify(tr('Write a reply first.', 'আগে উত্তর লিখুন।'), 'error');
      return;
    }
    setBusyId(m.id);
    const ok = await runAdminAction(
      notify,
      async () => {
        await api.adminReplyMessage(m.id, reply);
        await onChanged();
      },
      tr('Reply sent. The customer can see it in their account.', 'উত্তর পাঠানো হয়েছে। কাস্টমার তার অ্যাকাউন্টে দেখতে পাবেন।')
    );
    if (ok) setDrafts((prev) => ({ ...prev, [m.id]: '' }));
    setBusyId(null);
  };

  const toggleResolved = async (m: ContactMessage) => {
    setBusyId(m.id);
    await runAdminAction(notify, async () => {
      await api.adminResolveMessage(m.id, !m.resolved);
      await onChanged();
    });
    setBusyId(null);
  };

  const filterBtn = (key: typeof filter, label: string) => (
    <button
      key={key}
      type="button"
      onClick={() => setFilter(key)}
      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
        filter === key ? 'bg-[#0F172A] text-white' : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]'
      }`}
    >
      {label} ({counts[key]})
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {filterBtn('open', tr('Needs reply', 'উত্তর বাকি'))}
        {filterBtn('answered', tr('Resolved', 'সমাধান হয়েছে'))}
        {filterBtn('all', tr('All', 'সব'))}
      </div>

      {visible.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 text-sm text-[#64748B]">
          {filter === 'open'
            ? tr('No messages are waiting for a reply.', 'উত্তরের অপেক্ষায় কোনো বার্তা নেই।')
            : tr('No messages here.', 'এখানে কোনো বার্তা নেই।')}
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((m) => {
            const email = getDisplayEmail(m.email);
            const busy = busyId === m.id;
            return (
              <li key={m.id} className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="p-4 sm:p-5 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                        m.resolved ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}
                    >
                      {m.resolved ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {m.resolved ? tr('Resolved', 'সমাধান হয়েছে') : tr('Needs reply', 'উত্তর বাকি')}
                    </span>
                    <span className="text-[#475569]">{topicLabel(m.topic, tr)}</span>
                    {m.orderNumber && (
                      <span className="font-mono bg-[#F1F5F9] text-[#0F172A] px-1.5 py-0.5 rounded">{m.orderNumber}</span>
                    )}
                    <span className="ml-auto text-[#94A3B8]">{formatWhen(m.createdAt)}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#0F172A] break-words">{m.subject}</p>
                  <p className="text-sm text-[#334155] whitespace-pre-line break-words">{m.message}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[#64748B]">
                    <span className="font-medium text-[#0F172A]">{m.name}</span>
                    {email && (
                      <a href={`mailto:${email}`} className="inline-flex items-center gap-1 hover:text-[#0F172A]">
                        <Mail className="w-3 h-3" />
                        {email}
                      </a>
                    )}
                    {m.phone && (
                      <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1 hover:text-[#0F172A] tabular-nums">
                        <Phone className="w-3 h-3" />
                        {m.phone}
                      </a>
                    )}
                    {!m.userId && <span className="italic">{tr('Old message (no account)', 'পুরনো বার্তা (অ্যাকাউন্ট নেই)')}</span>}
                  </div>
                </div>

                {m.reply && (
                  <div className="px-4 sm:px-5 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0]">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#334155]">
                      <Reply className="w-3.5 h-3.5" />
                      {tr('Your reply', 'আপনার উত্তর')}
                      <span className="font-normal text-[#94A3B8]">· {formatWhen(m.repliedAt)}</span>
                    </p>
                    <p className="mt-1 text-sm text-[#334155] whitespace-pre-line break-words">{m.reply}</p>
                  </div>
                )}

                <div className="px-4 sm:px-5 py-3 border-t border-[#E2E8F0] space-y-2">
                  {m.userId && (
                    <>
                      <textarea
                        rows={3}
                        maxLength={4000}
                        value={drafts[m.id] ?? ''}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                        placeholder={
                          m.reply
                            ? tr('Write a new reply (replaces the previous one)…', 'নতুন উত্তর লিখুন (আগেরটির জায়গায় বসবে)…')
                            : tr('Write your reply to the customer…', 'কাস্টমারকে উত্তর লিখুন…')
                        }
                        className="w-full text-sm border border-[#CBD5E1] rounded-lg p-2.5 focus:outline-none focus:border-[#0F172A]"
                      />
                    </>
                  )}
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void toggleResolved(m)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-[#CBD5E1] rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      {m.resolved ? <RotateCcw className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      {m.resolved ? tr('Reopen', 'আবার খুলুন') : tr('Mark resolved', 'সমাধান হয়েছে')}
                    </button>
                    {m.userId && (
                      <button
                        type="button"
                        disabled={busy || !(drafts[m.id] ?? '').trim()}
                        onClick={() => void sendReply(m)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {busy ? tr('Sending…', 'পাঠানো হচ্ছে…') : tr('Send reply', 'উত্তর পাঠান')}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
