'use client';

import React, { useEffect, useState } from 'react';
import { CardDesign, MessageCardConfig } from '../types';
import { Heart, Sparkles, Camera } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function MessageCardPreview({
  design,
  config,
}: {
  design: CardDesign | undefined;
  config: MessageCardConfig;
}) {
  const { tr } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [design?.image]);

  const bg = design?.bgHex || '#FFFFFF';
  const border = design?.borderHex || '#E7DDD5';
  const defaultInk = design?.textHex || '#231F20';
  const ink = config.fontColor || defaultInk;

  const fontClass =
    config.fontFamily === 'serif'
      ? 'font-sans font-medium'
      : 'font-sans font-normal';

  const sizeClass =
    config.fontSize === 'sm'
      ? 'text-sm leading-[1.6]'
      : config.fontSize === 'lg'
      ? 'text-lg leading-[1.6]'
      : 'text-base leading-[1.6]';

  const alignClass =
    config.alignment === 'left'
      ? 'text-left'
      : config.alignment === 'right'
      ? 'text-right'
      : 'text-center';

  return (
    <div
      className="relative rounded-xl border p-8 sm:p-10 min-h-[260px] flex flex-col justify-between shadow-[0_14px_32px_-16px_rgba(35,31,32,0.18)] transition-colors overflow-hidden"
      style={{ backgroundColor: bg, borderColor: border, color: ink }}
    >
      {design?.image && !imgFailed && (
        <img
          src={design.image}
          alt={design.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20"
        />
      )}
      {/* Subtle inner stationery hairline */}
      <div
        className="pointer-events-none absolute inset-3 rounded-lg border opacity-45"
        style={{ borderColor: border }}
      />

      <div className={`relative z-10 ${alignClass}`}>
        <div className="mb-4 flex items-center justify-center opacity-70">
          {design?.motif === 'love' && <Heart className="w-4 h-4 fill-current" />}
          {design?.motif === 'birthday' && <Sparkles className="w-4 h-4" />}
          {design?.motif === 'photo' && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-dashed rounded text-xs opacity-80" style={{ borderColor: ink }}>
              <Camera className="w-3.5 h-3.5" />
              {tr('Photo card', 'ফটো কার্ড')}
            </div>
          )}
        </div>

        {config.toName && (
          <p className={`text-sm opacity-75 mb-3 ${fontClass}`}>
            {tr('To', 'প্রতি')}, {config.toName}
          </p>
        )}

        <p
          className={`${fontClass} ${sizeClass} whitespace-pre-wrap break-words min-h-[72px]`}
        >
          {config.message.trim() || tr('Your message will show here as you type.', 'লিখতে শুরু করলে আপনার মেসেজ এখানে দেখা যাবে।')}
        </p>
      </div>

      <div className={`relative z-10 pt-6 ${alignClass}`}>
        {config.fromName && (
          <p className="text-sm opacity-75">
            {tr('From', 'ইতি')}, {config.fromName}
          </p>
        )}
        <p className="mt-2 text-xs opacity-55">
          {design?.name || tr('No card design chosen yet', 'এখনো কোনো কার্ড ডিজাইন বাছাই করা হয়নি')}
        </p>
      </div>
    </div>
  );
}
