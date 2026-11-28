# The Practice Street stack, in plain English

The goal: one simple website that works well on an older phone, can work with no
internet once loaded, stores nothing personal, and can be built by a small team in
a hackathon.

## The pieces

| Piece | What it is | Why we use it |
| --- | --- | --- |
| **React** | A JavaScript library for building screens out of reusable pieces called components. | Each step of a lesson is one screen. We write a `StepScreen` once and reuse it everywhere. The PRACTICE banner is one component placed on every page, so it can never be forgotten. |
| **Vite** | The tool that runs the site on your laptop while you code (`npm run dev`) and bundles it for the web (`npm run build`). | Fast, almost no setup, and it is the standard way to start a React project today. |
| **JavaScript** (not TypeScript) | The language. | One less thing to learn during a hackathon. We can add TypeScript later. |
| **Plain CSS** | Styling. | We need big text, strong contrast and big tap targets. A few CSS variables (`--text-size`, `--tap-size`) do that, and a "larger text" switch just changes them. |
| **PWA (vite-plugin-pwa)** | "Progressive Web App": a website the phone can save to the home screen, with a *service worker* that keeps a copy of the files on the phone. | This is what makes it work offline, for example in a library with poor Wi-Fi. No app store needed. |
| **localStorage + word code** | localStorage is a small storage box inside the browser on that phone. | Progress is saved on the learner's own phone. To move to another phone, or to keep a record on paper, progress is turned into a word code like `blue-otter-42`. Typing the code back in restores progress. No name, email or account, ever. |
| **Pre-generated ElevenLabs audio** | A script in `scripts/` sends our *lesson text* (never learner data) to ElevenLabs once and saves MP3 files into `app/public/audio/`. | The app just plays normal MP3 files, so it works offline, costs nothing per learner, and the ElevenLabs key never ships in the app. |
| **Node + Express server** (`server/`) | A small program that answers requests from the app. | Only needed for tutor mode. A tutor makes a room code, learners join it, and the server keeps anonymous counts like "3 of 8 finished sign-in". Everything else in the app works without it. |
| **PostgreSQL** (optional) | A database: a program that stores tables of data safely on disk. | Keeps tutor rooms even if the server restarts. Three tables: `rooms`, `learners` (just a random ID) and `completions` (which lessons). No names, ever. If there's no database, the server keeps rooms in memory instead. |
| **Hand-written WebGL 3D** (`src/three-d/`) | A small 3D engine (shapes, soft light, shadows, camera) written for this app. | Makes the street feel alive without three.js (about 150 KB). Pauses off screen, still with "Fewer animations", hidden in High contrast, skipped on phones without 3D. |
| **Browser speech recognition** (Talk to Penny) | The browser's built-in `SpeechRecognition`. | Lets learners answer out loud. The browser sends the audio to Google or Apple to understand it, so learners are asked first, and the app never keeps what they said. Simple matching of answers like "that's dodgy" or "not a scam" happens on the phone (`listen.js`). |
| **ElevenLabs Agents** (Penny) | A voice AI that listens, understands and talks back, run by ElevenLabs. Created once by `scripts/create-penny-agent.mjs`. | Makes Talk to Penny a real conversation: for each question it gets the scenario (`src/content/scenarios.js`), answers the learner's questions, asks again when unsure, and calls our `give_answer` tool when it hears an answer. Same voice as the lessons, and it uses the ElevenLabs plan we already pay for. The server hands out one-time links, so the key stays on the server. If it's not set up or offline, the app falls back to `listen.js`. |
| **Self-hosted fonts** (`@fontsource`) | Font files bundled into the app. | Atkinson Hyperlegible (made for low-vision readers) everywhere, so every phone looks the same; OpenDyslexic as an option; Fraunces only on the printed certificate. Bundled so they work offline. |

## How the parts talk to each other

```
Learner's phone                                   Team laptop (once)
┌──────────────────────────────┐                  ┌───────────────────────────┐
│ React app (cached offline)   │                  │ scripts/generate-audio    │
│  - lessons, practice phone   │                  │  reads src/content text   │
│  - plays MP3s from /audio    │◀── MP3 files ────│  calls ElevenLabs with    │
│  - progress in localStorage  │                  │  the key from .env        │
│  - word code blue-otter-42   │                  └───────────────────────────┘
└──────────────┬───────────────┘
               │ only in tutor mode: "room ABC123, step sign-in done"
               ▼
┌──────────────────────────────┐
│ server/ (Express)            │──▶ tutor screen: "3 of 8 finished sign-in"
│   └─ PostgreSQL or memory    │
└──────────────────────────────┘
```

## Words in one place

All lesson text lives in `app/src/content/`. The screens read it, and the audio
script reads the same text to make MP3s. Changing a sentence means changing it once,
then re-running the audio script. This also makes extra languages easier later
(`audio/cy/`, `audio/pl/`, and so on).

## What we are deliberately not using

- **No login system and no learner database.** The brief says no accounts and no personal data. The only database is for tutor rooms, and it holds anonymous counts.
- **No live ElevenLabs calls for lessons.** Lesson audio is pre-made. The one exception is Talk to Penny's agent, which the learner agrees to first.
- **No open-ended AI chatbot.** Penny's agent only talks about the question on screen, in short plain sentences, and each chat is short. It is optional: with no `ELEVENLABS_AGENT_ID`, nothing is sent to ElevenLabs while learning.
- **No real SMS or email.** Codes and scam texts appear on the on-screen practice phone.

## Hosting (for the demo)

- The app is just static files after `npm run build`, so any free static host works (Netlify, Vercel, GitHub Pages).
- The tutor server needs a small free Node host (for example Render or Railway). For the demo it can also just run on a laptop.
