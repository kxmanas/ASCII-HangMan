import {
  DIFFICULTY_CONFIGS,
  DifficultyLevel,
  RESCUED_STAGE,
  getFallingManStagesForAttempts,
} from './asciiArt';
import { HangmanQuestion } from './questions';

function escapeCString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ');
}

function formatArtArrayForCpp(artLines: string[]): string {
  return artLines.map((line) => `        "${escapeCString(line)}\\n"`).join('\n');
}

function formatArtArrayForC(artLines: string[]): string {
  return artLines.map((line) => `        "${escapeCString(line)}\\n"`).join('\n');
}

export function generateCppSource(
  questions: HangmanQuestion[],
  difficulty: DifficultyLevel = 'Medium'
): string {
  const maxAttempts = DIFFICULTY_CONFIGS[difficulty].maxAttempts;
  const stages = getFallingManStagesForAttempts(maxAttempts);
  const includedQuestions = questions.slice(0, 12);

  const stagesBlock = stages
    .map(
      (stage) =>
        `    // Stage ${stage.wrongCount}: ${stage.label}\n    (\n${formatArtArrayForCpp(stage.art)}\n    )`
    )
    .join(',\n');

  const rescuedBlock = formatArtArrayForCpp(RESCUED_STAGE.art);

  const questionsBlock = includedQuestions
    .map(
      (q) =>
        `    {\n        "${escapeCString(q.question)}",\n        "${escapeCString(q.answer.toUpperCase())}",\n        "${escapeCString(q.hint)}"\n    }`
    )
    .join(',\n');

  return `/*
 * ASCII Hangman — Falling Man Edition (Basic C++)
 * Pure monochrome terminal ASCII graphics, zero external libraries.
 *
 * Compile: g++ -std=c++11 hangman.cpp -o hangman
 * Run:     ./hangman
 */

#include <iostream>
#include <string>
#include <vector>
#include <cctype>
#include <cstdlib>
#include <ctime>

using namespace std;

const int MAX_ATTEMPTS = ${maxAttempts}; // Difficulty: ${difficulty}

struct QuestionItem {
    string prompt;
    string answer;
    string hint;
};

// ${stages.length} black-and-white ASCII art stages: each wrong guess drops the man lower.
const string FALLING_STAGES[MAX_ATTEMPTS + 1] = {
${stagesBlock}
};

const string RESCUED_ART =
${rescuedBlock};

void clearScreen() {
#ifdef _WIN32
    system("cls");
#else
    system("clear");
#endif
}

void drawAttemptsMeter(int remaining) {
    cout << "Attempts Left: [ ";
    for (int i = 0; i < MAX_ATTEMPTS; ++i) {
        cout << (i < remaining ? '#' : '.');
    }
    cout << " ] " << remaining << "/" << MAX_ATTEMPTS << "   ";

    for (int i = 0; i < MAX_ATTEMPTS; ++i) {
        cout << (i < remaining ? "[O]" : "[X]");
        if (i < MAX_ATTEMPTS - 1) cout << ' ';
    }
    cout << "\\n\\n";
}

bool containsChar(const string& text, char ch) {
    return text.find(ch) != string::npos;
}

int main() {
    srand(static_cast<unsigned int>(time(nullptr)));

    vector<QuestionItem> bank = {
${questionsBlock}
    };

    int wins = 0;
    int rounds = 0;
    char playAgain = 'Y';

    while (toupper(playAgain) == 'Y') {
        const QuestionItem& current = bank[rounds % bank.size()];
        rounds++;

        string word = current.answer;
        string guessed(word.size(), '_');
        string wrongLetters = "";
        string allGuessed = "";
        int wrongCount = 0;
        bool hintUsed = false;

        while (wrongCount < MAX_ATTEMPTS && guessed != word) {
            clearScreen();
            cout << "====================================\\n";
            cout << "   ASCII HANGMAN  |  WINS: " << wins << "\\n";
            cout << "====================================\\n\\n";

            cout << FALLING_STAGES[wrongCount] << "\\n";
            drawAttemptsMeter(MAX_ATTEMPTS - wrongCount);

            cout << "Question: " << current.prompt << "\\n";
            if (hintUsed) {
                cout << "Hint:     " << current.hint << "\\n";
            }
            cout << "\\nWord:     ";
            for (size_t i = 0; i < guessed.size(); ++i) {
                cout << guessed[i] << ' ';
            }
            cout << "\\n";

            cout << "Wrong:    " << (wrongLetters.empty() ? "(none)" : wrongLetters) << "\\n";
            cout << "\\nEnter a letter (A-Z), or '?' for a hint: ";

            string input;
            cin >> input;
            if (input.empty()) continue;

            char ch = static_cast<char>(toupper(static_cast<unsigned char>(input[0])));
            if (ch == '?') {
                hintUsed = true;
                continue;
            }
            if (!isalpha(static_cast<unsigned char>(ch))) {
                continue;
            }
            if (containsChar(allGuessed, ch)) {
                continue;
            }
            allGuessed += ch;

            bool found = false;
            for (size_t i = 0; i < word.size(); ++i) {
                if (word[i] == ch) {
                    guessed[i] = ch;
                    found = true;
                }
            }

            if (!found) {
                wrongCount++;
                if (!wrongLetters.empty()) wrongLetters += ' ';
                wrongLetters += ch;
            }
        }

        clearScreen();
        if (guessed == word) {
            wins++;
            cout << RESCUED_ART << "\\n";
            drawAttemptsMeter(MAX_ATTEMPTS - wrongCount);
            cout << "YOU SAVED HIM! Answer: " << word << "\\n";
        } else {
            cout << FALLING_STAGES[MAX_ATTEMPTS] << "\\n";
            drawAttemptsMeter(0);
            cout << "THE MAN FELL! Correct answer: " << word << "\\n";
        }

        cout << "\\nPlay next question? (Y/N): ";
        cin >> playAgain;
    }

    cout << "\\nFinal Score: " << wins << " / " << rounds << " solved. Goodbye!\\n";
    return 0;
}
`;
}

export function generateCSource(
  questions: HangmanQuestion[],
  difficulty: DifficultyLevel = 'Medium'
): string {
  const maxAttempts = DIFFICULTY_CONFIGS[difficulty].maxAttempts;
  const stages = getFallingManStagesForAttempts(maxAttempts);
  const includedQuestions = questions.slice(0, 10);

  const stagesBlock = stages
    .map(
      (stage) =>
        `    /* Stage ${stage.wrongCount}: ${stage.label} */\n${formatArtArrayForC(stage.art)}`
    )
    .join(',\n');

  const rescuedBlock = formatArtArrayForC(RESCUED_STAGE.art);

  const questionsBlock = includedQuestions
    .map(
      (q) =>
        `    {\n        "${escapeCString(q.question)}",\n        "${escapeCString(q.answer.toUpperCase())}",\n        "${escapeCString(q.hint)}"\n    }`
    )
    .join(',\n');

  return `/*
 * ASCII Hangman — Falling Man Edition (Basic C)
 * Standard C99 monochrome console game with ASCII art graphics.
 *
 * Compile: gcc hangman.c -o hangman
 * Run:     ./hangman
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>

#define MAX_ATTEMPTS ${maxAttempts} /* Difficulty: ${difficulty} */
#define NUM_QUESTIONS ${includedQuestions.length}

typedef struct {
    const char *prompt;
    const char *answer;
    const char *hint;
} Question;

/* ${stages.length} black-and-white ASCII art stages: each wrong guess drops the man lower. */
static const char *FALLING_STAGES[MAX_ATTEMPTS + 1] = {
${stagesBlock}
};

static const char *RESCUED_ART =
${rescuedBlock};

static const Question QUESTIONS[NUM_QUESTIONS] = {
${questionsBlock}
};

void clear_screen(void) {
#ifdef _WIN32
    system("cls");
#else
    system("clear");
#endif
}

void draw_attempts_meter(int remaining) {
    int i;
    printf("Attempts Left: [ ");
    for (i = 0; i < MAX_ATTEMPTS; i++) {
        putchar(i < remaining ? '#' : '.');
    }
    printf(" ] %d/%d   ", remaining, MAX_ATTEMPTS);

    for (i = 0; i < MAX_ATTEMPTS; i++) {
        printf("%s%s", (i < remaining ? "[O]" : "[X]"), (i < MAX_ATTEMPTS - 1 ? " " : ""));
    }
    printf("\\n\\n");
}

int main(void) {
    int round = 0;
    int wins = 0;
    char again = 'Y';

    while (toupper((unsigned char)again) == 'Y') {
        const Question q = QUESTIONS[round % NUM_QUESTIONS];
        int len = (int)strlen(q.answer);
        char guessed[64];
        int used[26] = {0};
        char wrong_list[32] = "";
        int wrong_len = 0;
        int wrong_count = 0;
        int revealed = 0;
        int show_hint = 0;
        int i;

        for (i = 0; i < len && i < 63; i++) {
            guessed[i] = '_';
        }
        guessed[len] = '\\0';
        round++;

        while (wrong_count < MAX_ATTEMPTS && revealed < len) {
            char input[32];
            char ch;
            int found = 0;

            clear_screen();
            printf("====================================\\n");
            printf("   ASCII HANGMAN (C)  |  WINS: %d\\n", wins);
            printf("====================================\\n\\n");

            printf("%s\\n", FALLING_STAGES[wrong_count]);
            draw_attempts_meter(MAX_ATTEMPTS - wrong_count);

            printf("Question: %s\\n", q.prompt);
            if (show_hint) {
                printf("Hint:     %s\\n", q.hint);
            }

            printf("\\nWord:     ");
            for (i = 0; i < len; i++) {
                printf("%c ", guessed[i]);
            }
            printf("\\nWrong:    %s\\n", wrong_len > 0 ? wrong_list : "(none)");
            printf("\\nEnter a letter (A-Z), or '?' for a hint: ");

            if (scanf("%31s", input) != 1) {
                break;
            }

            ch = (char)toupper((unsigned char)input[0]);
            if (ch == '?') {
                show_hint = 1;
                continue;
            }
            if (!isalpha((unsigned char)ch)) {
                continue;
            }
            if (used[ch - 'A']) {
                continue;
            }
            used[ch - 'A'] = 1;

            for (i = 0; i < len; i++) {
                if (q.answer[i] == ch) {
                    guessed[i] = ch;
                    revealed++;
                    found = 1;
                }
            }

            if (!found) {
                wrong_count++;
                if (wrong_len < 30) {
                    if (wrong_len > 0) wrong_list[wrong_len++] = ' ';
                    wrong_list[wrong_len++] = ch;
                    wrong_list[wrong_len] = '\\0';
                }
            }
        }

        clear_screen();
        if (revealed == len) {
            wins++;
            printf("%s\\n", RESCUED_ART);
            draw_attempts_meter(MAX_ATTEMPTS - wrong_count);
            printf("YOU SAVED HIM! Answer: %s\\n", q.answer);
        } else {
            printf("%s\\n", FALLING_STAGES[MAX_ATTEMPTS]);
            draw_attempts_meter(0);
            printf("THE MAN FELL! Correct answer: %s\\n", q.answer);
        }

        printf("\\nPlay next question? (Y/N): ");
        if (scanf(" %c", &again) != 1) {
            break;
        }
    }

    printf("\\nFinal Score: %d / %d solved. Goodbye!\\n", wins, round);
    return 0;
}
`;
}
