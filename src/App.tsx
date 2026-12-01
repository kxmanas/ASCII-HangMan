import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Contrast, Globe, Loader2, Play, Volume2, VolumeX, WifiOff } from 'lucide-react';
import AsciiStage from './components/AsciiStage';
import GamePlay from './components/GamePlay';
import QuestionBankView from './components/QuestionBankView';
import SourceCodeView from './components/SourceCodeView';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_LEVELS,
  DifficultyLevel,
} from './data/asciiArt';
import {
  DEFAULT_QUESTIONS,
  HangmanQuestion,
  QUESTION_CATEGORIES,
  QuestionCategory,
} from './data/questions';
import { fetchOnlineQuestions } from './services/onlineQuestions';
import {
  playCorrectSound,
  playFallStepSound,
  playImpactSound,
  playVictorySound,
} from './utils/sound';

type ActiveTab = 'play' | 'cpp' | 'c' | 'questions';
type GameState = 'TITLE_MENU' | 'PLAYING' | 'ROUND_WON' | 'ROUND_LOST';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('play');
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [paperMode, setPaperMode] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const [questions, setQuestions] = useState<HangmanQuestion[]>(DEFAULT_QUESTIONS);
  const [selectedTopic, setSelectedTopic] = useState<'All' | QuestionCategory>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('Medium');
  const [roundDifficulty, setRoundDifficulty] = useState<DifficultyLevel>('Medium');
  const [currentQuestionId, setCurrentQuestionId] = useState<string>(DEFAULT_QUESTIONS[0].id);
  const [seenIds, setSeenIds] = useState<string[]>([]);

  const selectedMaxAttempts = DIFFICULTY_CONFIGS[selectedDifficulty].maxAttempts;
  const roundMaxAttempts = DIFFICULTY_CONFIGS[roundDifficulty].maxAttempts;

  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [guessedLetters, setGuessedLetters] = useState<string[]>([]);
  const [wrongAttempts, setWrongAttempts] = useState<string[]>([]);
  const [hintRevealed, setHintRevealed] = useState<boolean>(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string>('');
  const [lastEventKey, setLastEventKey] = useState<number>(0);
  const [lastEventType, setLastEventType] = useState<'none' | 'correct' | 'wrong'>('none');

  const [wins, setWins] = useState<number>(0);
  const [played, setPlayed] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);

  // Live internet unlimited questions state
  const [onlineMode, setOnlineMode] = useState<boolean>(true);
  const [isFetchingOnline, setIsFetchingOnline] = useState<boolean>(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const fetchingRef = useRef<boolean>(false);
  const questionsRef = useRef<HangmanQuestion[]>(questions);
  questionsRef.current = questions;

  // Interactive preview step on the Title Menu (0 to selectedMaxAttempts)
  const [previewStage, setPreviewStage] = useState<number>(2);

  const onlineCount = useMemo(
    () => questions.filter((q) => q.source === 'online').length,
    [questions]
  );

  const loadMoreOnlineQuestions = useCallback(
    async (
      topic: 'All' | QuestionCategory,
      signal?: AbortSignal
    ): Promise<HangmanQuestion[]> => {
      if (fetchingRef.current) return [];
      fetchingRef.current = true;
      setIsFetchingOnline(true);
      setOnlineError(null);

      try {
        const result = await fetchOnlineQuestions(
          topic,
          questionsRef.current,
          signal
        );
        if (signal?.aborted) return [];

        if (result.error) {
          setOnlineError(result.error);
          return [];
        }

        if (result.questions.length > 0) {
          setQuestions((prev) => {
            const seenKeys = new Set(
              prev.map(
                (q) => `${q.answer.toUpperCase()}::${q.question.trim().toLowerCase()}`
              )
            );
            const fresh = result.questions.filter(
              (q) =>
                !seenKeys.has(
                  `${q.answer.toUpperCase()}::${q.question.trim().toLowerCase()}`
                )
            );
            return fresh.length > 0 ? [...prev, ...fresh] : prev;
          });
        }
        return result.questions;
      } catch {
        if (!signal?.aborted) {
          setOnlineError(
            'Unable to reach online trivia servers. Playing with local questions.'
          );
        }
        return [];
      } finally {
        fetchingRef.current = false;
        if (!signal?.aborted) {
          setIsFetchingOnline(false);
        }
      }
    },
    []
  );

  // Automatically fetch an initial batch of online questions on startup when Online Mode is active
  useEffect(() => {
    if (!onlineMode) return;
    const controller = new AbortController();
    void loadMoreOnlineQuestions('All', controller.signal);
    return () => controller.abort();
  }, [onlineMode, loadMoreOnlineQuestions]);

  const filteredPool = useMemo(() => {
    const activeBase = onlineMode
      ? questions
      : questions.filter((q) => q.source !== 'online');
    if (selectedTopic === 'All') return activeBase;
    const matches = activeBase.filter((q) => q.category === selectedTopic);
    return matches.length > 0 ? matches : activeBase;
  }, [questions, selectedTopic, onlineMode]);

  const currentQuestion = useMemo(() => {
    return (
      questions.find((q) => q.id === currentQuestionId) ??
      filteredPool[0] ??
      questions[0]
    );
  }, [questions, currentQuestionId, filteredPool]);

  const pickNextQuestion = useCallback(
    (pool: HangmanQuestion[], excludeIds: string[]): HangmanQuestion => {
      const unseen = pool.filter((q) => !excludeIds.includes(q.id));
      const candidates = unseen.length > 0 ? unseen : pool;
      const randomIndex = Math.floor(Math.random() * candidates.length);
      return candidates[randomIndex];
    },
    []
  );

  const launchQuestion = useCallback(
    (
      target: HangmanQuestion,
      incrementRound: boolean,
      difficultyOverride?: DifficultyLevel
    ) => {
      const nextDifficulty = difficultyOverride ?? selectedDifficulty;
      setRoundDifficulty(nextDifficulty);
      setCurrentQuestionId(target.id);
      setSeenIds((prev) =>
        prev.includes(target.id) ? prev : [...prev.slice(-200), target.id]
      );
      setGuessedLetters([]);
      setWrongAttempts([]);
      setHintRevealed(false);
      setFeedbackMessage('');
      setLastEventType('none');
      setLastEventKey((k) => k + 1);
      if (incrementRound) {
        setRoundNumber((r) => r + 1);
      }
      setGameState('PLAYING');
      setActiveTab('play');
    },
    [selectedDifficulty]
  );

  const handleStartGame = () => {
    const first = pickNextQuestion(filteredPool, []);
    setRoundNumber(1);
    setSeenIds([first.id]);
    launchQuestion(first, false, selectedDifficulty);
    if (onlineMode && onlineCount < 8) {
      void loadMoreOnlineQuestions(selectedTopic);
    }
  };

  const handleNewRound = async () => {
    const unseen = filteredPool.filter((q) => !seenIds.includes(q.id));
    const shouldIncrement = gameState !== 'TITLE_MENU';

    // If online mode is on and we've run out of unseen questions, fetch fresh ones before advancing
    if (onlineMode && unseen.length === 0) {
      const freshlyFetched = await loadMoreOnlineQuestions(selectedTopic);
      const matchingFresh =
        selectedTopic === 'All'
          ? freshlyFetched
          : freshlyFetched.filter((q) => q.category === selectedTopic);
      if (matchingFresh.length > 0) {
        launchQuestion(matchingFresh[0], shouldIncrement, selectedDifficulty);
        return;
      }
      if (freshlyFetched.length > 0) {
        launchQuestion(freshlyFetched[0], shouldIncrement, selectedDifficulty);
        return;
      }
    }

    const next = pickNextQuestion(filteredPool, seenIds);
    launchQuestion(next, shouldIncrement, selectedDifficulty);

    // Keep streaming fresh online questions in the background when unseen pool gets low
    if (onlineMode && unseen.length <= 6) {
      void loadMoreOnlineQuestions(selectedTopic);
    }
  };

  const handleRetryRound = () => {
    setRoundDifficulty(selectedDifficulty);
    setGuessedLetters([]);
    setWrongAttempts([]);
    setHintRevealed(false);
    setFeedbackMessage('');
    setLastEventType('none');
    setLastEventKey((k) => k + 1);
    setGameState('PLAYING');
  };

  const handleDifficultyChange = (nextDifficulty: DifficultyLevel) => {
    setSelectedDifficulty(nextDifficulty);
    const nextMax = DIFFICULTY_CONFIGS[nextDifficulty].maxAttempts;
    setPreviewStage((prev) => Math.min(prev, nextMax));

    // If a round hasn't started receiving guesses yet, apply immediately
    if (
      gameState === 'PLAYING' &&
      guessedLetters.length === 0 &&
      wrongAttempts.length === 0
    ) {
      setRoundDifficulty(nextDifficulty);
    }
  };

  const handleTopicChange = (topic: 'All' | QuestionCategory) => {
    setSelectedTopic(topic);
    if (gameState !== 'TITLE_MENU') {
      const nextPool =
        topic === 'All'
          ? questions
          : questions.filter((q) => q.category === topic);
      if (nextPool.length > 0) {
        const nextQ = pickNextQuestion(nextPool, [currentQuestion.id]);
        launchQuestion(nextQ, true);
      }
    }
  };

  const handleGuessLetter = useCallback(
    (rawLetter: string) => {
      if (gameState !== 'PLAYING') return;
      const letter = rawLetter.toUpperCase();
      if (!/^[A-Z]$/.test(letter)) return;
      if (guessedLetters.includes(letter)) {
        setFeedbackMessage(`Letter "${letter}" was already tried.`);
        return;
      }

      setFeedbackMessage('');
      const answer = currentQuestion.answer.toUpperCase();
      const nextGuessed = [...guessedLetters, letter];
      setGuessedLetters(nextGuessed);

      if (answer.includes(letter)) {
        setLastEventType('correct');
        setLastEventKey((k) => k + 1);

        const allSolved = answer
          .split('')
          .every((ch) => nextGuessed.includes(ch));
        if (allSolved) {
          setGameState('ROUND_WON');
          setWins((w) => w + 1);
          setPlayed((p) => p + 1);
          setStreak((s) => s + 1);
          playVictorySound(soundEnabled);
        } else {
          playCorrectSound(soundEnabled);
        }
      } else {
        const nextWrong = [...wrongAttempts, letter];
        setWrongAttempts(nextWrong);
        setLastEventType('wrong');
        setLastEventKey((k) => k + 1);

        if (nextWrong.length >= roundMaxAttempts) {
          setGameState('ROUND_LOST');
          setPlayed((p) => p + 1);
          setStreak(0);
          playImpactSound(soundEnabled);
        } else {
          playFallStepSound(soundEnabled, nextWrong.length);
        }
      }
    },
    [
      gameState,
      guessedLetters,
      wrongAttempts,
      currentQuestion,
      roundMaxAttempts,
      soundEnabled,
    ]
  );

  const handleGuessWord = useCallback(
    (rawWord: string) => {
      if (gameState !== 'PLAYING') return;
      const guess = rawWord.toUpperCase().replace(/[^A-Z]/g, '');
      if (!guess) return;

      setFeedbackMessage('');
      const answer = currentQuestion.answer.toUpperCase();
      if (guess === answer) {
        const allChars = Array.from(
          new Set([...guessedLetters, ...answer.split('')])
        );
        setGuessedLetters(allChars);
        setLastEventType('correct');
        setLastEventKey((k) => k + 1);
        setGameState('ROUND_WON');
        setWins((w) => w + 1);
        setPlayed((p) => p + 1);
        setStreak((s) => s + 1);
        playVictorySound(soundEnabled);
      } else {
        const nextWrong = [...wrongAttempts, `"${guess}"`];
        setWrongAttempts(nextWrong);
        setLastEventType('wrong');
        setLastEventKey((k) => k + 1);

        if (nextWrong.length >= roundMaxAttempts) {
          setGameState('ROUND_LOST');
          setPlayed((p) => p + 1);
          setStreak(0);
          playImpactSound(soundEnabled);
        } else {
          playFallStepSound(soundEnabled, nextWrong.length);
        }
      }
    },
    [
      gameState,
      guessedLetters,
      wrongAttempts,
      currentQuestion,
      roundMaxAttempts,
      soundEnabled,
    ]
  );

  const handleAddQuestion = (newQ: Omit<HangmanQuestion, 'id' | 'isCustom'>) => {
    const created: HangmanQuestion = {
      ...newQ,
      id: `custom-${Date.now()}`,
      isCustom: true,
      source: 'custom',
    };
    setQuestions((prev) => [created, ...prev]);
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => {
      const remaining = prev.filter((q) => q.id !== id);
      return remaining.length > 0 ? remaining : DEFAULT_QUESTIONS;
    });
  };

  const handlePlaySpecificQuestion = (question: HangmanQuestion) => {
    launchQuestion(question, gameState !== 'TITLE_MENU');
  };

  // Global keyboard listener: type A-Z directly to guess letters, ignoring non-alphabetic keys
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (activeTab !== 'play' || gameState !== 'PLAYING') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      if (
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        tagName === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (/^[a-zA-Z]$/.test(event.key)) {
        event.preventDefault();
        handleGuessLetter(event.key.toUpperCase());
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [activeTab, gameState, handleGuessLetter]);

  // Monochrome palette tokens (strictly Black & White)
  const canvasClass = paperMode
    ? 'bg-[#FAFAFA] text-[#0A0A0A]'
    : 'bg-[#090909] text-[#FAFAFA]';

  const headerBorderClass = paperMode ? 'border-[#D4D4D4]' : 'border-[#242424]';
  const panelClass = paperMode
    ? 'bg-[#FFFFFF] border-[#D4D4D4] text-[#0A0A0A]'
    : 'bg-[#111111] border-[#2A2A2A] text-[#FAFAFA]';
  const mutedClass = paperMode ? 'text-[#525252]' : 'text-[#A3A3A3]';

  const primaryBtnClass = paperMode
    ? 'bg-[#0A0A0A] text-[#FFFFFF] hover:bg-[#262626]'
    : 'bg-[#FAFAFA] text-[#090909] hover:bg-[#E5E5E5]';

  const secondaryBtnClass = paperMode
    ? 'border border-[#C4C4C4] text-[#0A0A0A] hover:bg-[#EFEFEF]'
    : 'border border-[#383838] text-[#FAFAFA] hover:bg-[#1D1D1D]';

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'play', label: 'Play Game' },
    { id: 'cpp', label: 'C++ Code' },
    { id: 'c', label: 'C Code' },
    { id: 'questions', label: 'Questions' },
  ];

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-150 ${canvasClass}`}>
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className={`border-b ${headerBorderClass}`}>
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('play');
              setGameState('TITLE_MENU');
            }}
            className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          >
            ASCII Hangman
          </button>

          {/* Zone 2: Clean Single-Line Text Navigation */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? paperMode
                        ? 'border-[#0A0A0A] text-[#0A0A0A]'
                        : 'border-[#FAFAFA] text-[#FAFAFA]'
                      : `border-transparent ${mutedClass} ${
                          paperMode ? 'hover:text-[#0A0A0A]' : 'hover:text-[#FAFAFA]'
                        }`
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleNewRound}
              className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${primaryBtnClass}`}
            >
              New Round
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Workspace Toolbar: Unboxed Stats + Functional Utility Controls */}
        <div
          className={`pb-4 border-b ${headerBorderClass} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
        >
          {/* Unboxed Tabular Score Metadata */}
          <div className={`flex items-center gap-2.5 text-xs sm:text-sm font-mono tabular-nums flex-wrap ${mutedClass}`}>
            <span>
              Solved:{' '}
              <strong className={paperMode ? 'text-[#0A0A0A]' : 'text-[#FAFAFA]'}>
                {wins}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Played:{' '}
              <strong className={paperMode ? 'text-[#0A0A0A]' : 'text-[#FAFAFA]'}>
                {played}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Streak:{' '}
              <strong className={paperMode ? 'text-[#0A0A0A]' : 'text-[#FAFAFA]'}>
                {streak}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Questions:{' '}
              <strong className={paperMode ? 'text-[#0A0A0A]' : 'text-[#FAFAFA]'}>
                {onlineMode ? `${questions.length}+` : questions.filter((q) => q.source !== 'online').length}
              </strong>
            </span>
          </div>

          {/* Workspace Controls (Online, Difficulty, Topic, Sound, Monochrome Polarity) */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setOnlineMode((prev) => !prev);
                setOnlineError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlineMode ? primaryBtnClass : secondaryBtnClass
              }`}
            >
              {isFetchingOnline ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : onlineMode ? (
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {isFetchingOnline
                  ? 'Syncing...'
                  : onlineMode
                  ? 'Online: Unlimited'
                  : 'Offline Bank'}
              </span>
            </button>
            <label className="inline-flex items-center gap-2 text-xs">
              <span className={mutedClass}>Difficulty</span>
              <select
                aria-label="Difficulty level for new rounds"
                value={selectedDifficulty}
                onChange={(e) =>
                  handleDifficultyChange(e.target.value as DifficultyLevel)
                }
                className={`h-8 px-2.5 text-xs border focus:outline-none cursor-pointer ${
                  paperMode
                    ? 'bg-[#FFFFFF] border-[#C4C4C4] text-[#0A0A0A]'
                    : 'bg-[#111111] border-[#333333] text-[#FAFAFA]'
                }`}
              >
                {DIFFICULTY_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {DIFFICULTY_CONFIGS[level].label}
                  </option>
                ))}
              </select>
            </label>

            {gameState === 'PLAYING' && selectedDifficulty !== roundDifficulty && (
              <span className={`text-xs font-mono ${mutedClass}`}>
                Applies on New Round
              </span>
            )}

            {activeTab === 'play' && gameState !== 'TITLE_MENU' && (
              <label className="inline-flex items-center gap-2 text-xs">
                <span className={mutedClass}>Topic</span>
                <select
                  value={selectedTopic}
                  onChange={(e) =>
                    handleTopicChange(e.target.value as 'All' | QuestionCategory)
                  }
                  className={`h-8 px-2.5 text-xs border focus:outline-none cursor-pointer ${
                    paperMode
                      ? 'bg-[#FFFFFF] border-[#C4C4C4] text-[#0A0A0A]'
                      : 'bg-[#111111] border-[#333333] text-[#FAFAFA]'
                  }`}
                >
                  <option value="All">All Topics</option>
                  {QUESTION_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${secondaryBtnClass}`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPaperMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${secondaryBtnClass}`}
            >
              <Contrast className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{paperMode ? 'Terminal Mode' : 'Paper Mode'}</span>
            </button>
          </div>
        </div>

        {/* Route Views */}
        {activeTab === 'play' && gameState === 'TITLE_MENU' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left: Title, Difficulty, Topic Picker & Start Action */}
            <section className={`lg:col-span-6 border ${panelClass} p-6 sm:p-8 flex flex-col justify-between gap-8`}>
              <div className="space-y-3">
                <p className={`text-xs font-mono ${mutedClass}`}>
                  Black &amp; White ASCII Edition · Basic C &amp; C++ Compatible
                </p>

                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                  ASCII HANGMAN GAME
                </h1>
              </div>

              {/* Difficulty + Topic Selector + Primary Start Button */}
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <span className={`block text-xs sm:text-sm font-medium ${mutedClass}`}>
                    Difficulty Level
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {DIFFICULTY_LEVELS.map((level) => {
                      const active = selectedDifficulty === level;
                      const cfg = DIFFICULTY_CONFIGS[level];
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => handleDifficultyChange(level)}
                          className={`px-3.5 py-2 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? paperMode
                                ? 'bg-[#0A0A0A] text-[#FFFFFF] border-[#0A0A0A]'
                                : 'bg-[#FAFAFA] text-[#090909] border-[#FAFAFA]'
                              : paperMode
                              ? 'bg-transparent text-[#525252] border-[#D4D4D4] hover:text-[#0A0A0A]'
                              : 'bg-transparent text-[#A3A3A3] border-[#2E2E2E] hover:text-[#FAFAFA]'
                          }`}
                        >
                          {cfg.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <span className={`block text-xs sm:text-sm font-medium ${mutedClass}`}>
                    Select Question Topic
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {(['All', ...QUESTION_CATEGORIES] as const).map((topic) => {
                      const active = selectedTopic === topic;
                      return (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => setSelectedTopic(topic)}
                          className={`px-3.5 py-2 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? paperMode
                                ? 'bg-[#0A0A0A] text-[#FFFFFF] border-[#0A0A0A]'
                                : 'bg-[#FAFAFA] text-[#090909] border-[#FAFAFA]'
                              : paperMode
                              ? 'bg-transparent text-[#525252] border-[#D4D4D4] hover:text-[#0A0A0A]'
                              : 'bg-transparent text-[#A3A3A3] border-[#2E2E2E] hover:text-[#FAFAFA]'
                          }`}
                        >
                          {topic === 'All' ? 'All Topics' : topic}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap pt-1">
                  <button
                    type="button"
                    onClick={handleStartGame}
                    className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${primaryBtnClass}`}
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Start Game</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('cpp')}
                    className={`inline-flex items-center gap-2 px-5 py-3.5 text-sm sm:text-base font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${secondaryBtnClass}`}
                  >
                    <span>View C++ Code</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Right: Interactive Falling-Man ASCII Preview */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              <AsciiStage
                wrongCount={previewStage}
                maxAttempts={selectedMaxAttempts}
                status="PREVIEW"
                lastEventKey={previewStage}
                lastEventType="wrong"
                paperMode={paperMode}
              />

              {/* Interactive Stage Scrubber so user can test the falling ASCII frames */}
              <div className={`border ${panelClass} px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap`}>
                <span className={`text-xs sm:text-sm ${mutedClass}`}>
                  Preview Fall Stage ({selectedDifficulty})
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {Array.from(
                    { length: selectedMaxAttempts + 1 },
                    (_, stageIdx) => {
                      const active = previewStage === stageIdx;
                      return (
                        <button
                          key={stageIdx}
                          type="button"
                          onClick={() => setPreviewStage(stageIdx)}
                          aria-label={`Preview stage ${stageIdx} wrong guesses`}
                          className={`w-8 h-8 font-mono text-xs sm:text-sm border transition-colors cursor-pointer ${
                            active
                              ? paperMode
                                ? 'bg-[#0A0A0A] text-[#FFFFFF] border-[#0A0A0A] font-semibold'
                                : 'bg-[#FAFAFA] text-[#090909] border-[#FAFAFA] font-semibold'
                              : paperMode
                              ? 'border-[#D4D4D4] text-[#525252] hover:text-[#0A0A0A]'
                              : 'border-[#2E2E2E] text-[#A3A3A3] hover:text-[#FAFAFA]'
                          }`}
                        >
                          {stageIdx}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'play' && gameState !== 'TITLE_MENU' && (
          <GamePlay
            question={currentQuestion}
            roundNumber={roundNumber}
            difficulty={roundDifficulty}
            maxAttempts={roundMaxAttempts}
            guessedLetters={guessedLetters}
            wrongLetters={wrongAttempts}
            hintRevealed={hintRevealed}
            gameState={gameState}
            lastEventKey={lastEventKey}
            lastEventType={lastEventType}
            feedbackMessage={feedbackMessage}
            paperMode={paperMode}
            onGuessLetter={handleGuessLetter}
            onGuessWord={handleGuessWord}
            onRevealHint={() => setHintRevealed(true)}
            onNextRound={handleNewRound}
            onRetryRound={handleRetryRound}
          />
        )}

        {activeTab === 'cpp' && (
          <SourceCodeView
            language="cpp"
            questions={questions}
            difficulty={selectedDifficulty}
            paperMode={paperMode}
          />
        )}

        {activeTab === 'c' && (
          <SourceCodeView
            language="c"
            questions={questions}
            difficulty={selectedDifficulty}
            paperMode={paperMode}
          />
        )}

        {activeTab === 'questions' && (
          <QuestionBankView
            questions={questions}
            paperMode={paperMode}
            isFetchingOnline={isFetchingOnline}
            onlineError={onlineError}
            onlineCount={onlineCount}
            onFetchOnline={(cat) => void loadMoreOnlineQuestions(cat)}
            onAddQuestion={handleAddQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onPlayQuestion={handlePlaySpecificQuestion}
          />
        )}
      </main>

      {/* Quiet Minimal Footer */}
      <footer className={`border-t ${headerBorderClass} py-4`}>
        <div className={`max-w-[1360px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs ${mutedClass}`}>
          <span>ASCII Hangman · Monochrome Terminal Edition</span>
          <span>Type A–Z on your keyboard to guess letters</span>
        </div>
      </footer>
    </div>
  );
}
