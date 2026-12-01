# ASCII Hangman Game

A black-and-white monochrome ASCII art Hangman game that asks trivia and programming questions, visually drops an ASCII stick figure closer to the ground with every wrong guess, tracks remaining attempts visually, streams unlimited live questions from the internet, and exports ready-to-compile basic **C** and **C++** console source code.

## Features

- **Black & White Falling-Man ASCII Art**: Fixed-width monochrome ASCII frames depict the stick figure slipping and falling off a cliff ledge with every wrong guess, paired with a vertical altitude ruler (`80m`–`0m`) and visual remaining-attempts meter (`[ ###### ]` + `[O]` / `[X]` slots).
- **Unlimited Online Questions**: Connects directly to public internet trivia APIs ([Open Trivia Database](https://opentdb.com/) and [The Trivia API](https://the-trivia-api.com/)) to continuously stream fresh single-word questions without repeating, with automatic offline fallback to 48 built-in questions across 4 categories.
- **Difficulty Levels**: Choose between **Easy** (8 wrong attempts), **Medium** (6 wrong attempts), and **Hard** (4 wrong attempts) when starting a game or clicking **New Round**.
- **Direct Keyboard & Click Controls**: Type letters `A`–`Z` directly on your physical keyboard (non-alphabetic keys are ignored), click the on-screen monochrome QWERTY keyboard, or submit a full-word guess.
- **Custom Question Bank**: Browse questions by category, add your own custom questions, or fetch fresh batches from the internet on demand.
- **Exportable Basic C & C++ Console Code**: View, copy, or download zero-dependency `hangman.cpp` (C++11) and `hangman.c` (C99) files containing the exact same falling-man ASCII art, difficulty attempt count, visual attempts bar, and question bank.
- **Terminal & Paper Contrast Modes**: Switch between white-on-black Terminal Mode and black-on-white Paper Mode, plus toggle synthesized retro Web Audio sound effects.

## Getting Started (Web App)

### Prerequisites

- Node.js 18+ and npm

### Install & Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
```

## Compiling & Running the Basic C / C++ Versions

Download `hangman.cpp` or `hangman.c` directly from the **C++ Code** or **C Code** tab inside the app, then compile with standard `g++` or `gcc` (no external libraries required):

### C++ (C++11)

```bash
g++ -std=c++11 hangman.cpp -o hangman
./hangman
```

### C (C99)

```bash
gcc hangman.c -o hangman
./hangman
```

## Controls & Difficulty

| Setting / Input | Behavior |
| --- | --- |
| `A`–`Z` keys | Guess a letter directly during active play (non-alphabetic keys are ignored) |
| On-screen keyboard | Click any letter `A`–`Z` |
| `INPUT:` box | Submit a single letter or attempt a full-word guess |
| **Easy** | 8 allowed wrong attempts (9 ASCII stages) |
| **Medium** | 6 allowed wrong attempts (7 ASCII stages) |
| **Hard** | 4 allowed wrong attempts (5 ASCII stages) |
| **Online: On / Offline** | Toggle automatic live internet trivia fetching |

## Project Structure

```text
├── README.md
├── index.html
├── src/
│   ├── App.tsx                       # Main app state machine, global A-Z listener, online sync
│   ├── index.css                     # Tailwind CSS setup and compositor-only ASCII animations
│   ├── components/
│   │   ├── AsciiStage.tsx            # Monochrome ASCII canvas, altitude gauge & attempt meter
│   │   ├── GamePlay.tsx              # Question prompt, word slots, keyboard & round summary
│   │   ├── QuestionBankView.tsx      # Question browser, online fetcher & custom question form
│   │   └── SourceCodeView.tsx        # Copyable/downloadable C++ and C source viewer
│   ├── data/
│   │   ├── asciiArt.ts               # Falling-man ASCII art frames & difficulty configs
│   │   ├── cppCodeGenerator.ts       # Generates compilable hangman.cpp and hangman.c files
│   │   └── questions.ts              # 48 built-in questions across 4 categories
│   ├── services/
│   │   └── onlineQuestions.ts        # Live OpenTDB & The Trivia API client with filtering
│   └── utils/
│       └── sound.ts                  # Web Audio API retro terminal sound cues
```
