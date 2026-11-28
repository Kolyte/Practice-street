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

## What works so far (Margaret's demo journey)

1. Welcome from Penny, the friendly coin, with read-aloud
2. The high street: Penny Bank, the Phone Box game, Corner Market (Oakfield Surgery is "opening soon")
3. Penny Bank: pick a username, make a strong password with live coaching
4. A code arrives on the on-screen practice phone, and you type it in
5. Two texts: one scam, one real. You decide which is which
6. Forgotten password: find the link, get a reset code, choose a new password
7. Spot the scam call: "Dave" asks for your code. Hang up, call the real number, or share it
8. Corner Market: real deal or fake offer?
9. Progress word code (like `blue-otter-42`) and a printable certificate

Read-aloud uses the ElevenLabs MP3s in `app/public/audio/en/` when they exist,
and the phone's built-in voice until then. Make the MP3s with:

```bash
node --env-file=.env scripts/generate-audio.mjs
```

## Folder map

```
app/                      The website learners use (React + Vite)
  public/audio/en/        Pre-made read-aloud MP3s (English)
  public/icons/           App icons for "Add to home screen"
  src/components/         Shared pieces: PRACTICE banner, practice phone, step screen, read-aloud button
  src/content/            All the words: every step, hint and scam text, in plain English
  src/services/           The three pretend services
    penny-bank/           Sign up, password, code, sign in, recovery
    oakfield-surgery/     Book a GP appointment, sign in with a code
    corner-market/        Shop, check out, spot fake offers
  src/games/scam-call/    "Spot the scam call" game
  src/progress/           Turns progress into a word code like blue-otter-42, and back
  src/tutor/              Tutor screen: room code, anonymous class progress
  src/styles/             Large text, high contrast, big buttons
server/                   Tiny server for tutor room codes (anonymous counts only)
scripts/                  One-off team tools, e.g. generating audio with ElevenLabs
docs/                     Notes like this one
.env                      The end files contain all the data about the api keys etc.
```

## Secrets

The ElevenLabs key is only used on a team laptop to make the audio files. Put it in
`.env` (copy `.env.example`). `.env` is ignored by git, so it never gets committed.
