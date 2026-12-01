import React, { useState } from 'react';
import { Globe, Loader2, Plus, Play, Trash2 } from 'lucide-react';
import {
  HangmanQuestion,
  QUESTION_CATEGORIES,
  QuestionCategory,
} from '../data/questions';

interface QuestionBankViewProps {
  questions: HangmanQuestion[];
  paperMode: boolean;
  isFetchingOnline: boolean;
  onlineError: string | null;
  onlineCount: number;
  onFetchOnline: (topic: 'All' | QuestionCategory) => void;
  onAddQuestion: (q: Omit<HangmanQuestion, 'id' | 'isCustom'>) => void;
  onDeleteQuestion: (id: string) => void;
  onPlayQuestion: (question: HangmanQuestion) => void;
}

export default function QuestionBankView({
  questions,
  paperMode,
  isFetchingOnline,
  onlineError,
  onlineCount,
  onFetchOnline,
  onAddQuestion,
  onDeleteQuestion,
  onPlayQuestion,
}: QuestionBankViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | QuestionCategory>('All');
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [hint, setHint] = useState('');
  const [category, setCategory] = useState<QuestionCategory>('C & C++ Basics');
  const [formError, setFormError] = useState('');

  const filteredQuestions =
    selectedCategory === 'All'
      ? questions
      : questions.filter((q) => q.category === selectedCategory);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPrompt = prompt.trim();
    const cleanedAnswer = answer.trim().toUpperCase().replace(/[^A-Z]/g, '');
    const cleanedHint = hint.trim();

    if (cleanedPrompt.length < 6) {
      setFormError('Please enter a clear question (at least 6 characters).');
      return;
    }
    if (cleanedAnswer.length < 2 || cleanedAnswer.length > 18) {
      setFormError('Answer must be a single word between 2 and 18 letters (A–Z).');
      return;
    }

    onAddQuestion({
      category,
      question: cleanedPrompt,
      answer: cleanedAnswer,
      hint: cleanedHint || `Starts with "${cleanedAnswer[0]}" and has ${cleanedAnswer.length} letters.`,
    });

    setPrompt('');
    setAnswer('');
    setHint('');
    setFormError('');
  };

  const panelClass = paperMode
    ? 'bg-[#FFFFFF] border-[#D4D4D4] text-[#0A0A0A]'
    : 'bg-[#111111] border-[#2A2A2A] text-[#FAFAFA]';

  const mutedClass = paperMode ? 'text-[#525252]' : 'text-[#A3A3A3]';
  const dividerClass = paperMode ? 'border-[#E5E5E5]' : 'border-[#242424]';
  const inputClass = paperMode
    ? 'bg-[#FAFAFA] border-[#C4C4C4] text-[#0A0A0A] focus:border-[#0A0A0A]'
    : 'bg-[#090909] border-[#333333] text-[#FAFAFA] focus:border-[#FAFAFA]';

  const primaryBtnClass = paperMode
    ? 'bg-[#0A0A0A] text-[#FFFFFF] hover:bg-[#262626]'
    : 'bg-[#FAFAFA] text-[#090909] hover:bg-[#E5E5E5]';

  const secondaryBtnClass = paperMode
    ? 'border border-[#C4C4C4] text-[#0A0A0A] hover:bg-[#EFEFEF]'
    : 'border border-[#383838] text-[#FAFAFA] hover:bg-[#1D1D1D]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Add Custom Question Form */}
      <section className={`lg:col-span-4 border ${panelClass} p-5 sm:p-6`}>
        <h2 className="text-lg font-bold tracking-tight">Add a Custom Question</h2>
        <p className={`mt-1 text-sm ${mutedClass}`}>
          New questions become immediately playable and are synced into the downloadable C and C++ code.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="custom-category" className="block text-xs font-medium">
              Topic Category
            </label>
            <select
              id="custom-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as QuestionCategory)}
              className={`w-full h-10 px-3 text-sm border focus:outline-none ${inputClass}`}
            >
              {QUESTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="custom-question" className="block text-xs font-medium">
              Question Prompt
            </label>
            <textarea
              id="custom-question"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Which keyword stops a loop immediately in C and C++?"
              className={`w-full p-3 text-sm border focus:outline-none resize-none ${inputClass}`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="custom-answer" className="block text-xs font-medium">
              Answer Word (Letters A–Z only)
            </label>
            <input
              id="custom-answer"
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="e.g., BREAK"
              className={`w-full h-10 px-3 font-mono text-sm uppercase border focus:outline-none ${inputClass}`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="custom-hint" className="block text-xs font-medium">
              Optional Hint
            </label>
            <input
              id="custom-hint"
              type="text"
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="e.g., Also used inside switch statements."
              className={`w-full h-10 px-3 text-sm border focus:outline-none ${inputClass}`}
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium underline underline-offset-2">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className={`w-full inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${primaryBtnClass}`}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add to Question Bank</span>
          </button>
        </form>
      </section>

      {/* Browse & Launch Questions */}
      <section className={`lg:col-span-8 border ${panelClass}`}>
        <div className={`p-5 sm:p-6 border-b ${dividerClass} space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight">Question Bank</h2>
              <p className={`text-xs mt-1 tabular-nums ${mutedClass}`}>
                Showing {filteredQuestions.length} of {questions.length} questions
                {onlineCount > 0 ? ` · ${onlineCount} loaded from internet` : ''}
              </p>
            </div>

            <button
              type="button"
              disabled={isFetchingOnline}
              onClick={() => onFetchOnline(selectedCategory)}
              className={`inline-flex items-center justify-center gap-2 px-4 h-9 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-wait ${primaryBtnClass}`}
            >
              {isFetchingOnline ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Fetching Online...</span>
                </>
              ) : (
                <>
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Fetch More Online</span>
                </>
              )}
            </button>
          </div>

          {onlineError && (
            <p role="alert" className={`text-xs ${mutedClass}`}>
              {onlineError}
            </p>
          )}

          {/* Functional Category Filter Tabs */}
          <div className="flex items-center gap-1 flex-wrap">
            {(['All', ...QUESTION_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? paperMode
                        ? 'bg-[#0A0A0A] text-[#FFFFFF] border-[#0A0A0A]'
                        : 'bg-[#FAFAFA] text-[#090909] border-[#FAFAFA]'
                      : paperMode
                      ? 'bg-transparent text-[#525252] border-[#D4D4D4] hover:text-[#0A0A0A]'
                      : 'bg-transparent text-[#A3A3A3] border-[#2C2C2C] hover:text-[#FAFAFA]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`divide-y ${dividerClass}`}>
          {filteredQuestions.map((item, idx) => (
            <div
              key={item.id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className={`flex items-center gap-2 text-xs ${mutedClass}`}>
                  <span className="font-mono tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {item.answer.length} letters
                  </span>
                  {item.source === 'online' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Online</span>
                    </>
                  )}
                  {item.isCustom && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Custom</span>
                    </>
                  )}
                </div>
                <p className="text-sm font-medium leading-snug">{item.question}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onPlayQuestion(item)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${secondaryBtnClass}`}
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play</span>
                </button>
                {item.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteQuestion(item.id)}
                    aria-label="Delete custom question"
                    className={`inline-flex items-center justify-center w-8 h-8 border transition-colors cursor-pointer ${secondaryBtnClass}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
