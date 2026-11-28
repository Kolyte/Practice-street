// Makes the read-aloud MP3 files with ElevenLabs. Run it on a team laptop, not in the app.
//
//   1. Copy .env.example to .env and add your ElevenLabs key and voice ID
//   2. From the project folder run:  node --env-file=.env scripts/generate-audio.mjs
//
// It only sends our lesson text (app/src/content/narration.js). No learner data, ever.
//
// Which files it makes:
//   - any line that has no MP3 yet
//   - any line whose words (or voice) changed since its MP3 was made. It keeps a
//     note of what each MP3 says in app/public/audio/en/made.json to know this.
//   --only callLine1,talkAsk   remake just these lines, even if they exist
//   --force                    remake every line
//
// MP3s made before made.json existed are assumed to be up to date. If one is
// out of date (like callLine1 saying "Dave" instead of "Lily"), use --only.

import { mkdir, writeFile, readFile, access } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { narration } from '../app/src/content/narration.js'

const key = process.env.ELEVENLABS_API_KEY
const voice = process.env.ELEVENLABS_VOICE_ID
// The scam caller (Lily) can use a different stock voice so learners hear two people
const callerVoice = process.env.ELEVENLABS_CALLER_VOICE_ID || voice
const force = process.argv.includes('--force')
const onlyArg = process.argv.find((a, i, all) => a.startsWith('--only') && (a.includes('=') || all[i + 1]))
const only = onlyArg
  ? new Set((onlyArg.includes('=') ? onlyArg.split('=')[1] : process.argv[process.argv.indexOf(onlyArg) + 1]).split(',').map((s) => s.trim().replace(/\.mp3$/, '')).filter(Boolean))
  : null
const outDir = new URL('../app/public/audio/en/', import.meta.url)
const notesFile = new URL('made.json', outDir)

if (!key || !voice) {
  console.error('Missing ELEVENLABS_API_KEY or ELEVENLABS_VOICE_ID. See .env.example.')
  process.exit(1)
}
if (only) {
  const unknown = [...only].filter((id) => !(id in narration))
  if (unknown.length) {
    console.error(`Not in narration.js: ${unknown.join(', ')}`)
    process.exit(1)
  }
}

await mkdir(outDir, { recursive: true })
const notes = await readFile(notesFile, 'utf8').then(JSON.parse, () => ({}))
const exists = (file) => access(file).then(() => true, () => false)
// A short pause after every comma and a slightly longer one after every full
// stop, question mark or exclamation mark, so the voice never rushes words
// together. (These <break> tags are read by ElevenLabs, not spoken.)
const withPauses = (text) =>
  text
    .replace(/([.!?]["'”’)]?)\s+(?=\S)/g, '$1 <break time="0.45s" /> ') // also after a closing quote: ...wanted." Next
    .replace(/,\s+/g, ', <break time="0.2s" /> ')

// "Well done" lines (a right answer) sound brighter and more excited
const isWellDone = (id) => /Right$/.test(id) || id === 'callHangUp' || id === 'callOfficial'
const settingsFor = (id) => isWellDone(id)
  ? { stability: 0.3, similarity_boost: 0.75, style: 0.5, use_speaker_boost: true }
  : { stability: 0.55, similarity_boost: 0.75, style: 0.1, use_speaker_boost: true }

const fingerprint = (text, voiceId) => createHash('sha1').update(`${voiceId}\n${text}`).digest('hex').slice(0, 12)

let made = 0
for (const [id, text] of Object.entries(narration)) {
  if (only && !only.has(id)) continue
  const file = new URL(`${id}.mp3`, outDir)
  const voiceId = id.startsWith('callLine') ? callerVoice : voice
  const spoken = withPauses(text)
  const settings = settingsFor(id)
  const print = fingerprint(`${spoken}\n${JSON.stringify(settings)}`, voiceId)

  if (!force && !only && (await exists(file))) {
    if (!(id in notes)) notes[id] = print // made before we kept notes: assume it's fine
    if (notes[id] === print) {
      console.log(`skip  ${id} (up to date)`)
      continue
    }
    console.log(`redo  ${id} (the words or voice changed)`)
  }

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: spoken, model_id: 'eleven_multilingual_v2', voice_settings: settings }),
  })
  if (!res.ok) {
    console.error(`fail  ${id}: ${res.status} ${await res.text()}`)
    continue
  }
  await writeFile(file, Buffer.from(await res.arrayBuffer()))
  notes[id] = print
  made++
  console.log(`made  ${id}.mp3`)
}

await writeFile(notesFile, `${JSON.stringify(notes, null, 2)}\n`)
console.log(`Done. Made ${made} file${made === 1 ? '' : 's'}.`)
