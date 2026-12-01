import React, { useEffect, useRef, useState } from 'react';
import { Lightbulb, RotateCcw, ArrowRight, CornerDownLeft } from 'lucide-react';
import { DifficultyLevel } from '../data/asciiArt';
import { HangmanQuestion } from '../data/questions';
import AsciiStage from './AsciiStage';

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

interface GamePlayProps {
  question: HangmanQuestion;
  roundNumber: number;
  difficulty: DifficultyLevel;
  maxAttempts: number;
  guessedLetters: string[];
  wrongLetters: string[];
  hintRevealed: boolean;
  gameState: 'PLAYING' | 'ROUND_WON' | 'ROUND_LOST';
  lastEventKey: number;
  lastEventType: 'none' | 'correct' | 'wrong';
  feedbackMessage: string;
  paperMode: boolean;
  onGuessLetter: (letter: string) => void;
  onGuessWord: (word: string) => void;
  onRevealHint: () => void;
  onNextRound: () => void;
  onRetryRound: () => void;
}

export default function GamePlay({
  question,
  roundNumber,
  difficulty,
  maxAttempts,
  guessedLetters,
  wrongLetters,
  hintRevealed,
  gameState,
  lastEventKey,
  lastEventType,
  feedbackMessage,
  paperMode,
  onGuessLetter,
  onGuessWord,
  onRevealHint,
  onNextRound,
  onRetryRound,
}: GamePlayProps) {
  const [wordGuessInput, setWordGuessInput] = useState('');
  const wordInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedAnswer = question.answer.toUpperCase();
  const wrongCount = wrongLetters.length;
  const remainingAttempts = maxAttempts - wrongCount;

  // Reset local word input when question changes
  useEffect(() => {
    setWordGuessInput('');
  }, [question.id, roundNumber]);

  const handleWordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (gameState !== 'PLAYING') return;
    const cleaned = wordGuessInput.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (!cleaned) return;

    if (cleaned.length === 1) {
      onGuessLetter(cleaned);
    } else {
      onGuessWord(cleaned);
    }
    setWordGuessInput('');
    wordInputRef.current?.blur();
  };

  const panelClass = paperMode
    ? 'bg-[#FFFFFF] border-[#D4D4D4] text-[#0A0A0A]'
    : 'bg-[#111111] border-[#2A2A2A] text-[#FAFAFA]';

  const mutedClass = paperMode ? 'text-[#525252]' : 'text-[#A3A3A3]';
  const dividerClass = paperMode ? 'border-[#E5E5E5]' : 'border-[#242424]';
  const subtleBgClass = paperMode ? 'bg-[#F5F5F5]' : 'bg-[#171717]';

  const primaryBtnClass = paperMode
    ? 'bg-[#0A0A0A] text-[#FFFFFF] hover:bg-[#262626]'
    : 'bg-[#FAFAFA] text-[#090909] hover:bg-[#E5E5E5]';

  const secondaryBtnClass = paperMode
    ? 'border border-[#C4C4C4] text-[#0A0A0A] hover:bg-[#EFEFEF]'
    : 'border border-[#383838] text-[#FAFAFA] hover:bg-[#1D1D1D]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
      {/* Left Column: Black & White Falling Man ASCII Stage */}
      <div className="lg:col-span-6 flex flex-col">
        <AsciiStage
          wrongCount={wrongCount}
          maxAttempts={maxAttempts}
          status={gameState}
          lastEventKey={lastEventKey}
          lastEventType={lastEventType}
          paperMode={paperMode}
        />
      </div>

      {/* Right Column: Question Prompt, Word Slots, Terminal Input & Monochrome Keyboard */}
      <section
        aria-label="Question and Guessing Console"
        className={`lg:col-span-6 border ${panelClass} flex flex-col justify-between`}
      >
        {/* Question Header & Prompt */}
        <div className={`p-6 sm:p-7 border-b ${dividerClass}`}>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className={`flex items-center gap-2 text-xs sm:text-sm ${mutedClass} flex-wrap`}>
              <span className="font-mono tabular-nums">Round {roundNumber}</span>
              <span aria-hidden="true">·</span>
              <span>{difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{question.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{normalizedAnswer.length} letters</span>
              {question.source === 'online' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Online</span>
                </>
              )}
            </div>

            {gameState === 'PLAYING' && !hintRevealed && (
              <button
                type="button"
                onClick={onRevealHint}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${secondaryBtnClass}`}
              >
                <Lightbulb className="w-4 h-4" aria-hidden="true" />
                <span>Show Hint</span>
              </button>
            )}
          </div>

          <h2 className="mt-4 text-2xl sm:text-3xl font-bold leading-snug tracking-tight">
            {question.question}
          </h2>

          {hintRevealed && (
            <p className={`mt-4 text-sm sm:text-base ${mutedClass}`}>
              <span className="font-semibold">Hint:</span> {question.hint}
            </p>
          )}
        </div>

        {/* Word Slots & Wrong Letters */}
        <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-7">
          <div>
            {/* Letter Blanks */}
            <div
              className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-3.5 py-4"
              aria-label="Answer word slots"
            >
              {normalizedAnswer.split('').map((char, index) => {
                const isGuessed = guessedLetters.includes(char);
                const isRevealedOnLoss = gameState === 'ROUND_LOST' && !isGuessed;
                const displayChar =
                  isGuessed || gameState !== 'PLAYING' ? char : '_';

                return (
                  <div
                    key={`${question.id}-${index}`}
                    className={`w-12 h-14 sm:w-14 sm:h-16 flex items-center justify-center font-mono text-3xl sm:text-4xl font-bold border-b-2 transition-transform duration-150 ${
                      isGuessed
                        ? paperMode
                          ? 'border-[#0A0A0A] text-[#0A0A0A]'
                          : 'border-[#FAFAFA] text-[#FAFAFA]'
                        : isRevealedOnLoss
                        ? paperMode
                          ? 'border-dashed border-[#737373] text-[#737373]'
                          : 'border-dashed border-[#737373] text-[#8A8A8A]'
                        : paperMode
                        ? 'border-[#BDBDBD] text-[#BDBDBD]'
                        : 'border-[#404040] text-[#404040]'
                    }`}
                  >
                    {displayChar}
                  </div>
                );
              })}
            </div>

            {/* Wrong Guesses List & Feedback */}
            <div className={`mt-4 flex items-center justify-between gap-4 flex-wrap text-sm font-mono ${mutedClass}`}>
              <div>
                <span>Missed Letters: </span>
                <span className={wrongLetters.length > 0 ? (paperMode ? 'text-[#0A0A0A] font-semibold' : 'text-[#FAFAFA] font-semibold') : ''}>
                  {wrongLetters.length > 0 ? wrongLetters.join('  ') : 'None'}
                </span>
              </div>
              {feedbackMessage && (
                <span role="status" className={paperMode ? 'text-[#0A0A0A]' : 'text-[#FAFAFA]'}>
                  {feedbackMessage}
                </span>
              )}
            </div>
          </div>

          {/* Active State: On-Screen Keyboard + Terminal Word Input */}
          {gameState === 'PLAYING' ? (
            <div className="space-y-6">
              {/* Monochrome QWERTY Keyboard */}
              <div className="space-y-2.5" role="group" aria-label="Letter keyboard">
                {KEYBOARD_ROWS.map((row, rowIndex) => (
                  <div
                    key={rowIndex}
                    className="flex items-center justify-center gap-1.5 sm:gap-2"
                  >
                    {row.map((letter) => {
                      const alreadyTried = guessedLetters.includes(letter);
                      const isCorrect =
                        alreadyTried && normalizedAnswer.includes(letter);
                      const isWrong =
                        alreadyTried && !normalizedAnswer.includes(letter);

                      let keyStyle = paperMode
                        ? 'bg-[#FFFFFF] border-[#BDBDBD] text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#FFFFFF] hover:border-[#0A0A0A]'
                        : 'bg-[#151515] border-[#333333] text-[#FAFAFA] hover:bg-[#FAFAFA] hover:text-[#090909] hover:border-[#FAFAFA]';

                      if (isCorrect) {
                        keyStyle = paperMode
                          ? 'bg-[#0A0A0A] border-[#0A0A0A] text-[#FFFFFF] cursor-default'
                          : 'bg-[#FAFAFA] border-[#FAFAFA] text-[#090909] cursor-default';
                      } else if (isWrong) {
                        keyStyle = paperMode
                          ? 'bg-[#F4F4F4] border-[#E5E5E5] text-[#A3A3A3] line-through cursor-default'
                          : 'bg-[#0C0C0C] border-[#222222] text-[#4D4D4D] line-through cursor-default';
                      }

                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={alreadyTried}
                          onClick={() => onGuessLetter(letter)}
                          aria-label={`Guess letter ${letter}`}
                          className={`min-w-[32px] sm:min-w-[48px] xl:min-w-[52px] h-12 sm:h-14 font-mono text-base sm:text-lg font-semibold border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                            paperMode
                              ? 'focus-visible:outline-[#0A0A0A]'
                              : 'focus-visible:outline-[#FAFAFA]'
                          } ${alreadyTried ? '' : 'cursor-pointer'} ${keyStyle}`}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Optional Terminal Prompt for Single Letter or Full Word Guess */}
              <form
                onSubmit={handleWordSubmit}
                className={`pt-5 border-t ${dividerClass} flex flex-col sm:flex-row items-stretch sm:items-center gap-3`}
              >
                <label htmlFor="terminal-guess-input" className="sr-only">
                  Type a letter or full word guess
                </label>
                <div
                  className={`flex-1 flex items-center gap-2.5 px-4 h-12 border ${
                    paperMode
                      ? 'bg-[#FAFAFA] border-[#C4C4C4] focus-within:border-[#0A0A0A]'
                      : 'bg-[#0A0A0A] border-[#333333] focus-within:border-[#FAFAFA]'
                  }`}
                >
                  <span className={`font-mono text-xs sm:text-sm select-none ${mutedClass}`}>
                    INPUT:
                  </span>
                  <input
                    ref={wordInputRef}
                    id="terminal-guess-input"
                    type="text"
                    value={wordGuessInput}
                    onChange={(e) => setWordGuessInput(e.target.value)}
                    placeholder="Type a letter or full answer..."
                    autoComplete="off"
                    className="w-full bg-transparent font-mono text-sm sm:text-base uppercase focus:outline-none placeholder:normal-case"
                  />
                </div>
                <button
                  type="submit"
                  className={`inline-flex items-center justify-center gap-2 px-5 h-12 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${primaryBtnClass}`}
                >
                  <span>Submit Guess</span>
                  <CornerDownLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          ) : (
            /* End-of-Round Summary Panel */
            <div className={`p-6 border ${dividerClass} ${subtleBgClass} space-y-4`}>
              <div className="space-y-1.5">
                <h3 className="text-xl font-bold tracking-tight">
                  {gameState === 'ROUND_WON'
                    ? 'Rescued — Question Solved'
                    : 'The Man Fell — Out of Attempts'}
                </h3>
                <p className={`text-sm sm:text-base ${mutedClass}`}>
                  {gameState === 'ROUND_WON'
                    ? `You answered "${normalizedAnswer}" with ${remainingAttempts} of ${maxAttempts} attempts remaining.`
                    : `The correct answer was "${normalizedAnswer}". Try the next question or replay this round.`}
                </p>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={onNextRound}
                  className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${primaryBtnClass}`}
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onRetryRound}
                  className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${secondaryBtnClass}`}
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Play Again</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
