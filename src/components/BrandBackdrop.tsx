/**
 * The soft brand-tinted wash at the top of a page, with a few quiet hearts on wider screens.
 * Place it as the first child of a `relative isolate` wrapper.
 */
export function BrandBackdrop() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] bg-gradient-to-b from-[#F8E9EC] via-[#FCF4F3] to-transparent"
      />
      <div aria-hidden="true" className="pointer-events-none absolute -z-10 hidden md:block right-[8%] top-10 text-[#E3B3BB]">
        <HeartShape className="w-9 h-9 rotate-12 opacity-70" />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute -z-10 hidden md:block right-[22%] top-24 text-[#EBC7CD]">
        <HeartShape className="w-5 h-5 -rotate-12 opacity-80" />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute -z-10 hidden lg:block right-[3%] top-40 text-[#F0D3D8]">
        <HeartShape className="w-6 h-6 rotate-6" />
      </div>
    </>
  );
}

function HeartShape({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.4 2.6l.9 1.5.9-1.5c.8-1.4 2.3-2.6 4.4-2.6 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}
