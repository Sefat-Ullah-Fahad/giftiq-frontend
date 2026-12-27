'use client';

import { useEffect, useState } from 'react';
import { BuilderView } from '@/components/views/BuilderView';
import { TOTAL_BUILDER_STEPS } from '@/components/builder/BuilderControls';

export default function BuilderPage() {
  const [initialStep, setInitialStep] = useState<number | undefined>(undefined);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawStep = params.get('step');
      const parsed = rawStep ? parseInt(rawStep, 10) : undefined;
      if (parsed && !Number.isNaN(parsed)) {
        setInitialStep(Math.min(TOTAL_BUILDER_STEPS, Math.max(1, parsed)));
      }
    } catch {
      // ignore query parsing issues
    }
  }, []);

  return <BuilderView initialStep={initialStep} />;
}
