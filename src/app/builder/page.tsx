'use client';

import { useEffect, useState } from 'react';
import { BuilderView } from '@/components/views/BuilderView';

export default function BuilderPage() {
  const [initialStep, setInitialStep] = useState<number | undefined>(undefined);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawStep = params.get('step');
      const parsed = rawStep ? parseInt(rawStep, 10) : undefined;
      if (parsed && !Number.isNaN(parsed)) {
        // BuilderView keeps it inside the catalog's step count.
        setInitialStep(Math.min(50, Math.max(1, parsed)));
      }
    } catch {
      // ignore query parsing issues
    }
  }, []);

  return <BuilderView initialStep={initialStep} />;
}
