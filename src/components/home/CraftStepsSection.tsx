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
      num: '01',
      title: tr('Select your box', 'বক্স নির্বাচন করুন'),
      desc: tr(
        'Unique Kraft, White, and custom-sized gift boxes from compact jewelry boxes to grand hampers — priced transparently.',
        'ছোট জুয়েলারি বক্স থেকে বড় হ্যাম্পার পর্যন্ত ক্রাফট, সাদা ও কাস্টম সাইজের গিফট বক্স বেছে নিন — একদম ন্যায্য দামে।'
      ),
    },
    {
      icon: Layers,
      num: '02',
      title: tr('Wrap & finish', 'র‍্যাপিং ও রিবন'),
      desc: tr(
        'Wrap your box in 5 signature bow-and-heart papers, paired with satin, velvet, organza, or silk ribbons and hand-tied bows.',
        '৫টি সিগনেচার র‍্যাপিং পেপারের সাথে সাটিন, ভেলভেট, অর্গানজা বা সিল্ক রিবন ও হাতে বাঁধা বো মিলিয়ে নিন।'
      ),
    },
    {
      icon: Ribbon,
      num: '03',
      title: tr('Fill with favorites', 'পছন্দের উপহার যোগ করুন'),
      desc: tr(
        'Pick individual chocolates by size, earrings, wallets, beauty essentials, stationery, mugs, blooms, and party touches.',
        'সাইজ অনুযায়ী চকলেট, ইয়াররিং, ওয়ালেট, বিউটি প্রোডাক্ট, স্টেশনারি, মগ, ফুল ও পার্টি সাজসজ্জা বেছে নিন।'
      ),
    },
    {
      icon: Heart,
      num: '04',
      title: tr('Personalize & send', 'বার্তা লিখে পাঠিয়ে দিন'),
      desc: tr(
        'Preview a custom message card, add wax seals or crinkle filler, and schedule delivery anywhere in Bangladesh.',
        'কাস্টম মেসেজ কার্ডে আপনার মনের কথা লিখুন, ওয়াক্স সিল বা ফিলার যোগ করুন এবং বাংলাদেশের যেকোনো জায়গায় পাঠান।'
      ),
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E7DDD5]">
      <SectionHeader
        as="h2"
        eyebrow={tr('The Craft', 'কীভাবে সাজাবেন')}
        title={tr(
          'Eight thoughtful steps, one unforgettable reveal.',
          'আটটি সহজ ধাপে তৈরি হোক একটি স্মরণীয় উপহার।'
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
              'Ready to compose something personal?',
              'প্রিয়জনের জন্য দারুণ কিছু সাজাতে প্রস্তুত?'
            )}
          </h3>
          <p className="mt-2 text-sm text-[#6F6561]">
            {tr(
              'Every price updates live as you build. Pay with Cash on Delivery when your order arrives.',
              'বক্স সাজানোর সাথে সাথেই মোট দাম লাইভ দেখতে পাবেন। অর্ডার পৌঁছালে ক্যাশ অন ডেলিভারিতে মূল্য পরিশোধ করুন।'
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
