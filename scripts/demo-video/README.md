# Recording the demo video

Records Margaret's journey in a headless browser, then lays the app's real
ElevenLabs MP3s (`app/public/audio/en/`) over it at the moments the app played them.

1. Make the MP3s first (`node --env-file=.env scripts/generate-audio.mjs`).
2. Start the server (`cd server && npm start`) and the app (`cd app && npx vite --port 5173`).
3. Record: `node scripts/demo-video/record.js demo-out` (needs Playwright and Chromium).
   It saves `demo-out/audio.json` (when each line played) and a silent `.webm`.
4. Mix: `python3 scripts/demo-video/mix.py demo-out demo-out/mixed.mp4 1.1 <marks.end from audio.json>`
   (needs ffmpeg). Then trim the black flash at each end, e.g. `ffmpeg -ss 1.0 -to <end-0.75> ...`.

Learner speech to Percy is simulated (a fake SpeechRecognition), and the tutor room
gets two pretend learners so the totals aren't all one person.
