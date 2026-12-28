'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, MessageSquare, Reply } from 'lucide-react';
import { api } from '@/lib/api';
import { topicLabel } from '@/lib/contactTopics';
import { useLanguage } from '@/context/LanguageContext';
import { useStore } from '@/context/StoreContext';
import { Button, PageLoader } from '@/components/ui';
import { NOTIFICATIONS_EVENT, type NotificationsEvent } from '@/lib/notificationText';
import type { ContactMessage } from '@/types';

function formatWhen(iso: string, lang: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** The signed-in customer's support messages, each with our reply when there is one. */
export function MyMessages() {
  const { navigate } = useStore();
  const { tr, lang } = useLanguage();
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await api.myMessages();
      setMessages(res.messages);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Live: a reply from us shows up without reloading the page.
  useEffect(() => {
    const onNotifications = (e: Event) => {
      if ((e as NotificationsEvent).detail.some((n) => n.type === 'message_reply')) void load();
    };
    window.addEventListener(NOTIFICATIONS_EVENT, onNotifications);
    return () => window.removeEventListener(NOTIFICATIONS_EVENT, onNotifications);
  }, [load]);

  if (failed) {
    return (
      <div className="rounded-2xl bg-white border border-[#E7DDD5] p-6 text-center space-y-3">
        <p className="text-sm text-[#6F6561]">
          {tr('Your messages could not be loaded.', 'আপনার বার্তাগুলো লোড করা যায়নি।')}
        </p>
        <Button size="sm" variant="outline" onClick={() => void load()}>
          {tr('Try again', 'আবার চেষ্টা করুন')}
        </Button>
      </div>
    );
  }

  if (!messages) return <PageLoader label={tr('Loading your messages…', 'আপনার বার্তা লোড হচ্ছে…')} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center justify-between gap-3">
        <p className="text-sm text-[#6F6561] leading-relaxed">
          {tr(
            'Your messages to us and our replies appear here.',
            'আপনার পাঠানো বার্তা আর আমাদের উত্তর এখানে দেখতে পাবেন।'
          )}
        </p>
        <Button size="sm" variant="primary" onClick={() => navigate('contact')} leftIcon={<MessageSquare className="w-4 h-4" />}>
          {tr('New message', 'নতুন বার্তা')}
        </Button>
      </div>

      {messages.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E7DDD5] p-6 text-sm text-[#6F6561]">
          {tr(
            "You haven't sent us a message yet. If there is a problem with an order or you have a question, send us a message. Our reply will show up here.",
            'আপনি এখনো কোনো বার্তা পাঠাননি। অর্ডার নিয়ে সমস্যা হলে বা কিছু জানার থাকলে বার্তা পাঠান, উত্তর এখানেই পাবেন।'
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => {
            const answered = Boolean(m.reply);
            return (
              <li key={m.id} className="rounded-2xl bg-white border border-[#E7DDD5] overflow-hidden">
                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.6875rem] font-semibold ${
                        answered
                          ? 'bg-[#E8F4EC] text-[#2F7A48]'
                          : 'bg-[#FFF5E5] text-[#9A6324]'
                      }`}
                    >
                      {answered ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {answered ? tr('Answered', 'উত্তর দেওয়া হয়েছে') : tr('Waiting for reply', 'উত্তরের অপেক্ষায়')}
                    </span>
                    <span className="text-[0.6875rem] text-[#8A7E79]">{topicLabel(m.topic, tr)}</span>
                    {m.orderNumber && (
                      <span className="text-[0.6875rem] font-mono text-[#5A514D] bg-[#F4EDE7] px-1.5 py-0.5 rounded">
                        {m.orderNumber}
                      </span>
                    )}
                    <span className="ml-auto text-[0.6875rem] text-[#8A7E79]">{formatWhen(m.createdAt, lang)}</span>
                  </div>
                  <h3 className="mt-2 text-sm sm:text-[0.9375rem] font-semibold text-[#231F20] break-words">{m.subject}</h3>
                  <p className="mt-1 text-sm text-[#5A514D] leading-relaxed whitespace-pre-line break-words">{m.message}</p>
                </div>
                {answered && (
                  <div className="px-4 sm:px-5 py-3.5 bg-[#FBF4F5] border-t border-[#F0DCE0]">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#8E4A56]">
                      <Reply className="w-3.5 h-3.5" />
                      {tr('Our reply', 'আমাদের উত্তর')}
                      {m.repliedAt && (
                        <span className="font-normal text-[#8A7E79]">· {formatWhen(m.repliedAt, lang)}</span>
                      )}
                    </p>
                    <p className="mt-1.5 text-sm text-[#3B3330] leading-relaxed whitespace-pre-line break-words">{m.reply}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
