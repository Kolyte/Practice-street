# Practice Street

> Make your mistakes on Practice Street, not on your real bank.

A pretend high street of fictional online services (Penny Bank, Oakfield Surgery,
Corner Market) where learners rehearse everyday online tasks safely. Everything
here is **PRACTICE**: no real bank, no real NHS, no accounts, no personal data.

See [docs/STACK.md](docs/STACK.md) for how the project is built and why.

## Run it on your laptop

You need [Node.js](https://nodejs.org) (version 20 or newer).

```bash
cd app
npm install      # first time only: downloads React, Vite and friends
npm run dev      # starts the site, then open the link it prints
```

To try it on your phone, run `npm run dev -- --host` and open the "Network" link
on a phone on the same Wi-Fi.

## Tutor mode (needs the small server)

Learners can practise without it. Tutor mode needs the server in `server/`, running
in a second terminal:

```bash
cd server
npm install      # first time only
npm start        # runs on http://localhost:3001
```

The app (`npm run dev`) passes anything starting with `/api` to this server.

**Where rooms are stored:**

- **No setup:** with no `DATABASE_URL` in `.env`, rooms live in the server's memory and
  vanish when it stops. Fine for a demo.
- **PostgreSQL:** start a local database with Docker, then add the `DATABASE_URL` line
  from `.env.example` to your `.env`:

  ```bash
  docker compose up -d     # from the main Practice-street folder
  ```

  No Docker? Install PostgreSQL ([postgresql.org/download](https://www.postgresql.org/download/)),
  make a user and database called `practice` / `practice_street`, and use the same URL.
  The server creates its tables itself (see `server/schema.sql`) and prints which
  storage it is using when it starts.

Only anonymous data is stored: a random ID per learner's phone and which lessons
they've finished. Rooms are deleted when the tutor ends them, or after 24 hours.

## What works so far (Margaret's demo journey)

1. Welcome from Penny, the friendly coin, with read-aloud and "Make it easier" settings
   (text size, colours, dyslexia-friendly lettering, line spacing, fewer animations)
2. The high street: a 3D street you can tap to walk into each shop (the camera glides up to the
   door). Shops light up once you've started them and get a gold plaque when finished. The same
   shops are listed underneath for screen readers and anyone who prefers a list
3. Penny Bank, which looks and works like a real UK banking app (`services/penny-bank/BankApp.jsx`):
   open an account, see your balance and recent payments, and "Pay someone". Paying a new payee
   from a text shows the real "name doesn't match" check and the "has anyone asked you to pay?"
   questions banks use. Pick a username, make a strong password with live coaching. The checker
   (`src/components/passwordCheck.js`) works like real ones: it spots names (yours or anyone's),
   everyday words, well-known passwords (even as "P@ssw0rd"), keyboard patterns, repeats, years
   and dates, and says how long a computer would take to guess it
4. A code arrives on the on-screen practice phone, and you type it in
5. Two texts: one scam, one real. You decide which is which
6. Forgotten password: find the link, get a reset code, choose a new password
7. Spot the scam call: three calls, each trickier than the last. "Lily" asks for your
   code, "Sam from Broadband Support" wants into your computer, and "Claire" (with a
   faked "Penny Bank" caller name) wants your savings moved to a "safe account". Only
   finished when all three end safely
8. Corner Market: real deal or fake offer?
9. Practise more (`/practise`): rounds of 5 extra examples from 17 texts, emails, social media
   posts, voicemails and offers, some scams and some real (`src/content/examples.js`). Unseen ones
   come first. A wrong answer is explained first, then gets a "good try".
10. A lesson only counts as finished when every answer in it is right. Otherwise it ends with
    "Almost there", the ones to look at again, and "Try again" (`components/LessonRetry.jsx`).
    Unfinished lessons aren't ticked on the street, in the progress code or on the certificate
11. Progress word code (like `blue-otter-42`), a stamp card, and a printable certificate
12. Tutor mode: a room code like `PEAR-27` and live, anonymous totals for the group
13. Talk to Percy: answer "real or scam?" questions (and the scam call) out loud. With
    Percy's ElevenLabs agent set up, it's a real conversation: he works out what you meant,
    answers questions like "what's a bank transfer?", and asks again if he isn't sure.
    Without it, Percy uses simple word matching instead
14. 3D, in the style of a banking app: the high street as a white architect's model, a premium
    card, security shield and gold coins on the welcome screen, a coin stack for your progress,
    and gold coins that rain down when you get one right

**Talk to Percy and privacy.** To turn speech into words, the phone's web browser
sends the recording to Google (Chrome, Android) or Apple (Safari, iPhone). So the first
time a learner taps "Answer by talking to Percy", the app explains this and only listens
if they say yes. They can change their mind in "Make it easier". Phones that can't
listen don't show the button.

**Setting up Percy's ElevenLabs agent (once).** With `ELEVENLABS_API_KEY` and
`ELEVENLABS_VOICE_ID` already in `.env`, run this from the main project folder:

```
node --env-file=.env scripts/create-penny-agent.mjs
```

It creates Percy on your ElevenLabs account and saves `ELEVENLABS_AGENT_ID` in `.env`.
Restart the server (`cd server && npm start`) and Percy is ready. Each chat uses your
ElevenLabs agent minutes, and the AI part is added to your ElevenLabs bill.

How it works: the app asks our server for a one-time link to Percy (the ElevenLabs key
never leaves the server) and the scenario for the question on screen, from
`app/src/content/scenarios.js`. The learner's voice then goes straight to ElevenLabs.
When Percy hears an answer he calls the app's `give_answer` tool and the lesson moves
on. A chat ends after 12 things said or 5 minutes without an answer. If the agent isn't
set up or can't be reached, the app uses the browser's listening and word matching
instead, so the lesson always works. Server code: `server/penny.js`.

**3D.** The 3D pictures are drawn by `src/three-d/gl.js`, a small engine written for
this app, so there's nothing extra to download. They only move while on screen, stand
still with "Fewer animations" (or the phone's reduce-motion setting), are hidden in High
contrast, and are skipped on phones that can't draw 3D.

Every place has its own web address (`/street`, `/penny-bank`, `/phone-box`,
`/corner-market`, `/progress`, `/tutor`), and lesson steps do too (`/penny-bank/step-3`),
so the phone's Back button goes back one screen. See `app/src/router.jsx`. If you
refresh in the middle of a lesson, it starts that lesson again from step 1.

When you host the built site, the host must send every address to `index.html`.
Netlify (`app/public/_redirects`) and Vercel (`app/vercel.json`) are already set up.

Read-aloud uses the ElevenLabs MP3s in `app/public/audio/en/` when they exist,
and the phone's built-in voice until then. Make the MP3s with:

```bash
node --env-file=.env scripts/generate-audio.mjs
```

Changed some words in `narration.js`? Just run it again: it remembers what each MP3
says (in `app/public/audio/en/made.json`) and remakes only the ones that changed. To
remake particular files, name them:

```bash
node --env-file=.env scripts/generate-audio.mjs --only callLine1
```

**Made your MP3s before November 2026?** The scam caller is now called Lily, but an
older `callLine1.mp3` still says "Dave". Run the command above once to fix it. Set
`ELEVENLABS_CALLER_VOICE_ID` in `.env` to a woman's voice to match.

## Folder map

```
app/                      The website learners use (React + Vite)
  public/audio/en/        Pre-made read-aloud MP3s (English)
  public/icons/           App icons for "Add to home screen"
  src/components/         Shared pieces: PRACTICE banner, practice phone, step screen, read-aloud button,
                          Talk to Percy (TalkToPenny.jsx; penny-ai.js talks to the ElevenLabs
                          agent, listen.js is the word-matching backup)
  src/three-d/            A tiny 3D engine written straight on WebGL (no three.js), and the 3D scenes
  src/content/            All the words: every step, hint and scam text, in plain English,
                          and scenarios.js: what Percy's agent knows about each question
  src/services/           The three pretend services
    penny-bank/           Sign up, password, code, sign in, recovery
    oakfield-surgery/     Book a GP appointment, sign in with a code
    corner-market/        Shop, check out, spot fake offers
  src/games/scam-call/    "Spot the scam call" game
  src/progress/           Turns progress into a word code like blue-otter-42, and back
  src/router.jsx          Web addresses for each place and step, so Back works
  src/tutor/              Tutor screen: room code, anonymous class progress
  src/styles/             Large text, high contrast, big buttons
server/                   Tutor server: Express + PostgreSQL (or memory), anonymous counts only,
                          and penny.js, which starts chats with Percy's ElevenLabs agent
docker-compose.yml        A local PostgreSQL database for the tutor server
scripts/                  One-off team tools: generating audio, and creating Percy's agent, with ElevenLabs
docs/                     Notes like this one
.env                      The end files contain all the data about the api keys etc.
```
