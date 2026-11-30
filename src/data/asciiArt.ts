export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export interface DifficultyConfig {
  level: DifficultyLevel;
  maxAttempts: number;
  label: string;
}

export const DIFFICULTY_LEVELS: DifficultyLevel[] = ['Easy', 'Medium', 'Hard'];

export const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  Easy: {
    level: 'Easy',
    maxAttempts: 8,
    label: 'Easy (8 attempts)',
  },
  Medium: {
    level: 'Medium',
    maxAttempts: 6,
    label: 'Medium (6 attempts)',
  },
  Hard: {
    level: 'Hard',
    maxAttempts: 4,
    label: 'Hard (4 attempts)',
  },
};

export const MAX_ATTEMPTS = 6;

export interface AsciiStageFrame {
  wrongCount: number;
  label: string;
  altitudeLabel: string;
  art: string[];
}

interface RawStageTemplate {
  title: string;
  label: string;
  body: string[];
}

// 9 distinct black-and-white falling-man templates (index 0 = safe, index 8 = impact)
const STAGE_TEMPLATES: RawStageTemplate[] = [
  {
    title: 'CLIFF LEDGE',
    label: 'Standing safely on the cliff ledge',
    body: [
      '|    o                             |',
      '|   /|\\                            |',
      '|   / \\                            |',
      '|  =========\\                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |   . . . . . . . . .  |',
      '|___________|______________________|',
    ],
  },
  {
    title: 'SHAKY FOOTING',
    label: 'Ledge crumbling — leaning near the drop',
    body: [
      '|       o                          |',
      '|      /|\\                         |',
      '|      / \\                         |',
      '|  =========\\ .                    |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |   . . . . . . . . .  |',
      '|___________|______________________|',
    ],
  },
  {
    title: 'SLIPPING!',
    label: 'Lost footing — slipping off the edge',
    body: [
      '|         \\o/                      |',
      '|          |                       |',
      '|         / \\                      |',
      '|  =========/  .                   |',
      '|           |   .                  |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |   . . . . . . . . .  |',
      '|___________|______________________|',
    ],
  },
  {
    title: 'OVER THE EDGE',
    label: 'Over the edge — arms flailing',
    body: [
      '|                                  |',
      '|              :  :                |',
      '|             \\o/                  |',
      '|  =========\\  |                   |',
      '|           | / \\                  |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |   . . . . . . . . .  |',
      '|___________|______________________|',
    ],
  },
  {
    title: 'FREE FALL',
    label: 'Entering free fall past the cliff',
    body: [
      '|                                  |',
      '|                :  :              |',
      '|               \\o/                |',
      '|  =========\\    |                 |',
      '|           |   / \\                |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |   . . . . . . . . .  |',
      '|___________|______________________|',
    ],
  },
  {
    title: 'DROPPING FAST',
    label: 'Halfway down — picking up speed',
    body: [
      '|                                  |',
      '|                                  |',
      '|                |  |              |',
      '|  =========\\    :  :              |',
      '|           |    \\o/               |',
      '|           |     |                |',
      '|           |    / \\               |',
      '|           |                      |',
      '|           |                      |',
      '|           |   . . . . . . . . .  |',
      '|___________|______________________|',
    ],
  },
  {
    title: 'DANGER ZONE',
    label: 'Tumbling lower along the cliff wall',
    body: [
      '|                                  |',
      '|                                  |',
      '|                                  |',
      '|  =========\\     | |              |',
      '|           |     : :              |',
      '|           |     \\o/              |',
      '|           |     /|               |',
      '|           |     / \\              |',
      '|           |                      |',
      '|           |   . . . . . . . . .  |',
      '|___________|______________________|',
    ],
  },
  {
    title: 'LAST CHANCE!',
    label: 'Final attempt — inches above ground',
    body: [
      '|                                  |',
      '|                                  |',
      '|                                  |',
      '|  =========\\                      |',
      '|           |      | |             |',
      '|           |      : :             |',
      '|           |     \\o/              |',
      '|           |      |               |',
      '|           |     / \\              |',
      '|           |   . . . . . . . . .  |',
      '|___________|______________________|',
    ],
  },
  {
    title: 'FALLEN!',
    label: 'Impact — no attempts remaining',
    body: [
      '|                                  |',
      '|                                  |',
      '|                                  |',
      '|  =========\\                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |                      |',
      '|           |      *   .   *       |',
      '|           |   .  __(x_x)__  .    |',
      '|___________|______________________|',
    ],
  },
];

// Maps each difficulty's wrong-attempt count (0..maxAttempts) to distinct visual stages
const STAGE_SEQUENCES: Record<number, number[]> = {
  8: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  6: [0, 2, 4, 5, 6, 7, 8],
  4: [0, 2, 5, 7, 8],
};

function buildHeaderLine(title: string, badge: string): string {
  // Inner width between '|' borders is 34 characters: "  <title><spaces><badge> "
  const left = `  ${title}`;
  const right = `${badge} `;
  const gap = Math.max(1, 34 - left.length - right.length);
  return `|${left}${' '.repeat(gap)}${right}|`;
}

export function getFallingManFrame(
  wrongCount: number,
  maxAttempts: number = MAX_ATTEMPTS
): AsciiStageFrame {
  const safeMax = Math.max(1, maxAttempts);
  const clampedWrong = Math.max(0, Math.min(safeMax, wrongCount));
  const remaining = safeMax - clampedWrong;

  let templateIndex: number;
  const preset = STAGE_SEQUENCES[safeMax];
  if (preset) {
    templateIndex = preset[clampedWrong];
  } else if (clampedWrong === 0) {
    templateIndex = 0;
  } else if (clampedWrong >= safeMax) {
    templateIndex = STAGE_TEMPLATES.length - 1;
  } else {
    templateIndex = Math.max(
      1,
      Math.min(
        STAGE_TEMPLATES.length - 2,
        Math.round((clampedWrong / safeMax) * (STAGE_TEMPLATES.length - 2))
      )
    );
  }

  const template = STAGE_TEMPLATES[templateIndex];
  const headerLine = buildHeaderLine(template.title, `[${remaining} LEFT]`);

  return {
    wrongCount: clampedWrong,
    label: template.label,
    altitudeLabel: `${remaining * 10}m`,
    art: ['+----------------------------------+', headerLine, ...template.body],
  };
}

export function getFallingManStagesForAttempts(
  maxAttempts: number = MAX_ATTEMPTS
): AsciiStageFrame[] {
  return Array.from({ length: maxAttempts + 1 }, (_, wrongCount) =>
    getFallingManFrame(wrongCount, maxAttempts)
  );
}

export const FALLING_MAN_STAGES: AsciiStageFrame[] = getFallingManStagesForAttempts(MAX_ATTEMPTS);

export const RESCUED_STAGE: AsciiStageFrame = {
  wrongCount: 0,
  label: 'Question solved — man pulled to safety',
  altitudeLabel: 'SAFE',
  art: [
    '+----------------------------------+',
    '|  RESCUED!                 [SAFE] |',
    '|    *  \\o/  *                     |',
    '|        |                         |',
    '|       / \\                        |',
    '|  =========\\                      |',
    '|           |                      |',
    '|           |     WORD SOLVED!     |',
    '|           |                      |',
    '|           |                      |',
    '|           |                      |',
    '|           |   . . . . . . . . .  |',
    '|___________|______________________|',
  ],
};

export function renderAsciiAttemptsBar(remaining: number, max: number = MAX_ATTEMPTS): string {
  const clamped = Math.max(0, Math.min(max, remaining));
  const filled = '#'.repeat(clamped);
  const empty = '.'.repeat(max - clamped);
  return `[ ${filled}${empty} ] ${clamped}/${max}`;
}

export function renderAsciiAttemptSlots(remaining: number, max: number = MAX_ATTEMPTS): string[] {
  const clamped = Math.max(0, Math.min(max, remaining));
  return Array.from({ length: max }, (_, idx) => (idx < clamped ? '[O]' : '[X]'));
}
