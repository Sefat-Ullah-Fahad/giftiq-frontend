'use client';

import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { api } from '@/lib/api';
// Static artwork for the About page (files in public/assets)
const BOX_REF_IMAGE = '/assets/aistudio/image_33fbcc20.png';
const WRAP_REF_IMAGE = '/assets/aistudio/wraper_2_f6bac625.png';
import { BrandMark } from '@/components/BrandMark';
import { Button, Input, Textarea } from '@/components/ui';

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
          {tr('Our Story', 'আমাদের গল্প')}
        </p>
        <h1 className="mt-2 font-display text-2xl min-[400px]:text-3xl sm:text-5xl font-semibold text-[#231F20]">
          {tr(
            'Every gift deserves a quiet moment of craft.',
            'প্রতিটি উপহারে থাকুক যত্ন ও শৈল্পিকতার ছোঁয়া।'
          )}
        </h1>
        <p className="mt-3 sm:mt-4 text-sm sm:text-base text-[#6F6561] leading-relaxed">
          {tr(
            'Born in Dhaka, Giftiq was created to replace rushed generic hampers with a calm, tactile online gifting studio — where you choose the exact box proportion, paper texture, ribbon sheen, chocolates, keepsakes, and handwritten note.',
            'ঢাকায় গড়ে ওঠা Giftiq সাধারণ গিফট হ্যাম্পারের বদলে এনেছে এক শান্ত, যত্নশীল অনলাইন গিফটিং স্টুডিও — যেখানে আপনি নিজেই বেছে নিতে পারবেন বক্সের সাইজ, র‍্যাপিং পেপার, রিবন, চকলেট, উপহার এবং হাতে লেখা মেসেজ কার্ড।'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
        <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E7DDD5]">
          <img
            src={BOX_REF_IMAGE}
            alt={tr('Our kraft and white box sizing collection', 'আমাদের ক্রাফট ও সাদা বক্স কালেকশন')}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E7DDD5]">
          <img
            src={WRAP_REF_IMAGE}
            alt={tr('Curated wrapping papers at Giftiq', 'Giftiq-এর বাছাইকৃত র‍্যাপিং পেপার')}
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
            {tr('Honest component pricing', 'স্বচ্ছ ও ন্যায্য মূল্য')}
          </h2>
          <p className="mt-2 text-sm text-[#6F6561] leading-relaxed">
            {tr(
              'Every chocolate size, ribbon finish, box board, and card design displays its exact price in Bangladeshi Taka with zero surprise bundle markups.',
              'প্রতিটি চকলেট, রিবন, বক্স ও কার্ডের সঠিক মূল্য বাংলাদেশি টাকায় পরিষ্কারভাবে দেখানো হয় — কোনো গোপন চার্জ নেই।'
            )}
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold text-[#231F20]">
            {tr('Assembled by hand', 'হাতে সাজানো যত্ন')}
          </h2>
          <p className="mt-2 text-sm text-[#6F6561] leading-relaxed">
            {tr(
              'Our studio packers line every box with tissue and filler, tie bows by hand, seal envelopes with wax medallions, and double-check every card message.',
              'আমাদের স্টুডিও টিম প্রতিটি বক্স টিস্যু ও ফিলারে সাজিয়ে, হাতে বো বেঁধে, সিল করে এবং মেসেজ কার্ড মিলিয়ে প্রস্তুত করে।'
            )}
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold text-[#231F20]">
            {tr('Nationwide delivery', 'সারাদেশে ডেলিভারি')}
          </h2>
          <p className="mt-2 text-sm text-[#6F6561] leading-relaxed">
            {tr(
              'Carefully cushioned outer dispatch boxes protect chocolates and ceramics from our Banani studio straight to recipients across Bangladesh.',
              'বনানী স্টুডিও থেকে সুরক্ষিত প্যাকেজিংয়ে চকলেট ও উপহার পৌঁছে দেওয়া হয় বাংলাদেশের যেকোনো প্রান্তে।'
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
  const { catalog, notify } = useStore();
  const { tr } = useLanguage();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.submitContact(form);
      setSentMessage(res.message);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
      notify(tr('Inquiry sent to our gifting team.', 'আপনার বার্তা আমাদের টিমের কাছে পাঠানো হয়েছে।'), 'success');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : tr('Unable to send message.', 'বার্তা পাঠানো যায়নি।'),
        'error'
      );
    } finally {
      setSending(false);
    }
  };

  const s = catalog?.settings;
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-xl mb-10">
        <p className="text-xs font-medium uppercase tracking-wider text-[#8A756E]">
          {tr('Get in Touch', 'যোগাযোগ করুন')}
        </p>
        <h1 className="mt-1 font-display text-2xl min-[400px]:text-3xl sm:text-4xl font-semibold text-[#231F20]">
          {tr('Contact Us', 'আমাদের সাথে যোগাযোগ')}
        </h1>
        <p className="mt-2 text-sm text-[#6F6561]">
          {tr(
            'Planning corporate gift boxes, wedding favors, or a custom delivery request? Send us a note.',
            'কর্পোরেট গিফট বক্স, বিয়ের উপহার বা বিশেষ ডেলিভারির অনুরোধের জন্য আমাদের একটি বার্তা পাঠান।'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#B86B77] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#231F20]">
                {tr('Atelier Studio', 'স্টুডিও ঠিকানা')}
              </p>
              <p className="text-sm text-[#6F6561]">{s?.address}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-[#B86B77] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#231F20]">
                {tr('Phone & WhatsApp', 'ফোন ও হোয়াটসঅ্যাপ')}
              </p>
              <p className="text-sm text-[#6F6561] tabular-nums">{s?.contactPhone}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#B86B77] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#231F20]">{tr('Email', 'ইমেইল')}</p>
              <p className="text-sm text-[#6F6561]">{s?.contactEmail}</p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#E7DDD5] rounded-2xl p-6 sm:p-8 space-y-4"
        >
          {sentMessage && (
            <div className="p-3.5 rounded-lg bg-[#F0F7F2] border border-[#C3DEC9] text-sm text-[#234E2E]">
              {sentMessage}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5A514D] mb-1">
                {tr('Full Name *', 'পুরো নাম *')}
              </label>
              <Input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="py-2.5"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A514D] mb-1">
                {tr('Email *', 'ইমেইল *')}
              </label>
              <Input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="py-2.5"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5A514D] mb-1">
                {tr('Phone', 'ফোন')}
              </label>
              <Input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="py-2.5"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A514D] mb-1">
                {tr('Subject', 'বিষয়')}
              </label>
              <Input
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="py-2.5"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A514D] mb-1">
              {tr('Message *', 'বার্তা *')}
            </label>
            <Textarea
              required
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>
          <Button type="submit" variant="dark" size="lg" disabled={sending}>
            {sending ? tr('Sending…', 'পাঠানো হচ্ছে…') : tr('Send Message', 'বার্তা পাঠান')}
          </Button>
        </form>
      </div>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    qEn: 'How do I build a custom gift box?',
    qBn: 'আমি কীভাবে কাস্টম গিফট বক্স সাজাবো?',
    aEn: 'Open the Gift Box Builder and follow Steps 01 through 08. Start by picking your required box size, then choose wrapping paper, ribbon and bow, add chocolates or accessories, write a message card, and add packaging extras. Your live total updates automatically.',
    aBn: 'গিফট বক্স বিল্ডার খুলে ধাপ ০১ থেকে ০৮ অনুসরণ করুন। প্রথমে আপনার পছন্দের বক্স সাইজ বেছে নিন, তারপর র‍্যাপিং পেপার, রিবন ও বো, চকলেট বা উপহার যোগ করুন, মেসেজ কার্ড লিখুন এবং প্যাকেজিং এক্সট্রা দিন। মোট মূল্য স্বয়ংক্রিয়ভাবে আপডেট হবে।',
  },
  {
    qEn: 'How long does delivery take inside and outside Dhaka?',
    qBn: 'ঢাকার ভেতরে ও বাইরে ডেলিভারি হতে কতদিন লাগে?',
    aEn: 'Inside Dhaka delivery typically takes 1–2 business days. Outside Dhaka delivery across all 64 districts takes 3–5 business days via courier inside protective outer cartons.',
    aBn: 'ঢাকার ভেতরে সাধারণত ১–২ কর্মদিবস লাগে। ঢাকার বাইরে ৬৪টি জেলায় সুরক্ষিত কার্টনে কুরিয়ারের মাধ্যমে ৩–৫ কর্মদিবসের মধ্যে পৌঁছে দেওয়া হয়।',
  },
  {
    qEn: 'Which payment methods do you accept?',
    qBn: 'আপনারা কোন কোন পেমেন্ট মাধ্যম গ্রহণ করেন?',
    aEn: 'We currently accept Cash on Delivery (COD) only. Pay when your order is delivered.',
    aBn: 'আমরা বর্তমানে শুধু ক্যাশ অন ডেলিভারি (COD) গ্রহণ করি। অর্ডার পৌঁছালে মূল্য পরিশোধ করুন।',
  },
  {
    qEn: 'Can I remove or swap items in my gift box before ordering?',
    qBn: 'অর্ডার করার আগে কি বক্সের পণ্য বদলাতে বা সরাতে পারবো?',
    aEn: 'Yes. Every item added in Steps 04–06 & 08 can be adjusted or removed directly from the product grid or inside the sticky live order summary panel without losing your other selections.',
    aBn: 'হ্যাঁ। ধাপ ০৪–০৬ ও ০৮-এ যোগ করা প্রতিটি পণ্য অন্য কোনো পছন্দ না হারিয়েই সরাসরি প্রোডাক্ট গ্রিড বা অর্ডার সামারি প্যানেল থেকে পরিবর্তন বা বাদ দিতে পারবেন।',
  },
  {
    qEn: 'Do you include a price tag inside the gift box?',
    qBn: 'গিফট বক্সের ভেতরে কি দামের ট্যাগ থাকে?',
    aEn: 'Never. All orders are dispatched as gifts with zero prices printed inside the box or on the recipient card.',
    aBn: 'কখনোই না। প্রতিটি অর্ডার উপহার হিসেবে পাঠানো হয় — বক্সের ভেতরে বা কার্ডে কোনো মূল্য লেখা থাকে না।',
  },
  {
    qEn: 'Is the message card free?',
    qBn: 'মেসেজ কার্ড কি বিনামূল্যে পাওয়া যায়?',
    aEn: 'Minimal White and Thank You cards are complimentary. Premium illustrated cards and Custom Photo cards are priced clearly inside Step 07.',
    aBn: 'মিনিমাল সাদা ও থ্যাংক ইউ কার্ড সম্পূর্ণ ফ্রি। প্রিমিয়াম ডিজাইন ও কাস্টম ফটো কার্ডের মূল্য ধাপ ০৭-এ স্পষ্টভাবে দেখানো আছে।',
  },
];

export function FaqSection() {
  const { tr } = useLanguage();
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  return (
    <section id="faq" className="scroll-mt-24 pt-10 border-t border-[#E7DDD5]">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <p className="text-xs font-medium uppercase tracking-wider text-[#8A756E]">
            {tr('Questions', 'প্রশ্নোত্তর')}
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#231F20]">
            {tr('Frequently Asked Questions', 'সাধারণ জিজ্ঞাসা')}
          </h2>
        </div>

        <div className="divide-y divide-[#E7DDD5] border-y border-[#E7DDD5]">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <div key={item.qEn}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  aria-expanded={open}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-medium text-[#231F20]">{tr(item.qEn, item.qBn)}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#6F6561] shrink-0 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <p className="pb-5 text-sm text-[#6F6561] leading-relaxed">
                    {tr(item.aEn, item.aBn)}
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

export function FaqView() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <FaqSection />
    </div>
  );
}
