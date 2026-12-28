'use client';

import React from 'react';
import { Button } from '@/components/ui';

export default function BuilderError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const handleResetAll = () => {
    reset();
    window.location.reload();
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <div className="bg-white border border-[#E7DDD5] rounded-2xl p-8 space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#231F20]">
          Builder ran into an issue
        </h1>
        <p className="text-sm text-[#6F6561]">
          {error.message || 'Something went wrong while opening the Gift Box Builder.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="outline" size="md" onClick={() => reset()}>
            Try Again
          </Button>
          <Button variant="primary" size="md" onClick={handleResetAll}>
            Reset &amp; Restore Builder
          </Button>
        </div>
      </div>
    </div>
  );
}
