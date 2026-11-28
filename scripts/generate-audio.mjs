// Makes the read-aloud MP3 files with ElevenLabs. Run it on a team laptop, not in the app.
//
//   1. Copy .env.example to .env and add your ElevenLabs key and voice ID
//   2. From the project folder run:  node --env-file=.env scripts/generate-audio.mjs
//
// It only sends our lesson text (app/src/content/narration.js). No learner data, ever.
// Files that already exist are skipped, so add --force to remake them all.

import { mkdir, writeFile, access } from 'node:fs/promises'
import { narration } from '../app/src/content/narration.js'

const key = process.env.ELEVENLABS_API_KEY
const voice = process.env.ELEVENLABS_VOICE_ID
// The scam caller can use a different stock voice so learners hear two people
const callerVoice = process.env.ELEVENLABS_CALLER_VOICE_ID || voice
const force = process.argv.includes('--force')
const outDir = new URL('../app/public/audio/en/', import.meta.url)

if (!key || !voice) {
  console.error('Missing ELEVENLABS_API_KEY or ELEVENLABS_VOICE_ID. See .env.example.')
  process.exit(1)
}

await mkdir(outDir, { recursive: true })

for (const [id, text] of Object.entries(narration)) {
  const file = new URL(`${id}.mp3`, outDir)
  if (!force && (await access(file).then(() => true, () => false))) {
    console.log(`skip  ${id} (already made)`)
    continue
  }
  const voiceId = id.startsWith('callLine') ? callerVoice : voice
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
  })
  if (!res.ok) {
    console.error(`fail  ${id}: ${res.status} ${await res.text()}`)
    continue
  }
  await writeFile(file, Buffer.from(await res.arrayBuffer()))
  console.log(`made  ${id}.mp3`)
}
