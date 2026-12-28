'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { api } from '@/lib/api';
// Static artwork for the About page (files in public/assets)
const BOX_REF_IMAGE = '/assets/aistudio/image_33fbcc20.png';
const WRAP_REF_IMAGE = '/assets/aistudio/wraper_2_f6bac625.png';
import { BrandMark } from '@/components/BrandMark';
import { Button, Input, PageLoader, Select, Textarea } from '@/components/ui';
import { AuthPanel } from '@/components/auth/AuthPanel';
import { CONTACT_TOPICS, topicLabel } from '@/lib/contactTopics';
import type { CatalogSnapshot, ContactTopic, Order } from '@/types';
import { toBnDigits } from '@/lib/i18n';

export function AboutView() {
  const { navigate } = useStore();
  const { tr } = useLanguage();
  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <div className="flex justify-center mb-3 sm:mb-4">
          <BrandMark size="lg" />
        </div>
        <p className="text-xs font-medium uppercase tracking-wider text-[#8A756E]">
          {tr('About Giftiq', 'Giftiq সম্পর্কে')}
        </p>
        <h1 className="mt-2 font-display text-2xl min-[400px]:text-3xl sm:text-5xl font-semibold text-[#231F20]">
          {tr(
            'A gift box built the way you want it.',
            'আপনার পছন্দমতো সাজানো গিফট বক্স।'
          )}
        </h1>
        <p className="mt-3 sm:mt-4 text-sm sm:text-base text-[#6F6561] leading-relaxed">
          {tr(
            'Giftiq is an online gift box shop. You can build a box yourself, choosing the box, wrapping paper, ribbon, gifts and message card, or order one of our ready-made boxes. We deliver across Bangladesh.',
            'Giftiq একটি অনলাইন গিফট বক্স শপ। এখানে আপনি নিজেই বক্স, র‍্যাপিং পেপার, রিবন, উপহার আর মেসেজ কার্ড বেছে বক্স সাজাতে পারেন, অথবা আমাদের রেডি-মেড বক্স অর্ডার করতে পারেন। আমরা সারা বাংলাদেশে ডেলিভারি দিই।'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
        <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E7DDD5]">
          <img
            src={BOX_REF_IMAGE}
            alt={tr('Gift boxes in different sizes', 'বিভিন্ন সাইজের গিফট বক্স')}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E7DDD5]">
          <img
            src={WRAP_REF_IMAGE}
            alt={tr('Wrapping papers', 'র‍্যাপিং পেপার')}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-[#E7DDD5]">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#231F20]">
            {tr('Every price is shown', 'সব দাম আগেই দেখানো')}
          </h2>
          <p className="mt-2 text-sm text-[#6F6561] leading-relaxed">
            {tr(
              'The box, wrapping, ribbon, each gift and the card all show their price in taka. The delivery charge is shown at checkout, before you place the order.',
              'বক্স, র‍্যাপিং, রিবন, প্রতিটি উপহার আর কার্ডের দাম টাকায় লেখা থাকে। ডেলিভারি চার্জ অর্ডার করার আগেই চেকআউট পেজে দেখতে পাবেন।'
            )}
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold text-[#231F20]">
            {tr('Cash on delivery', 'ক্যাশ অন ডেলিভারি')}
          </h2>
          <p className="mt-2 text-sm text-[#6F6561] leading-relaxed">
            {tr(
              'No advance payment. You pay in cash when the order is delivered, and you can follow its status from your account.',
              'আগে কোনো টাকা দিতে হয় না। অর্ডার হাতে পেয়ে টাকা দেবেন। অর্ডারের অবস্থা আপনার অ্যাকাউন্ট থেকে দেখতে পাবেন।'
            )}
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold text-[#231F20]">
            {tr('Delivery across Bangladesh', 'সারা বাংলাদেশে ডেলিভারি')}
          </h2>
          <p className="mt-2 text-sm text-[#6F6561] leading-relaxed">
            {tr(
              'We deliver to every district. Delivery inside and outside Dhaka have separate charges, and both are shown at checkout.',
              'দেশের সব জেলায় ডেলিভারি দিই। ঢাকার ভেতরে আর বাইরে ডেলিভারি চার্জ আলাদা, দুটোই চেকআউট পেজে দেখানো হয়।'
            )}
          </p>
        </div>
      </div>

      <FaqSection />

      <div className="text-center pt-4">
        <Button variant="primary" size="lg" onClick={() => navigate('builder', { step: 1 })}>
          {tr('Start Building Your Gift Box', 'আপনার গিফট বক্স সাজানো শুরু করুন')}
        </Button>
      </div>
    </div>
  );
}

export function ContactView() {
  const { user, authReady, notify } = useStore();
  const { tr } = useLanguage();
  const router = useRouter();
  const [form, setForm] = useState({
    topic: 'order' as ContactTopic,
    subject: '',
    orderNumber: '',
    phone: '',
    message: '',
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  // The customer's own orders, so they can pick the one the message is about
  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({ ...prev, phone: prev.phone || user.phone || '' }));
    api
      .myOrders()
      .then(setOrders)
      .catch(() => setOrders([]));
  }, [user]);

  const MIN_MESSAGE = 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.subject.trim().length < 3) {
      setError(tr('Please write a short subject (at least 3 letters).', 'অনুগ্রহ করে একটি ছোট বিষয় লিখুন (কমপক্ষে ৩ অক্ষর)।'));
      return;
    }
    if (form.message.trim().length < MIN_MESSAGE) {
      setError(
        tr(
          'Please describe the problem in a little more detail (at least 10 letters).',
          'সমস্যাটি আরেকটু বিস্তারিত লিখুন (কমপক্ষে ১০ অক্ষর)।'
        )
      );
      return;
    }
    setSending(true);
    try {
      await api.submitContact({
        topic: form.topic,
        subject: form.subject.trim(),
        orderNumber: form.orderNumber || undefined,
        phone: form.phone.trim() || undefined,
        message: form.message.trim(),
      });
      setSent(true);
      setForm((prev) => ({ ...prev, subject: '', orderNumber: '', message: '' }));
      notify(
        tr('We will reply in your account under Messages.', 'আমরা আপনার অ্যাকাউন্টের "বার্তা" অংশে উত্তর দেব।'),
        'success',
        { title: tr('Message sent', 'বার্তা পাঠানো হয়েছে') }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const friendly = msg.includes('5 open messages')
        ? tr(
            'You already have 5 messages waiting for a reply. Please wait for our answer before sending another.',
            'আপনার ৫টি বার্তা উত্তরের অপেক্ষায় আছে। নতুন বার্তা পাঠানোর আগে আমাদের উত্তরের জন্য একটু অপেক্ষা করুন।'
          )
        : msg.includes('order number')
        ? tr('That order was not found in your account.', 'এই অর্ডারটি আপনার অ্যাকাউন্টে পাওয়া যায়নি।')
        : msg.toLowerCase().includes('too many')
        ? tr('Too many messages in a short time. Please try again a little later.', 'অল্প সময়ে অনেক বার্তা পাঠানো হয়েছে। একটু পরে আবার চেষ্টা করুন।')
        : tr('The message could not be sent. Please check your connection and try again.', 'বার্তা পাঠানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।');
      setError(friendly);
      notify(friendly, 'error', { title: tr('Not sent', 'পাঠানো হয়নি') });
    } finally {
      setSending(false);
    }
  };

  const steps = [
    {
      title: tr('Send your message', 'বার্তা পাঠান'),
      desc: tr(
        'Choose what it is about and, for an order problem, pick the order.',
        'বিষয় বেছে নিন। অর্ডারের সমস্যা হলে কোন অর্ডার, সেটাও বেছে দিন।'
      ),
    },
    {
      title: tr('We look into it', 'আমরা বিষয়টি দেখি'),
      desc: tr(
        'Your message reaches our team with your account and order details.',
        'আপনার অ্যাকাউন্ট ও অর্ডারের তথ্যসহ বার্তাটি আমাদের টিমের কাছে পৌঁছায়।'
      ),
    },
    {
      title: tr('Read our reply', 'উত্তর দেখুন'),
      desc: tr(
        'The reply is saved in your account under Messages, so you can read it any time.',
        'উত্তরটি আপনার অ্যাকাউন্টের "বার্তা" অংশে জমা থাকে, যখন খুশি দেখতে পারবেন।'
      ),
    },
  ];

  const header = (
    <div className="max-w-2xl mb-8 sm:mb-10">
      <p className="text-xs font-medium uppercase tracking-wider text-[#8A756E]">{tr('Help & support', 'সাহায্য ও সহায়তা')}</p>
      <h1 className="mt-1 font-display text-2xl min-[400px]:text-3xl sm:text-4xl font-semibold text-[#231F20]">
        {tr('Contact us', 'আমাদের সাথে যোগাযোগ')}
      </h1>
      <p className="mt-2 text-sm sm:text-base text-[#6F6561] leading-relaxed">
        {tr(
          'A problem with an order, a question about delivery, or planning a larger order? Send us a message here and we will reply in your account.',
          'অর্ডারে কোনো সমস্যা, ডেলিভারি নিয়ে প্রশ্ন, নাকি বেশি পরিমাণে অর্ডার করতে চান? এখানে বার্তা পাঠান, আমরা আপনার অ্যাকাউন্টে উত্তর দেব।'
        )}
      </p>
    </div>
  );

  const howItWorks = (
    <ol className="space-y-5">
      {steps.map((s, i) => (
        <li key={s.title} className="flex items-start gap-3.5">
          <span className="w-8 h-8 shrink-0 rounded-full bg-[#F7ECEE] text-[#B86B77] text-sm font-semibold flex items-center justify-center tabular-nums">
            {i + 1}
          </span>
          <div>
            <p className="text-sm font-semibold text-[#231F20]">{s.title}</p>
            <p className="mt-0.5 text-sm text-[#6F6561] leading-relaxed">{s.desc}</p>
          </div>
        </li>
      ))}
    </ol>
  );

  if (!authReady) return <PageLoader />;

  if (!user) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {header}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#FBF4F5] border border-[#EBC7CC] p-4 text-sm text-[#6E3B43] leading-relaxed">
              {tr(
                'Please sign in first. Every message is linked to your account, so we can see your orders and you can read our reply later.',
                'আগে সাইন ইন করুন। প্রতিটি বার্তা আপনার অ্যাকাউন্টের সাথে যুক্ত থাকে, তাই আমরা আপনার অর্ডার দেখতে পারি আর আপনি পরে আমাদের উত্তর পড়তে পারবেন।'
              )}
            </div>
            {howItWorks}
          </div>
          <div className="lg:col-span-7">
            <AuthPanel
              title={tr('Sign in to send a message', 'বার্তা পাঠাতে সাইন ইন করুন')}
              subtitle={tr('No account yet? Creating one takes less than a minute.', 'অ্যাকাউন্ট নেই? তৈরি করতে এক মিনিটও লাগবে না।')}
            />
          </div>
        </div>
      </div>
    );
  }

  const labelClass = 'block text-[0.8125rem] font-medium text-[#4A423F] mb-1.5';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {header}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <aside className="lg:col-span-5 space-y-6 order-2 lg:order-1">
          {howItWorks}
          <button
            type="button"
            onClick={() => router.push('/account?tab=messages')}
            className="w-full text-left rounded-2xl border border-[#E7DDD5] bg-white p-4 hover:border-[#B86B77] transition-colors cursor-pointer"
          >
            <p className="text-sm font-semibold text-[#231F20]">{tr('My messages', 'আমার বার্তা')}</p>
            <p className="mt-0.5 text-sm text-[#6F6561]">
              {tr('See the messages you sent and our replies.', 'আপনার পাঠানো বার্তা ও আমাদের উত্তর দেখুন।')}
            </p>
          </button>
        </aside>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 order-1 lg:order-2 bg-white border border-[#E7DDD5] rounded-2xl p-5 sm:p-8 space-y-5"
        >
          {sent && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl bg-[#F0F7F2] border border-[#C3DEC9]">
              <p className="text-sm text-[#234E2E] flex-1">
                {tr(
                  'Your message has been sent. Our reply will appear in your account under Messages.',
                  'আপনার বার্তা পাঠানো হয়েছে। আমাদের উত্তর আপনার অ্যাকাউন্টের "বার্তা" অংশে দেখা যাবে।'
                )}
              </p>
              <Button type="button" size="sm" variant="outline" onClick={() => router.push('/account?tab=messages')}>
                {tr('View messages', 'বার্তা দেখুন')}
              </Button>
            </div>
          )}

          <p className="text-sm text-[#6F6561]">
            {tr('Sending as', 'যে নামে পাঠানো হবে:')}{' '}
            <span className="font-semibold text-[#231F20]">{user.name}</span>
          </p>

          <fieldset>
            <legend className={labelClass}>{tr('What is it about?', 'বিষয় কী নিয়ে?')}</legend>
            <div className="flex flex-wrap gap-2">
              {CONTACT_TOPICS.map((t) => {
                const active = form.topic === t;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setForm({ ...form, topic: t, orderNumber: t === 'order' || t === 'delivery' || t === 'payment' ? form.orderNumber : '' })}
                    className={`px-3 py-2 rounded-xl border text-[0.8125rem] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FBF4F5] border-[#B86B77] text-[#231F20]'
                        : 'bg-white border-[#E2D7CE] text-[#6F6561] hover:border-[#CDBDB1]'
                    }`}
                  >
                    {topicLabel(t, tr)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {(form.topic === 'order' || form.topic === 'delivery' || form.topic === 'payment') && (
            <div>
              <label htmlFor="contact-order" className={labelClass}>
                {tr('Which order? (optional)', 'কোন অর্ডার? (ঐচ্ছিক)')}
              </label>
              {orders.length > 0 ? (
                <Select
                  id="contact-order"
                  value={form.orderNumber}
                  onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                >
                  <option value="">{tr('Not about a specific order', 'নির্দিষ্ট কোনো অর্ডার নয়')}</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.orderNumber}>
                      {o.orderNumber}
                    </option>
                  ))}
                </Select>
              ) : (
                <p className="text-sm text-[#8A7E79]">
                  {tr('You have no orders in this account yet.', 'এই অ্যাকাউন্টে এখনো কোনো অর্ডার নেই।')}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="contact-subject" className={labelClass}>
              {tr('Subject', 'বিষয়')}
            </label>
            <Input
              id="contact-subject"
              type="text"
              maxLength={160}
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder={tr('e.g. One item was missing from my box', 'যেমন: আমার বক্সে একটি পণ্য কম ছিল')}
            />
          </div>

          <div>
            <label htmlFor="contact-message" className={labelClass}>
              {tr('Your message', 'আপনার বার্তা')}
            </label>
            <Textarea
              id="contact-message"
              rows={6}
              maxLength={4000}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder={tr(
                'Tell us what happened and how we can help.',
                'কী হয়েছে এবং আমরা কীভাবে সাহায্য করতে পারি, লিখুন।'
              )}
            />
            <p className="mt-1 text-right text-[0.6875rem] text-[#8A7E79] tabular-nums">{form.message.length}/4000</p>
          </div>

          <div>
            <label htmlFor="contact-phone" className={labelClass}>
              {tr('Phone number to reach you (optional)', 'যোগাযোগের ফোন নম্বর (ঐচ্ছিক)')}
            </label>
            <Input
              id="contact-phone"
              type="tel"
              inputMode="tel"
              maxLength={32}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="01XXXXXXXXX"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-[#9E3D47] bg-[#FDF2F3] border border-[#EBC7CC] rounded-xl p-3">
              {error}
            </p>
          )}

          <Button type="submit" variant="dark" size="lg" disabled={sending} fullWidth>
            {sending ? tr('Sending…', 'পাঠানো হচ্ছে…') : tr('Send message', 'বার্তা পাঠান')}
          </Button>
        </form>
      </div>
    </div>
  );
}

interface FaqItem {
  q: string;
  a: string;
}

/** Turn an admin-entered estimate such as "1–2 business days" into Bangla. */
function estimateBn(text: string): string {
  return toBnDigits(text)
    .replace(/business days?/gi, "কর্মদিবস")
    .replace(/working days?/gi, "কর্মদিবস")
    .replace(/days?/gi, "দিন")
    .replace(/hours?/gi, "ঘণ্টা");
}

/** FAQ answers are built from the live store settings, so they never drift from what checkout charges. */
function buildFaq(
  catalog: CatalogSnapshot | null,
  tr: (en: string, bn: string) => string,
  price: (amount: number) => string
): FaqItem[] {
  const delivery = catalog?.delivery;
  const items: FaqItem[] = [
    {
      q: tr("How do I build my own gift box?", "নিজের গিফট বক্স কীভাবে সাজাব?"),
      a: tr(
        "Open the Gift Box Builder and go step by step: choose a box, then the wrapping paper, ribbon and bow, add gifts, and finally pick a message card. You can see the total at every step. When you are done, add the box to your bag and check out.",
        "গিফট বক্স বিল্ডার খুলে ধাপে ধাপে এগোন: প্রথমে বক্স, তারপর র‍্যাপিং পেপার, রিবন আর বো, এরপর উপহার, শেষে মেসেজ কার্ড। প্রতিটি ধাপে মোট দাম দেখতে পাবেন। সাজানো শেষ হলে বক্সটি ব্যাগে যোগ করে অর্ডার করুন।"
      ),
    },
    {
      q: tr("Do I need an account to order?", "অর্ডার করতে কি অ্যাকাউন্ট লাগবে?"),
      a: tr(
        "Yes. You can browse and build a box without signing in, but you need an account to place the order. Your orders, saved boxes and our replies to your messages are all kept in your account.",
        "হ্যাঁ। সাইন ইন ছাড়াই সব দেখতে এবং বক্স সাজাতে পারবেন, কিন্তু অর্ডার করতে অ্যাকাউন্ট লাগবে। আপনার অর্ডার, সেভ করা বক্স আর আপনার বার্তার উত্তর, সবকিছু অ্যাকাউন্টে জমা থাকে।"
      ),
    },
    {
      q: tr("How do I pay?", "টাকা কীভাবে দেব?"),
      a: tr(
        "Right now we only take cash on delivery. You pay the delivery person when the order reaches you. There is nothing to pay in advance.",
        "এখন শুধু ক্যাশ অন ডেলিভারি নেওয়া হয়। অর্ডার হাতে পেলে ডেলিভারি কর্মীকে টাকা দেবেন। আগে কোনো টাকা দিতে হবে না।"
      ),
    },
  ];

  if (delivery) {
    const parts: string[] = [];
    const partsBn: string[] = [];
    if (delivery.insideDhakaCharge > 0 || delivery.outsideDhakaCharge > 0) {
      parts.push(`The delivery charge is ${price(delivery.insideDhakaCharge)} inside Dhaka and ${price(delivery.outsideDhakaCharge)} outside Dhaka.`);
      partsBn.push(`ঢাকার ভেতরে ডেলিভারি চার্জ ${price(delivery.insideDhakaCharge)}, ঢাকার বাইরে ${price(delivery.outsideDhakaCharge)}।`);
    }
    if (delivery.freeDeliveryThreshold > 0) {
      parts.push(`Delivery inside Dhaka is free when your order total is ${price(delivery.freeDeliveryThreshold)} or more.`);
      partsBn.push(`ঢাকার ভেতরে ${price(delivery.freeDeliveryThreshold)} বা তার বেশি টাকার অর্ডারে ডেলিভারি ফ্রি।`);
    }
    if (delivery.estimatedInsideDhaka || delivery.estimatedOutsideDhaka) {
      const inEn = delivery.estimatedInsideDhaka || "-";
      const outEn = delivery.estimatedOutsideDhaka || "-";
      parts.push(`It usually takes ${inEn} inside Dhaka and ${outEn} outside Dhaka.`);
      partsBn.push(
        `সাধারণত ঢাকার ভেতরে ${estimateBn(inEn)} আর ঢাকার বাইরে ${estimateBn(outEn)} লাগে।`
      );
    }
    items.push({
      q: tr("Where do you deliver, and what does it cost?", "কোথায় ডেলিভারি দেন, খরচ কত?"),
      a: tr(
        ["We deliver across Bangladesh.", ...parts, "The exact charge is shown at checkout before you order."].join(" "),
        ["আমরা সারা বাংলাদেশে ডেলিভারি দিই।", ...partsBn, "অর্ডার করার আগে চেকআউট পেজে ঠিক কত চার্জ, সেটা দেখতে পাবেন।"].join(" ")
      ),
    });
  }

  items.push(
    {
      q: tr("Can I change my box before ordering?", "অর্ডারের আগে কি বক্সে পরিবর্তন করা যাবে?"),
      a: tr(
        "Yes. Until you place the order, you can go back to any step in the builder and change or remove anything. Your other choices stay as they are.",
        "হ্যাঁ। অর্ডার করার আগ পর্যন্ত বিল্ডারের যেকোনো ধাপে ফিরে গিয়ে যেকোনো কিছু বদলাতে বা বাদ দিতে পারবেন। বাকি পছন্দগুলো যেমন ছিল তেমনই থাকবে।"
      ),
    },
    {
      q: tr("Can I cancel an order?", "অর্ডার কি বাতিল করা যাবে?"),
      a: tr(
        "While the order is still Pending, you can cancel it yourself from My Account. Once we have confirmed it, please send us a message from the Contact page.",
        "অর্ডার যতক্ষণ “অপেক্ষায় আছে” অবস্থায় থাকে, ততক্ষণ আমার অ্যাকাউন্ট থেকে নিজেই বাতিল করতে পারবেন। আমরা অর্ডার নিশ্চিত করার পর বাতিল করতে চাইলে যোগাযোগ পেজ থেকে আমাদের বার্তা পাঠান।"
      ),
    },
    {
      q: tr("How can I see where my order is?", "আমার অর্ডার কোথায় আছে, কীভাবে দেখব?"),
      a: tr(
        "Open My Account to see every order and its current status. You can also use Track Order with your order number and the phone number you gave at checkout.",
        "আমার অ্যাকাউন্টে গেলে প্রতিটি অর্ডার আর তার বর্তমান অবস্থা দেখতে পাবেন। চাইলে অর্ডার ট্র্যাক পেজে অর্ডার নম্বর আর চেকআউটে দেওয়া ফোন নম্বর দিয়েও দেখতে পারবেন।"
      ),
    }
  );

  if (catalog && catalog.cardDesigns.length > 0) {
    const free = catalog.cardDesigns.filter((c) => c.price <= 0);
    items.push({
      q: tr("Is the message card free?", "মেসেজ কার্ড কি ফ্রি?"),
      a:
        free.length > 0
          ? tr(
              "Some card designs are free and are marked Free in the builder. Other designs show their price on the card before you choose it.",
              "কিছু কার্ড ডিজাইন ফ্রি, বিল্ডারে সেগুলোর গায়ে \"ফ্রি\" লেখা থাকে। অন্য ডিজাইনগুলোর দাম বেছে নেওয়ার আগেই কার্ডে দেখানো থাকে।"
            )
          : tr(
              "Each card design shows its price in the builder before you choose it.",
              "প্রতিটি কার্ড ডিজাইনের দাম বেছে নেওয়ার আগেই বিল্ডারে দেখানো থাকে।"
            ),
    });
  }

  items.push({
    q: tr("I have a problem with my order. What should I do?", "অর্ডারে সমস্যা হলে কী করব?"),
    a: tr(
      "Sign in and send us a message from the Contact page. Choose the order the message is about. Our reply will be saved in My Account under Messages.",
      "সাইন ইন করে যোগাযোগ পেজ থেকে আমাদের বার্তা পাঠান, কোন অর্ডার নিয়ে সমস্যা সেটা বেছে দিন। আমাদের উত্তর আপনার অ্যাকাউন্টের \"বার্তা\" অংশে জমা থাকবে।"
    ),
  });

  return items;
}

export function FaqSection() {
  const { catalog } = useStore();
  const { tr, price } = useLanguage();
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const items = buildFaq(catalog, tr, price);
  return (
    <section id="faq" className="scroll-mt-24 pt-10 border-t border-[#E7DDD5]">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <p className="text-xs font-medium uppercase tracking-wider text-[#8A756E]">
            {tr('Questions', 'প্রশ্ন ও উত্তর')}
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#231F20]">
            {tr('Common questions', 'যে প্রশ্নগুলো প্রায়ই আসে')}
          </h2>
        </div>

        <div className="divide-y divide-[#E7DDD5] border-y border-[#E7DDD5]">
          {items.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  aria-expanded={open}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-medium text-[#231F20]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#6F6561] shrink-0 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <p className="pb-5 text-sm text-[#6F6561] leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
