import { useMemo, useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import { DIFFICULTY_CONFIGS, DifficultyLevel } from '../data/asciiArt';
import { generateCppSource, generateCSource } from '../data/cppCodeGenerator';
import { HangmanQuestion } from '../data/questions';

interface SourceCodeViewProps {
  language: 'cpp' | 'c';
  questions: HangmanQuestion[];
  difficulty: DifficultyLevel;
  paperMode: boolean;
}

export default function SourceCodeView({
  language,
  questions,
  difficulty,
  paperMode,
}: SourceCodeViewProps) {
  const [copied, setCopied] = useState(false);

  const code = useMemo(
    () =>
      language === 'cpp'
        ? generateCppSource(questions, difficulty)
        : generateCSource(questions, difficulty),
    [language, questions, difficulty]
  );

  const maxAttempts = DIFFICULTY_CONFIGS[difficulty].maxAttempts;

  const filename = language === 'cpp' ? 'hangman.cpp' : 'hangman.c';
  const compileCmd =
    language === 'cpp'
      ? 'g++ -std=c++11 hangman.cpp -o hangman && ./hangman'
      : 'gcc hangman.c -o hangman && ./hangman';

  const lines = useMemo(() => code.split('\n'), [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy via temporary textarea
      const textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const panelClass = paperMode
    ? 'bg-[#FFFFFF] border-[#D4D4D4] text-[#0A0A0A]'
    : 'bg-[#111111] border-[#2A2A2A] text-[#FAFAFA]';

  const mutedClass = paperMode ? 'text-[#525252]' : 'text-[#A3A3A3]';
  const dividerClass = paperMode ? 'border-[#E5E5E5]' : 'border-[#242424]';
  const codeBgClass = paperMode ? 'bg-[#F8F8F8]' : 'bg-[#080808]';

  const primaryBtnClass = paperMode
    ? 'bg-[#0A0A0A] text-[#FFFFFF] hover:bg-[#262626]'
    : 'bg-[#FAFAFA] text-[#090909] hover:bg-[#E5E5E5]';

  const secondaryBtnClass = paperMode
    ? 'border border-[#C4C4C4] text-[#0A0A0A] hover:bg-[#EFEFEF]'
    : 'border border-[#383838] text-[#FAFAFA] hover:bg-[#1D1D1D]';

  return (
    <div className="space-y-6">
      {/* Compile Instructions & Actions */}
      <div className={`border ${panelClass} p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5`}>
        <div className="space-y-2">
          <div className={`flex items-center gap-2 text-xs ${mutedClass} flex-wrap`}>
            <span className="font-mono">{filename}</span>
            <span aria-hidden="true">·</span>
            <span>{language === 'cpp' ? 'Standard C++11' : 'Standard C99'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {difficulty} ({maxAttempts} attempts)
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{lines.length} lines</span>
            <span aria-hidden="true">·</span>
            <span>Zero external libraries</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            {language === 'cpp'
              ? 'Basic C++ Terminal Source Code'
              : 'Basic C Terminal Source Code'}
          </h2>
          <p className={`text-sm max-w-2xl ${mutedClass}`}>
            Ready-to-compile black-and-white console program containing the exact same falling-man ASCII frames, visual attempts bar, and your active question bank.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${secondaryBtnClass}`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy Code</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${primaryBtnClass}`}
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download {filename}</span>
          </button>
        </div>
      </div>

      {/* Compile & Run Command Strip */}
      <div className={`border ${panelClass} px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div className={`flex items-center gap-2 text-xs font-medium ${mutedClass}`}>
          <Terminal className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Compile and Run in Terminal</span>
        </div>
        <code className="font-mono text-xs sm:text-sm select-all overflow-x-auto">
          {compileCmd}
        </code>
      </div>

      {/* Monospace Source Listing */}
      <div className={`border ${panelClass} overflow-hidden`}>
        <div className={`px-5 py-3 border-b ${dividerClass} flex items-center justify-between text-xs ${mutedClass}`}>
          <span className="font-mono">{filename}</span>
          <span>Includes {Math.min(questions.length, language === 'cpp' ? 12 : 10)} questions</span>
        </div>

        <div className={`${codeBgClass} overflow-x-auto max-h-[640px] overflow-y-auto`}>
          <table className="w-full border-collapse font-mono text-xs sm:text-[13px] leading-relaxed">
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx}>
                  <td
                    className={`select-none text-right pr-4 pl-4 py-0.5 w-12 align-top tabular-nums opacity-45 border-r ${dividerClass}`}
                  >
                    {idx + 1}
                  </td>
                  <td className="pl-4 pr-6 py-0.5 whitespace-pre">{line || ' '}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
