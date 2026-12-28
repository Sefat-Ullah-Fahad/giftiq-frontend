'use client';

import React, { memo } from 'react';
import { ArrowRight, Gift, Heart, Layers, Ribbon } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button, SectionHeader } from '@/components/ui';

export const CraftStepsSection = memo(function CraftStepsSection() {
  const { navigate } = useStore();
  const { tr, num } = useLanguage();

  const steps = [
    {
      icon: Gift,
      num: "01",
      title: tr("Choose a box", "বক্স বেছে নিন"),
      desc: tr(
        "Each box shows its size and price. Pick one that fits what you want to put inside.",
        "প্রতিটি বক্সের সাইজ আর দাম দেওয়া আছে। ভেতরে যা দিতে চান, সেই অনুযায়ী বক্স বেছে নিন।"
      ),
    },
    {
      icon: Layers,
      num: "02",
      title: tr("Wrap it", "র‍্যাপিং করুন"),
      desc: tr(
        "Choose the wrapping paper, ribbon, ribbon colour and bow. The preview changes with every choice.",
        "র‍্যাপিং পেপার, রিবন, রিবনের রঙ আর বো বেছে নিন। প্রতিটি পছন্দের সাথে প্রিভিউ বদলে যাবে।"
      ),
    },
    {
      icon: Ribbon,
      num: "03",
      title: tr("Add gifts", "উপহার যোগ করুন"),
      desc: tr(
        "Add items from the gift list. The builder shows how much space is left in your box.",
        "গিফট তালিকা থেকে পছন্দের জিনিস যোগ করুন। বক্সে আর কতটা জায়গা বাকি, বিল্ডার সেটা দেখিয়ে দেবে।"
      ),
    },
    {
      icon: Heart,
      num: "04",
      title: tr("Write a card and order", "কার্ড লিখে অর্ডার করুন"),
      desc: tr(
        "Write your message on a card, check the box once more and place the order. We deliver across Bangladesh.",
        "কার্ডে নিজের কথা লিখুন, বক্সটি আরেকবার দেখে নিয়ে অর্ডার করুন। আমরা সারা বাংলাদেশে ডেলিভারি দিই।"
      ),
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E7DDD5]">
      <SectionHeader
        as="h2"
        eyebrow={tr('How it works', 'কীভাবে কাজ করে')}
        title={tr(
          'Your gift box in four steps.',
          'চারটি ধাপে তৈরি আপনার গিফট বক্স।'
        )}
        className="mb-10 max-w-2xl"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {steps.map(({ icon: Icon, num: stepNum, title, desc }) => (
          <div key={stepNum} className="pt-6 border-t border-[#D8CBBF]">
            <div className="flex items-center justify-between text-[#8A756E] mb-4">
              <span className="font-mono text-xs">{num(stepNum)}.</span>
              <Icon className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h3 className="font-display text-xl font-semibold text-[#231F20]">{title}</h3>
            <p className="mt-2 text-sm text-[#6F6561] leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 sm:mt-12 rounded-2xl bg-[#F4EDE7] border border-[#E7DDD5] p-5 sm:p-8 md:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 sm:gap-6">
        <div className="min-w-0">
          <h3 className="font-display text-xl sm:text-3xl font-semibold text-[#231F20]">
            {tr(
              'Ready to start your box?',
              'বক্স সাজানো শুরু করবেন?'
            )}
          </h3>
          <p className="mt-2 text-sm text-[#6F6561]">
            {tr(
              'You see the total at every step. Payment is cash on delivery, so you pay only when the box reaches you.',
              'প্রতিটি ধাপে মোট দাম দেখতে পাবেন। পেমেন্ট ক্যাশ অন ডেলিভারি, তাই বক্স হাতে পাওয়ার পরই টাকা দেবেন।'
            )}
          </p>
        </div>
        <Button
          variant="dark"
          size="lg"
          onClick={() => navigate('builder', { step: 1 })}
          rightIcon={<ArrowRight className="w-4 h-4" />}
          className="w-full md:w-auto"
        >
          {tr('Open Gift Box Builder', 'গিফট বক্স বিল্ডার খুলুন')}
        </Button>
      </div>
    </section>
  );
});
