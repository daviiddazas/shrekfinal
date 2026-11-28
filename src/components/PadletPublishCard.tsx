import React from 'react';
import { ExternalLink, Users } from 'lucide-react';
import { PADLET_SHARE_URL } from '../utils/storyLogic';

interface PadletPublishCardProps {
  buttonLabel: string;
  guidanceText: string;
  testId: string;
  sectionTestId?: string;
}

export const PadletPublishCard: React.FC<PadletPublishCardProps> = ({
  buttonLabel,
  guidanceText,
  testId,
  sectionTestId,
}) => {
  return (
    <section
      data-testid={sectionTestId || `${testId}-section`}
      aria-label={buttonLabel}
      className="p-4 sm:p-5 rounded-2xl border-2 border-[#b77c1f]/70 bg-gradient-to-br from-[#fff4d4] via-[#f9e7b6] to-[#f1d593] dark:from-[#30210e] dark:via-[#261a0b] dark:to-[#1d1307] shadow-lg space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-[#2e5d3a] text-amber-100 flex items-center justify-center shrink-0 shadow-sm">
          <Users className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h4 className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide text-[#2d1d0e] dark:text-amber-200">
            Muro colectivo en Padlet
          </h4>
          <p className="text-xs sm:text-[13px] leading-relaxed text-[#3b2610] dark:text-amber-100/90">
            {guidanceText}
          </p>
        </div>
      </div>

      <a
        href={PADLET_SHARE_URL}
        target="_blank"
        rel="noopener noreferrer"
        data-testid={testId}
        className="w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl font-display text-xs sm:text-sm font-bold tracking-wide text-[#fffaf0] bg-[#2e5d3a] hover:bg-[#387147] active:scale-[0.99] border-2 border-[#1b3a23] dark:border-emerald-400/50 shadow-md transition-all text-center"
      >
        <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{buttonLabel}</span>
        <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
      </a>

      <p className="text-[11px] text-[#5c3d19] dark:text-amber-200/80 text-center">
        El enlace abrirá el muro oficial de Padlet en una pestaña nueva para que completes tu publicación manualmente.
      </p>
    </section>
  );
};
