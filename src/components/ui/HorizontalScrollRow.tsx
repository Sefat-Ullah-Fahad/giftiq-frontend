'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface HorizontalScrollRowProps {
  children: React.ReactNode;
  activeKey?: string | number;
  className?: string;
  innerClassName?: string;
  fadeColor?: string;
  /** Keep horizontal scroll on all breakpoints or only below `sm` (wraps on `sm+`). */
  wrapOnSm?: boolean;
  ariaLabel?: string;
}

/**
 * Mobile-friendly horizontal scroll strip with:
 * - native touch momentum scrolling (touch-action: pan-x pan-y)
 * - pointer drag-to-scroll for mouse / desktop mobile preview
 * - subtle scrollbar, edge fade indicators, and prev/next arrow buttons
 * - automatic scroll-into-view for `[data-active="true"]` items
 */
export function HorizontalScrollRow({
  children,
  activeKey,
  className = '',
  innerClassName = '',
  fadeColor = '#FCF9F6',
  wrapOnSm = false,
  ariaLabel,
}: HorizontalScrollRowProps) {
  const { tr } = useLanguage();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragState = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollHints = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollHints();
    const el = scrollerRef.current;
    if (!el) return;

    el.addEventListener('scroll', updateScrollHints, { passive: true });
    window.addEventListener('resize', updateScrollHints);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollHints);
      ro.observe(el);
    }

    return () => {
      el.removeEventListener('scroll', updateScrollHints);
      window.removeEventListener('resize', updateScrollHints);
      ro?.disconnect();
    };
  }, [updateScrollHints, children]);

  // Smoothly keep the selected chip/tab in view
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const activeEl = el.querySelector<HTMLElement>('[data-active="true"]');
    if (!activeEl) return;
    const targetLeft =
      activeEl.offsetLeft - el.clientWidth / 2 + activeEl.offsetWidth / 2;
    if (el.scrollWidth > el.clientWidth + 4) {
      el.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [activeKey]);

  const scrollByAmount = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const delta = Math.max(160, Math.round(el.clientWidth * 0.65)) * direction;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  // Mouse drag support (touch uses native browser momentum scrolling)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 2) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active || e.pointerType !== 'mouse') return;
    const el = scrollerRef.current;
    if (!el) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 6) {
      dragState.current.moved = true;
    }
    if (dragState.current.moved) {
      el.scrollLeft = dragState.current.startScrollLeft - dx;
    }
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragState.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragState.current.moved = false;
    }
  };

  return (
    <div className={`relative min-w-0 w-full ${className}`}>
      {canScrollLeft && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-8 z-10 ${
              wrapOnSm ? 'sm:hidden' : ''
            }`}
            style={{
              background: `linear-gradient(to right, ${fadeColor} 40%, transparent)`,
            }}
          />
          <button
            type="button"
            aria-label={tr('Scroll left', 'বাঁয়ে সরান')}
            onClick={() => scrollByAmount(-1)}
            className={`absolute left-0 top-1/2 -translate-y-1/2 -mt-0.5 z-20 w-7 h-7 rounded-full bg-white/95 border border-[#DFD3C9] shadow-sm flex items-center justify-center text-[#231F20] hover:border-[#B86B77] hover:text-[#B86B77] cursor-pointer ${
              wrapOnSm ? 'sm:hidden' : ''
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </>
      )}

      <div
        ref={scrollerRef}
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClickCapture={handleClickCapture}
        className={`touch-scroll-x scroll-subtle select-none pb-2 ${
          canScrollLeft ? 'pl-8' : ''
        } ${canScrollRight ? 'pr-8' : ''} ${
          wrapOnSm ? 'sm:overflow-visible sm:pl-0 sm:pr-0 sm:pb-0' : ''
        }`}
      >
        <div
          className={`flex items-center gap-1.5 w-max ${
            wrapOnSm ? 'sm:w-auto sm:flex-wrap' : ''
          } ${innerClassName}`}
        >
          {children}
        </div>
      </div>

      {canScrollRight && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 right-0 w-8 z-10 ${
              wrapOnSm ? 'sm:hidden' : ''
            }`}
            style={{
              background: `linear-gradient(to left, ${fadeColor} 40%, transparent)`,
            }}
          />
          <button
            type="button"
            aria-label={tr('Scroll right', 'ডানে সরান')}
            onClick={() => scrollByAmount(1)}
            className={`absolute right-0 top-1/2 -translate-y-1/2 -mt-0.5 z-20 w-7 h-7 rounded-full bg-white/95 border border-[#DFD3C9] shadow-sm flex items-center justify-center text-[#231F20] hover:border-[#B86B77] hover:text-[#B86B77] cursor-pointer ${
              wrapOnSm ? 'sm:hidden' : ''
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  );
}
