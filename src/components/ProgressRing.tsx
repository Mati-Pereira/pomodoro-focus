import type { ReactNode } from 'react';
import { withAlpha } from '../lib/color';

interface ProgressRingProps {
  progress: number;
  accent: string;
  children: ReactNode;
}

const RADIUS = 106;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ProgressRing({ progress, accent, children }: ProgressRingProps) {
  const clamped = Math.min(1, Math.max(0, progress));
  const dashOffset = CIRCUMFERENCE * (1 - clamped);

  return (
    <div className="relative aspect-square w-full max-w-[292px]">
      <div
        className="absolute inset-[18px] rounded-full"
        style={{ background: withAlpha(accent, 0.045) }}
        aria-hidden="true"
      />
      <svg
        viewBox="0 0 240 240"
        className="absolute inset-0 h-full w-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="120"
          cy="120"
          r={RADIUS}
          fill="none"
          stroke="var(--line)"
          strokeWidth="3"
        />
        <circle
          cx="120"
          cy="120"
          r={RADIUS}
          fill="none"
          stroke={accent}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 240ms linear, stroke 400ms ease',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        {children}
      </div>
    </div>
  );
}
