import {
  MAX_ATTEMPTS,
  RESCUED_STAGE,
  getFallingManFrame,
  renderAsciiAttemptsBar,
  renderAsciiAttemptSlots,
} from '../data/asciiArt';

interface AsciiStageProps {
  wrongCount: number;
  maxAttempts?: number;
  status: 'PLAYING' | 'ROUND_WON' | 'ROUND_LOST' | 'PREVIEW';
  lastEventKey: number;
  lastEventType: 'none' | 'correct' | 'wrong';
  paperMode: boolean;
}

const SLOT_GRID_CLASS: Record<number, string> = {
  4: 'grid-cols-4',
  6: 'grid-cols-6',
  8: 'grid-cols-4 sm:grid-cols-8',
};

export default function AsciiStage({
  wrongCount,
  maxAttempts = MAX_ATTEMPTS,
  status,
  lastEventKey,
  lastEventType,
  paperMode,
}: AsciiStageProps) {
  const clampedWrong = Math.max(0, Math.min(maxAttempts, wrongCount));
  const remaining = maxAttempts - clampedWrong;
  const frame =
    status === 'ROUND_WON'
      ? RESCUED_STAGE
      : getFallingManFrame(clampedWrong, maxAttempts);

  const asciiBar = renderAsciiAttemptsBar(remaining, maxAttempts);
  const asciiSlots = renderAsciiAttemptSlots(remaining, maxAttempts);

  const animationClass =
    lastEventType === 'wrong'
      ? clampedWrong >= maxAttempts
        ? 'animate-ascii-shake'
        : 'animate-ascii-drop'
      : '';

  const panelClass = paperMode
    ? 'bg-[#FFFFFF] border-[#D4D4D4] text-[#0A0A0A]'
    : 'bg-[#111111] border-[#2A2A2A] text-[#FAFAFA]';

  const mutedClass = paperMode ? 'text-[#525252]' : 'text-[#A3A3A3]';
  const dividerClass = paperMode ? 'border-[#E5E5E5]' : 'border-[#242424]';
  const stageBgClass = paperMode ? 'bg-[#F8F8F8]' : 'bg-[#080808]';

  // Vertical altitude steps (maxAttempts down to 0) matching the falling man height
  const altitudeLevels = Array.from(
    { length: maxAttempts + 1 },
    (_, idx) => maxAttempts - idx
  );

  const slotGridCols = SLOT_GRID_CLASS[maxAttempts] ?? 'grid-cols-6';

  return (
    <section
      aria-label="ASCII Hangman Stage"
      className={`border ${panelClass} flex flex-col justify-between h-full`}
    >
      {/* Main Monochrome ASCII Canvas + Altitude Ruler */}
      <div className={`p-6 sm:p-8 ${stageBgClass} flex flex-col items-center justify-center flex-1`}>
        <div className="flex items-stretch justify-center gap-5 sm:gap-6 w-full overflow-x-auto">
          {/* Vertical ASCII Drop Gauge */}
          <div
            aria-hidden="true"
            className={`hidden sm:flex flex-col justify-between py-2 font-mono text-xs sm:text-sm select-none tabular-nums ${mutedClass}`}
          >
            {altitudeLevels.map((level) => {
              const isCurrent =
                status === 'ROUND_WON' ? level === maxAttempts : level === remaining;
              return (
                <div
                  key={level}
                  className={`flex items-center gap-1.5 transition-opacity duration-150 ${
                    isCurrent
                      ? paperMode
                        ? 'text-[#0A0A0A] font-bold'
                        : 'text-[#FFFFFF] font-bold'
                      : 'opacity-45'
                  }`}
                >
                  <span>{level * 10}m</span>
                  <span>{isCurrent ? '>>' : '--'}</span>
                </div>
              );
            })}
          </div>

          {/* Fixed-Width Black & White ASCII Frame */}
          <div key={`${lastEventKey}-${clampedWrong}-${maxAttempts}-${status}`} className={animationClass}>
            <pre
              className="font-mono text-[14px] sm:text-[17px] xl:text-[19px] leading-[1.28] whitespace-pre select-text tracking-normal"
              aria-live="polite"
            >
              {frame.art.join('\n')}
            </pre>
          </div>
        </div>

        <p className={`mt-5 text-sm sm:text-base text-center ${mutedClass}`}>
          {frame.label}
        </p>
      </div>

      {/* Visual Remaining Attempts Meter */}
      <div className={`px-6 py-5 border-t ${dividerClass} space-y-3.5`}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className={`text-sm font-medium ${mutedClass}`}>
            Remaining Attempts
          </span>
          <span className="font-mono text-sm sm:text-base font-semibold tabular-nums">
            {asciiBar}
          </span>
        </div>

        {/* Visual ASCII Attempt Slots & Monochrome Progress Blocks */}
        <div
          className={`grid ${slotGridCols} gap-2`}
          role="progressbar"
          aria-label="Remaining attempts"
          aria-valuemin={0}
          aria-valuemax={maxAttempts}
          aria-valuenow={remaining}
        >
          {asciiSlots.map((slot, idx) => {
            const isAlive = idx < remaining;
            return (
              <div
                key={idx}
                className={`h-10 sm:h-11 flex items-center justify-center font-mono text-xs sm:text-sm border transition-colors duration-150 ${
                  isAlive
                    ? paperMode
                      ? 'bg-[#0A0A0A] text-[#FFFFFF] border-[#0A0A0A] font-semibold'
                      : 'bg-[#FAFAFA] text-[#090909] border-[#FAFAFA] font-semibold'
                    : paperMode
                    ? 'bg-[#F5F5F5] text-[#A3A3A3] border-[#D4D4D4]'
                    : 'bg-[#161616] text-[#525252] border-[#2A2A2A]'
                }`}
              >
                {slot}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
