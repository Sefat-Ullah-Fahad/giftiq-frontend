'use client';

import React from 'react';

export type AdminSkeletonKind = 'overview' | 'table' | 'catalog' | 'form';

function Bone({ className = '' }: { className?: string }) {
  return <div className={`skeleton-shimmer rounded-md ${className}`} />;
}

/** Placeholder shown while an admin tab renders or its data is still loading. */
export function AdminTabSkeleton({ kind, label }: { kind: AdminSkeletonKind; label: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="space-y-6">
      <span className="sr-only">{label}</span>

      {kind === 'overview' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                <Bone className="h-3 w-24" />
                <Bone className="h-7 w-16" />
                <Bone className="h-3 w-32" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <Bone className="h-4 w-40" />
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Bone className="h-9 w-9 rounded-full" />
                  <Bone className="h-3 flex-1" />
                  <Bone className="h-3 w-20" />
                </div>
              ))}
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <Bone className="h-4 w-32" />
              {Array.from({ length: 4 }).map((_, i) => (
                <Bone key={i} className="h-10 w-full" />
              ))}
            </div>
          </div>
        </>
      )}

      {kind === 'table' && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="p-4 flex flex-wrap gap-3 border-b border-[#E2E8F0]">
            <Bone className="h-9 w-56" />
            <Bone className="h-9 w-28" />
            <Bone className="h-9 w-28" />
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="px-4 py-3.5 flex items-center gap-4">
                <Bone className="h-4 w-24" />
                <Bone className="h-4 flex-1" />
                <Bone className="hidden sm:block h-4 w-28" />
                <Bone className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      )}

      {(kind === 'catalog' || kind === 'form') && (
        <>
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <Bone className="h-5 w-44" />
            <Bone className="h-3 w-72 max-w-full" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Bone className="h-3 w-20" />
                  <Bone className="h-10 w-full rounded-lg" />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Bone className="h-10 w-36 rounded-lg" />
            </div>
          </div>
          {kind === 'catalog' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex gap-3">
                  <Bone className="h-14 w-14 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2 pt-1">
                    <Bone className="h-4 w-3/4" />
                    <Bone className="h-3 w-1/2" />
                    <Bone className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
