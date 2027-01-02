'use client';

import React, { useEffect, useState } from 'react';
import {
  BowStyle,
  BoxColorKey,
  GiftBoxItem,
  Product,
  RibbonColor,
  WrappingPaper,
} from '../types';
import { sanitizeCssUrl, sanitizeImageUrl } from '@/lib/safeUrl';
import { optimizedImage } from '@/lib/imageUrl';

/**
 * Generates crisp CSS background styles for every wrapping paper pattern
 * so both the selection grid and the live 2D gift box preview reflect
 * the exact paper texture & motif seamlessly.
 */
export function getWrappingPaperStyle(paper?: WrappingPaper | null): React.CSSProperties {
  if (!paper) {
    return { backgroundColor: '#F4EDE7' };
  }
  const safeBgUrl = sanitizeCssUrl(paper.image);
  if (safeBgUrl) {
    return {
      backgroundColor: paper.swatchPrimary,
      backgroundImage: safeBgUrl,
      backgroundSize: '180% auto',
      backgroundPosition: '76% 50%',
      backgroundRepeat: 'no-repeat',
    };
  }
  const p = paper.swatchPrimary;
  const s = paper.swatchSecondary;

  switch (paper.patternType) {
    case 'kraft-brown':
      return {
        backgroundColor: p,
        backgroundImage: `radial-gradient(rgba(92,62,38,0.08) 1px, transparent 0), linear-gradient(135deg, ${p}, ${s})`,
        backgroundSize: '12px 12px, 100% 100%',
      };
    case 'solid-pink':
      return {
        backgroundColor: p,
        backgroundImage: `linear-gradient(145deg, #F9DCE2 0%, ${p} 55%, ${s} 100%)`,
      };
    case 'floral':
      return {
        backgroundColor: p,
        backgroundImage: `radial-gradient(circle at 20% 25%, ${s} 0 4px, transparent 5px), radial-gradient(circle at 75% 30%, #D99AA4 0 5px, transparent 6px), radial-gradient(circle at 45% 75%, ${s} 0 4px, transparent 5px), radial-gradient(circle at 80% 80%, #92A88B 0 3px, transparent 4px), radial-gradient(circle at 18% 72%, #92A88B 0 3px, transparent 4px)`,
        backgroundSize: '56px 56px',
      };
    case 'red-heart':
      return {
        backgroundColor: p,
        backgroundImage: `radial-gradient(circle at 25% 30%, ${s} 0 3px, transparent 3.5px), radial-gradient(circle at 31% 30%, ${s} 0 3px, transparent 3.5px), radial-gradient(circle at 72% 72%, ${s} 0 2.5px, transparent 3px), radial-gradient(circle at 77% 72%, ${s} 0 2.5px, transparent 3px)`,
        backgroundSize: '44px 44px',
      };
    case 'luxury-gold':
      return {
        backgroundColor: p,
        backgroundImage: `linear-gradient(125deg, #EBD59E 0%, ${p} 38%, #F3E2B6 55%, ${s} 100%)`,
      };
    case 'silver-metallic':
      return {
        backgroundColor: p,
        backgroundImage: `linear-gradient(125deg, #F0F3F6 0%, ${p} 38%, #FFFFFF 55%, ${s} 100%)`,
      };
    case 'white-minimal':
      return {
        backgroundColor: '#FFFFFF',
        backgroundImage: `linear-gradient(to right, rgba(35,31,32,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(35,31,32,0.03) 1px, transparent 1px)`,
        backgroundSize: '18px 18px',
      };
    case 'black-luxury':
      return {
        backgroundColor: p,
        backgroundImage: `linear-gradient(135deg, #322D2F 0%, ${p} 55%, #161314 100%)`,
      };
    case 'birthday':
      return {
        backgroundColor: p,
        backgroundImage: `radial-gradient(circle at 15% 20%, ${s} 0 2.5px, transparent 3px), radial-gradient(circle at 60% 15%, #D4AE6A 0 2px, transparent 2.5px), radial-gradient(circle at 80% 60%, #7BA7BC 0 2px, transparent 2.5px), radial-gradient(circle at 30% 75%, #D4AE6A 0 2.5px, transparent 3px), radial-gradient(circle at 50% 45%, ${s} 0 2px, transparent 2.5px)`,
        backgroundSize: '52px 52px',
      };
    case 'anniversary':
      return {
        backgroundColor: p,
        backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 14px, rgba(212,176,106,0.28) 14px, rgba(212,176,106,0.28) 15px), repeating-linear-gradient(-45deg, transparent, transparent 14px, rgba(212,176,106,0.28) 14px, rgba(212,176,106,0.28) 15px)`,
      };
    case 'holiday':
      return {
        backgroundColor: p,
        backgroundImage: `repeating-linear-gradient(0deg, rgba(178,58,58,0.45) 0 3px, transparent 3px 20px), repeating-linear-gradient(90deg, rgba(178,58,58,0.45) 0 3px, transparent 3px 20px), repeating-linear-gradient(0deg, transparent 0 11px, rgba(212,176,106,0.38) 11px 12px, transparent 12px 20px)`,
      };
    case 'cartoon':
      return {
        backgroundColor: p,
        backgroundImage: `radial-gradient(circle at 24% 30%, #FFFFFF 0 7px, transparent 8px), radial-gradient(circle at 32% 30%, #FFFFFF 0 5px, transparent 6px), radial-gradient(circle at 72% 72%, ${s} 0 4px, transparent 5px), radial-gradient(circle at 72% 24%, #E6C16C 0 2.5px, transparent 3px)`,
        backgroundSize: '60px 60px',
      };
    case 'polka-dot':
      return {
        backgroundColor: p,
        backgroundImage: `radial-gradient(${s} 2.6px, transparent 2.8px), radial-gradient(${s} 2.6px, transparent 2.8px)`,
        backgroundSize: '28px 28px',
        backgroundPosition: '0 0, 14px 14px',
      };
    case 'marble':
      return {
        backgroundColor: p,
        backgroundImage: `linear-gradient(118deg, transparent 35%, rgba(182,158,148,0.35) 48%, transparent 51%), linear-gradient(32deg, transparent 55%, rgba(199,182,175,0.28) 64%, transparent 67%), linear-gradient(160deg, #FAF8F6, ${p})`,
      };
    case 'luxury-printed':
      return {
        backgroundColor: s,
        backgroundImage: `conic-gradient(from 45deg at 50% 50%, ${p} 0deg 90deg, ${s} 90deg 180deg, ${p} 180deg 270deg, ${s} 270deg 360deg)`,
        backgroundSize: '28px 28px',
      };
    default:
      return { backgroundColor: p };
  }
}

export function getBoxColors(colorKey?: BoxColorKey | null) {
  switch (colorKey) {
    case 'white':
      return { body: '#F8F6F3', lid: '#FFFFFF', side: '#E8E2DC', inner: '#EFEAE4', ink: '#231F20', stroke: '#D9D0C7' };
    case 'black':
      return { body: '#242022', lid: '#2E292B', side: '#191617', inner: '#353032', ink: '#F7F3EE', stroke: '#4A4346' };
    case 'pink':
      return { body: '#ECC0C9', lid: '#F4CFD7', side: '#DCAAB4', inner: '#F8DFE4', ink: '#3F272C', stroke: '#D4A1AC' };
    case 'premium':
      return { body: '#312628', lid: '#3D2F32', side: '#231B1C', inner: '#C9A255', ink: '#F4E5CA', stroke: '#C9A255' };
    case 'kraft':
    default:
      return { body: '#CFA06A', lid: '#DCAC75', side: '#B3834E', inner: '#E2BD91', ink: '#3E2A15', stroke: '#A47542' };
  }
}

/**
 * Studio-rendered isometric box visual matching the selected color and proportions
 * (square, rectangular, flat hamper, or long box).
 */
export function BoxVisual({ box, className = 'w-full h-36' }: { box: GiftBoxItem; className?: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [box.image]);

  const c = getBoxColors(box.colorKey);
  const isLong = box.isLongBox;
  const isFlat = box.shortDimensions.endsWith('/2') || box.shortDimensions.endsWith('/1.5');
  const heightPx = isLong ? 42 : isFlat ? 36 : 52;
  const widthPx = isLong ? 128 : 96;
  const photoSrc = sanitizeImageUrl(box.image) || '/assets/aistudio/image_33fbcc20.png';

  return (
    <div className={`relative flex items-center justify-center rounded-lg bg-[#F5EFEA] overflow-hidden ${className}`}>
      {photoSrc && !imgFailed ? (
        <>
          <img
            src={optimizedImage(photoSrc, 500)}
            alt={`${box.name} ${box.dimensions}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover opacity-95 transition-transform duration-300 group-hover:scale-105"
            style={{ objectPosition: box.imagePosition || 'center' }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <span className="absolute bottom-2 left-2.5 text-[0.6875rem] font-mono font-medium text-white tracking-tight">
            {box.shortDimensions} in
          </span>
        </>
      ) : (
        <svg viewBox="0 0 180 120" className="w-full h-full p-2" role="img" aria-label={box.name}>
          {/* Ground shadow */}
          <ellipse cx="90" cy="96" rx={widthPx * 0.52} ry="10" fill="rgba(35,31,32,0.12)" />
          <g transform={`translate(${90 - widthPx / 2}, ${92 - heightPx - 16})`}>
            {/* Front face */}
            <rect x="0" y="18" width={widthPx} height={heightPx} rx="2" fill={c.body} stroke={c.stroke} strokeWidth="1" />
            {/* Lid overhang */}
            <rect x="-3" y="12" width={widthPx + 6} height="13" rx="2" fill={c.lid} stroke={c.stroke} strokeWidth="1" />
            {/* Top perspective bevel */}
            <polygon
              points={`-3,12 16,0 ${widthPx + 22},0 ${widthPx + 3},12`}
              fill={c.inner}
              stroke={c.stroke}
              strokeWidth="1"
            />
            {/* Right perspective side */}
            <polygon
              points={`${widthPx + 3},12 ${widthPx + 22},0 ${widthPx + 22},${heightPx + 2} ${widthPx}, ${heightPx + 18} ${widthPx},25 ${widthPx + 3},25`}
              fill={c.side}
              stroke={c.stroke}
              strokeWidth="1"
            />
            {/* Subtle foil band on premium box */}
            {box.colorKey === 'premium' && (
              <rect x="0" y="25" width={widthPx} height="2.5" fill="#D4AE6A" opacity="0.85" />
            )}
            {/* Dimension label printed cleanly on front */}
            <text
              x={widthPx / 2}
              y={18 + heightPx / 2 + 5}
              textAnchor="middle"
              fill={c.ink}
              fontSize="11"
              fontFamily="Inter, sans-serif"
              fontWeight="600"
              opacity="0.85"
            >
              {box.shortDimensions}
            </text>
          </g>
        </svg>
      )}
    </div>
  );
}

/**
 * Hand-crafted SVG bow glyph that adapts instantly to any selected color and style.
 */
export function BowSvg({
  color,
  styleKey = 'classic',
  className = 'w-24 h-16',
}: {
  color: RibbonColor | null | undefined;
  styleKey?: BowStyle['styleKey'];
  className?: string;
}) {
  const fill = color?.hex || '#D8C2B8';
  const sheen = color?.sheenHex || '#EEE0D9';
  const stroke = 'rgba(35,31,32,0.16)';
  const gradId = `bow-grad-${(color?.id || 'def').replace(/[^a-z0-9]/gi, '')}-${styleKey}`;
  const isDouble = styleKey === 'double' || styleKey === 'luxury-large';
  const isLuxury = styleKey === 'luxury-large';
  const isMinimal = styleKey === 'minimal';
  const isButterfly = styleKey === 'butterfly';

  return (
    <svg viewBox="0 0 160 100" className={className} role="img" aria-label={color?.name || 'Satin bow'}>
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={sheen} />
          <stop offset="50%" stopColor={fill} />
          <stop offset="100%" stopColor={fill} />
        </linearGradient>
      </defs>
      {/* Tails */}
      {!isMinimal && (
        <>
          <path
            d={
              isButterfly
                ? 'M76 50 Q58 72 42 94 L56 88 L60 96 Q70 72 80 54 Z'
                : 'M74 48 L48 92 L62 84 L68 95 L80 52 Z'
            }
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth="0.9"
          />
          <path
            d={
              isButterfly
                ? 'M84 50 Q102 72 118 94 L104 88 L100 96 Q90 72 80 54 Z'
                : 'M86 48 L112 92 L98 84 L92 95 L80 52 Z'
            }
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth="0.9"
          />
        </>
      )}
      {/* Back secondary loops for Double / Luxury */}
      {isDouble && (
        <>
          <path
            d={isLuxury ? 'M78 44 C48 4 8 10 14 44 C18 66 56 58 78 48 Z' : 'M78 44 C52 12 22 18 26 44 C30 60 58 54 78 48 Z'}
            fill={fill}
            stroke={stroke}
            strokeWidth="0.9"
            opacity="0.92"
          />
          <path
            d={isLuxury ? 'M82 44 C112 4 152 10 146 44 C142 66 104 58 82 48 Z' : 'M82 44 C108 12 138 18 134 44 C130 60 102 54 82 48 Z'}
            fill={fill}
            stroke={stroke}
            strokeWidth="0.9"
            opacity="0.92"
          />
        </>
      )}
      {/* Primary loops */}
      <path
        d={
          isMinimal
            ? 'M78 48 C62 32 42 36 46 50 C50 62 66 56 78 50 Z'
            : isButterfly
            ? 'M78 46 C50 16 18 28 24 50 C30 70 62 56 78 48 Z'
            : 'M78 45 C48 18 24 28 28 48 C32 64 58 56 78 49 Z'
        }
        fill={`url(#${gradId})`}
        stroke={stroke}
        strokeWidth="1"
      />
      <path
        d={
          isMinimal
            ? 'M82 48 C98 32 118 36 114 50 C110 62 94 56 82 50 Z'
            : isButterfly
            ? 'M82 46 C110 16 142 28 136 50 C130 70 98 56 82 48 Z'
            : 'M82 45 C112 18 136 28 132 48 C128 64 102 56 82 49 Z'
        }
        fill={`url(#${gradId})`}
        stroke={stroke}
        strokeWidth="1"
      />
      {/* Loop inner shadow folds */}
      <path d="M74 47 Q56 42 40 46" fill="none" stroke="rgba(0,0,0,0.14)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M86 47 Q104 42 120 46" fill="none" stroke="rgba(0,0,0,0.14)" strokeWidth="1.2" strokeLinecap="round" />
      {/* Center knot */}
      <rect x="71" y="38" width="18" height="19" rx="5" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1" />
    </svg>
  );
}

/**
 * Clean studio SVG artwork for every gift product category so all 110+ products
 * render cohesive, realistic boutique thumbnails with zero broken image frames.
 */
export function ProductArtwork({
  product,
  className = 'w-full h-full',
  fit = 'cover',
}: {
  product: Pick<Product, 'name' | 'visualKey' | 'accentColor' | 'secondaryColor' | 'image' | 'brand'>;
  className?: string;
  /** 'contain' shows the whole photo (packshots); 'cover' fills the frame. */
  fit?: 'cover' | 'contain';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [product.image]);

  const safeProductImage = sanitizeImageUrl(product.image);
  if (safeProductImage && !imgFailed) {
    return (
      <img
        src={optimizedImage(safeProductImage, 600)}
        alt={product.name}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className={`${fit === 'contain' ? 'object-contain p-3 sm:p-4' : 'object-cover'} ${className}`}
      />
    );
  }

  const a = product.accentColor || '#C98A95';
  const s = product.secondaryColor || '#F4EDE7';
  const shortLabel = (product.brand || product.name.split(' ')[0] || '').slice(0, 10);

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 35%, #FFFFFF 0%, #F6EFEA 72%, #ECE2D9 100%)`,
      }}
    >
      <svg viewBox="0 0 160 120" className="w-[82%] h-[82%]" role="img" aria-label={product.name}>
        <ellipse cx="80" cy="102" rx="44" ry="7" fill="rgba(35,31,32,0.08)" />

        {product.visualKey === 'chocolate-bar' && (
          <g transform="rotate(-8 80 60)">
            <rect x="30" y="34" width="100" height="50" rx="5" fill={a} />
            <rect x="30" y="34" width="24" height="50" rx="4" fill="#4A2E20" />
            <rect x="35" y="40" width="6" height="16" rx="1" fill="#633E2B" />
            <rect x="44" y="40" width="6" height="16" rx="1" fill="#633E2B" />
            <rect x="35" y="61" width="6" height="16" rx="1" fill="#633E2B" />
            <rect x="44" y="61" width="6" height="16" rx="1" fill="#633E2B" />
            <rect x="54" y="34" width="76" height="50" rx="4" fill={a} />
            <rect x="58" y="38" width="68" height="42" rx="2" fill="none" stroke={s} strokeOpacity="0.65" strokeWidth="1" />
            <text x="92" y="63" textAnchor="middle" fill={s} fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">
              {shortLabel}
            </text>
          </g>
        )}

        {product.visualKey === 'wafer-bar' && (
          <g transform="rotate(6 80 60)">
            <rect x="32" y="42" width="96" height="36" rx="4" fill={a} />
            <rect x="44" y="47" width="72" height="26" rx="3" fill={s} />
            <text x="80" y="64" textAnchor="middle" fill={a} fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
              {shortLabel}
            </text>
          </g>
        )}

        {product.visualKey === 'triangle-bar' && (
          <g>
            <polygon points="32,84 56,34 80,84" fill={a} />
            <polygon points="56,84 80,34 104,84" fill="#E3BC5E" />
            <polygon points="80,84 104,34 128,84" fill={a} />
            <line x1="36" y1="74" x2="124" y2="74" stroke={s} strokeWidth="3" />
          </g>
        )}

        {product.visualKey === 'truffle-gold' && (
          <g>
            <rect x="38" y="72" width="84" height="24" rx="4" fill={s} />
            <circle cx="58" cy="60" r="16" fill={a} />
            <circle cx="102" cy="60" r="16" fill={a} />
            <circle cx="80" cy="48" r="18" fill="#DFBB63" stroke={a} strokeWidth="1.5" />
            <path d="M68 42 Q80 34 92 42" fill="none" stroke="#FFF4CE" strokeWidth="2" opacity="0.7" />
            <ellipse cx="80" cy="36" rx="9" ry="4" fill="#FFFFFF" stroke="#D4B06A" strokeWidth="1" />
          </g>
        )}

        {product.visualKey === 'egg-treat' && (
          <g>
            <ellipse cx="80" cy="60" rx="28" ry="36" fill={s} stroke="#DDD3CB" strokeWidth="1" />
            <path d="M52 60 A28 36 0 0 0 108 60 Z" fill={a} />
            <ellipse cx="80" cy="54" rx="18" ry="8" fill="#FFF7F2" opacity="0.8" />
            <text x="80" y="78" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">Kinder</text>
          </g>
        )}

        {product.visualKey === 'candy-pack' && (
          <g>
            <rect x="46" y="28" width="68" height="66" rx="8" fill={a} />
            <rect x="52" y="38" width="56" height="44" rx="4" fill={s} opacity="0.9" />
            <circle cx="68" cy="54" r="6" fill={a} />
            <circle cx="88" cy="66" r="7" fill="#E39D5D" />
            <circle cx="84" cy="49" r="5" fill="#C97B86" />
          </g>
        )}

        {product.visualKey === 'lollipop' && (
          <g>
            <rect x="78" y="64" width="4" height="36" rx="2" fill="#E8DDD3" />
            <circle cx="80" cy="44" r="24" fill={a} />
            <path d="M80 44 m-4 0 a4 4 0 1 0 8 0 a8 8 0 1 0 -16 0 a13 13 0 1 0 26 0" fill="none" stroke={s} strokeWidth="3.5" strokeLinecap="round" />
          </g>
        )}

        {product.visualKey === 'cookie-box' && (
          <g>
            <circle cx="66" cy="64" r="22" fill={s} stroke="#D5B285" strokeWidth="1" />
            <circle cx="94" cy="56" r="22" fill="#DFBE92" stroke="#C59F6E" strokeWidth="1" />
            <circle cx="86" cy="48" r="3" fill={a} />
            <circle cx="102" cy="56" r="2.5" fill={a} />
            <circle cx="92" cy="66" r="3" fill={a} />
            <circle cx="60" cy="58" r="2.8" fill={a} />
            <circle cx="72" cy="70" r="2.5" fill={a} />
          </g>
        )}

        {product.visualKey === 'earrings' && (
          <g>
            <rect x="44" y="24" width="72" height="72" rx="4" fill="#FFFFFF" stroke="#E7DDD5" strokeWidth="1.2" />
            <circle cx="66" cy="46" r="4" fill="#C9A255" />
            <circle cx="66" cy="64" r="10" fill={a} stroke="#D4AE6A" strokeWidth="1.5" />
            <circle cx="94" cy="46" r="4" fill="#C9A255" />
            <circle cx="94" cy="64" r="10" fill={a} stroke="#D4AE6A" strokeWidth="1.5" />
            <circle cx="63" cy="60" r="3" fill="#FFFFFF" opacity="0.65" />
            <circle cx="91" cy="60" r="3" fill="#FFFFFF" opacity="0.65" />
          </g>
        )}

        {(product.visualKey === 'jewelry-necklace' || product.visualKey === 'jewelry-set') && (
          <g>
            <path d="M50 28 Q80 86 110 28" fill="none" stroke={a} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="80" cy="66" r="10" fill={s} stroke={a} strokeWidth="2" />
            <circle cx="77" cy="63" r="2.5" fill="#FFFFFF" opacity="0.8" />
            {product.visualKey === 'jewelry-set' && (
              <>
                <circle cx="54" cy="80" r="5" fill={a} />
                <circle cx="106" cy="80" r="5" fill={a} />
              </>
            )}
          </g>
        )}

        {(product.visualKey === 'jewelry-bracelet' || product.visualKey === 'jewelry-ring') && (
          <g>
            <ellipse cx="80" cy="60" rx={product.visualKey === 'jewelry-ring' ? 22 : 34} ry={product.visualKey === 'jewelry-ring' ? 20 : 28} fill="none" stroke={a} strokeWidth="5" />
            <circle cx="80" cy={product.visualKey === 'jewelry-ring' ? 38 : 32} r="7" fill={s} stroke={a} strokeWidth="1.5" />
          </g>
        )}

        {(product.visualKey === 'wallet' || product.visualKey === 'purse') && (
          <g>
            {product.visualKey === 'purse' && (
              <path d="M62 46 C62 24 98 24 98 46" fill="none" stroke={s} strokeWidth="3" />
            )}
            <rect x="42" y="42" width="76" height="50" rx="8" fill={a} />
            <path d="M42 52 Q80 72 118 52" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
            <circle cx="80" cy="63" r="4.5" fill={s} />
          </g>
        )}

        {product.visualKey === 'cap' && (
          <g>
            <path d="M36 68 C36 36 56 26 80 26 C104 26 118 40 120 68 Z" fill={a} />
            <path d="M80 26 C68 38 64 52 64 68" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
            <path d="M80 26 C92 38 96 52 96 68" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
            <circle cx="80" cy="25" r="3" fill={s} />
            <path d="M36 68 L120 68 C134 68 142 74 138 80 C124 84 98 80 76 76 L38 74 Z" fill={a} stroke={s} strokeWidth="1.2" />
            <path d="M42 70 L130 74" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" strokeDasharray="3 2" />
          </g>
        )}

        {product.visualKey === 'watch' && (
          <g>
            <rect x="69" y="18" width="22" height="84" rx="4" fill={a} opacity="0.85" />
            <circle cx="80" cy="60" r="24" fill={s} stroke={a} strokeWidth="4" />
            <line x1="80" y1="60" x2="80" y2="45" stroke="#231F20" strokeWidth="2" strokeLinecap="round" />
            <line x1="80" y1="60" x2="92" y2="62" stroke="#231F20" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="80" cy="60" r="2.2" fill={a} />
          </g>
        )}

        {product.visualKey === 'sunglasses' && (
          <g>
            <ellipse cx="56" cy="60" rx="22" ry="15" fill={a} stroke={s} strokeWidth="2.5" />
            <ellipse cx="104" cy="60" rx="22" ry="15" fill={a} stroke={s} strokeWidth="2.5" />
            <path d="M77 56 Q80 50 83 56" fill="none" stroke={s} strokeWidth="3" />
            <line x1="44" y1="54" x2="58" y2="54" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {(product.visualKey === 'hair-clip' || product.visualKey === 'scrunchie') && (
          <g>
            {product.visualKey === 'scrunchie' ? (
              <circle cx="80" cy="60" r="26" fill="none" stroke={a} strokeWidth="16" strokeDasharray="11 3" />
            ) : (
              <g transform="rotate(-12 80 60)">
                <rect x="42" y="48" width="76" height="22" rx="11" fill={a} stroke={s} strokeWidth="2" />
                <circle cx="56" cy="59" r="6" fill="#FFFFFF" opacity="0.85" />
                <circle cx="72" cy="59" r="6" fill="#FFFFFF" opacity="0.85" />
                <circle cx="88" cy="59" r="6" fill="#FFFFFF" opacity="0.85" />
                <circle cx="104" cy="59" r="6" fill="#FFFFFF" opacity="0.85" />
              </g>
            )}
          </g>
        )}

        {product.visualKey === 'perfume' && (
          <g>
            <rect x="68" y="22" width="24" height="14" rx="2" fill={s} />
            <rect x="74" y="36" width="12" height="8" fill="#B5A18F" />
            <rect x="52" y="44" width="56" height="52" rx="10" fill={a} fillOpacity="0.82" stroke={s} strokeWidth="1.5" />
            <rect x="62" y="58" width="36" height="22" rx="2" fill="#FFFFFF" fillOpacity="0.92" />
            <line x1="68" y1="67" x2="92" y2="67" stroke="#231F20" strokeWidth="1.2" opacity="0.5" />
            <line x1="72" y1="73" x2="88" y2="73" stroke="#231F20" strokeWidth="1" opacity="0.35" />
          </g>
        )}

        {(product.visualKey === 'lipstick' || product.visualKey === 'beauty-tube' || product.visualKey === 'nail-polish') && (
          <g>
            {product.visualKey === 'lipstick' && (
              <>
                <rect x="64" y="58" width="32" height="40" rx="2" fill={s} />
                <rect x="67" y="46" width="26" height="14" fill="#D4AE6A" />
                <path d="M70 46 L70 30 Q80 20 90 34 L90 46 Z" fill={a} />
              </>
            )}
            {product.visualKey === 'beauty-tube' && (
              <>
                <path d="M62 24 L98 24 L92 84 L68 84 Z" fill={a} rx="4" />
                <rect x="70" y="84" width="20" height="14" rx="2" fill={s} stroke="#D9CEC5" strokeWidth="1" />
                <rect x="69" y="44" width="22" height="24" rx="2" fill="#FFFFFF" opacity="0.85" />
              </>
            )}
            {product.visualKey === 'nail-polish' && (
              <>
                <rect x="72" y="22" width="16" height="28" rx="2" fill="#231F20" />
                <rect x="58" y="50" width="44" height="46" rx="8" fill={a} stroke="#FFFFFF" strokeWidth="2" />
              </>
            )}
          </g>
        )}

        {(product.visualKey === 'beauty-pouch' || product.visualKey === 'beauty-jar' || product.visualKey === 'beauty-set') && (
          <g>
            {product.visualKey === 'beauty-jar' ? (
              <>
                <rect x="54" y="50" width="52" height="40" rx="10" fill={a} />
                <rect x="50" y="40" width="60" height="16" rx="4" fill={s} />
              </>
            ) : (
              <>
                <rect x="46" y="24" width="68" height="72" rx="6" fill={a} stroke={s} strokeWidth="1.5" />
                <circle cx="80" cy="54" r="14" fill="#FFFFFF" opacity="0.7" />
                <line x1="60" y1="80" x2="100" y2="80" stroke={s} strokeWidth="2" />
              </>
            )}
          </g>
        )}

        {product.visualKey === 'notebook' && (
          <g>
            <rect x="50" y="20" width="62" height="78" rx="4" fill={a} />
            <rect x="50" y="20" width="10" height="78" rx="2" fill={s} opacity="0.45" />
            <rect x="68" y="36" width="32" height="16" rx="2" fill="#FFFFFF" opacity="0.88" />
            <line x1="86" y1="98" x2="86" y2="108" stroke="#C97B86" strokeWidth="4" />
          </g>
        )}

        {product.visualKey === 'pen' && (
          <g transform="rotate(-38 80 60)">
            <rect x="36" y="54" width="84" height="10" rx="4" fill={a} />
            <polygon points="120,54 134,59 120,64" fill={s} />
            <rect x="46" y="51" width="24" height="3" rx="1" fill={s} />
          </g>
        )}

        {(product.visualKey === 'sticky-note' || product.visualKey === 'sticker-pack' || product.visualKey === 'washi-tape' || product.visualKey === 'envelope') && (
          <g>
            {product.visualKey === 'washi-tape' ? (
              <>
                <circle cx="80" cy="60" r="28" fill={a} />
                <circle cx="80" cy="60" r="14" fill="#F6EFEA" stroke={s} strokeWidth="1.5" />
              </>
            ) : product.visualKey === 'envelope' ? (
              <>
                <rect x="36" y="34" width="88" height="58" rx="4" fill={a} stroke="#D5C5B8" strokeWidth="1" />
                <polygon points="36,34 80,68 124,34" fill={s} opacity="0.35" />
                <circle cx="80" cy="62" r="7" fill={s} />
              </>
            ) : (
              <>
                <rect x="46" y="28" width="68" height="64" rx="4" fill={a} transform="rotate(-5 80 60)" />
                <rect x="52" y="34" width="56" height="52" rx="3" fill="#FFFFFF" opacity="0.6" />
                <circle cx="68" cy="54" r="6" fill={s} />
                <circle cx="90" cy="64" r="8" fill={a} />
              </>
            )}
          </g>
        )}

        {(product.visualKey === 'mug' || product.visualKey === 'glass-cup' || product.visualKey === 'bottle') && (
          <g>
            {product.visualKey === 'bottle' ? (
              <>
                <rect x="68" y="18" width="24" height="12" rx="3" fill={s} />
                <rect x="60" y="30" width="40" height="68" rx="10" fill={a} />
              </>
            ) : (
              <>
                {product.visualKey === 'mug' && (
                  <path d="M102 46 C122 46 122 76 102 76" fill="none" stroke={a} strokeWidth="7" strokeLinecap="round" />
                )}
                <rect x="48" y="36" width="56" height="58" rx="8" fill={a} stroke={s} strokeWidth="1.5" />
                <ellipse cx="76" cy="36" rx="28" ry="6" fill="#FFFFFF" opacity="0.7" />
              </>
            )}
          </g>
        )}

        {(product.visualKey === 'candle' || product.visualKey === 'led-light') && (
          <g>
            <rect x="54" y="46" width="52" height="50" rx="8" fill={a} stroke={s} strokeWidth="1.5" />
            <ellipse cx="80" cy="46" rx="26" ry="6" fill="#FAF4EE" />
            <path d="M80 20 Q88 32 80 40 Q72 32 80 20 Z" fill="#E8B25E" />
            <path d="M80 27 Q84 33 80 38 Q76 33 80 27 Z" fill="#FFF6D6" />
          </g>
        )}

        {(product.visualKey === 'vase' || product.visualKey === 'flower-rose' || product.visualKey === 'bouquet' || product.visualKey === 'flower-leaf') && (
          <g>
            <line x1="80" y1="54" x2="80" y2="96" stroke={s} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M80 76 Q62 72 58 62 Q72 60 80 76 Z" fill={s} />
            <path d="M80 70 Q98 66 102 56 Q88 54 80 70 Z" fill={s} />
            <circle cx="80" cy="42" r="16" fill={a} />
            <circle cx="72" cy="46" r="10" fill={a} opacity="0.9" />
            <circle cx="88" cy="46" r="10" fill={a} opacity="0.9" />
            <circle cx="80" cy="39" r="6" fill="#FFFFFF" opacity="0.35" />
          </g>
        )}

        {(product.visualKey === 'frame' || product.visualKey === 'accessory-tag' || product.visualKey === 'crown' || product.visualKey === 'wax-seal' || product.visualKey === 'tissue' || product.visualKey === 'shredded') && (
          <g>
            {product.visualKey === 'crown' && (
              <path d="M40 82 L48 40 L68 60 L80 30 L92 60 L112 40 L120 82 Z" fill={a} stroke={s} strokeWidth="2" />
            )}
            {product.visualKey === 'wax-seal' && (
              <>
                <circle cx="80" cy="60" r="28" fill={a} />
                <circle cx="80" cy="60" r="20" fill="none" stroke={s} strokeWidth="1.5" strokeDasharray="3 2" />
              </>
            )}
            {product.visualKey === 'shredded' && (
              <path d="M36 72 Q52 40 68 74 T100 66 T128 74 M42 54 Q60 30 78 58 T118 52" fill="none" stroke={a} strokeWidth="5" strokeLinecap="round" />
            )}
            {product.visualKey === 'tissue' && (
              <>
                <polygon points="40,78 64,28 112,38 92,88" fill={a} stroke={s} strokeWidth="1.5" />
                <polygon points="56,84 82,36 122,50 100,92" fill={s} opacity="0.45" />
              </>
            )}
            {(product.visualKey === 'frame' || product.visualKey === 'accessory-tag') && (
              <>
                <rect x="46" y="28" width="68" height="64" rx="4" fill={a} />
                <rect x="56" y="38" width="48" height="44" rx="2" fill={s} />
              </>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}
