'use client';

import type { ReactNode } from 'react';

export default function Modal({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm" role="presentation">
      <div role="dialog" aria-modal="true" aria-label={title}
           className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl">
        <h2 className="text-xl font-bold">{title}</h2>
        {children}
      </div>
    </div>
  );
}
