// Practice Street tutor server.
// A tutor opens a room and gets a code like PEAR-27. Learners type the code in,
// and their phones report which lessons they've finished. The tutor sees only
// totals, like "3 of 8 finished sign-in". No names or personal details, ever.

import express from 'express'
import { randomBytes } from 'node:crypto'
import { LESSONS } from '../app/src/progress/lessons.js'
import { createPostgresStore } from './store-postgres.js'
import { createMemoryStore } from './store-memory.js'
import { addPennyRoutes } from './penny.js'

// Read settings from the .env file in the main project folder, if there is one
try { process.loadEnvFile(new URL('../.env', import.meta.url)) } catch { /* no .env, that's fine */ }

const PORT = process.env.PORT || 3001
const ROOM_HOURS = 24 // rooms are deleted after this long
const LESSON_IDS = new Set(LESSONS.map((l) => l.id))

let store
if (process.env.DATABASE_URL) {
  try {
    store = await createPostgresStore(process.env.DATABASE_URL)
  } catch (err) {
    console.warn(`Couldn't connect to PostgreSQL (${err.message}). Using memory instead.`)
  }
}
store ??= createMemoryStore()

// Friendly room codes: easy to read out loud and type on a phone
const WORDS = ['PEAR', 'PLUM', 'OAK', 'FERN', 'MOSS', 'TEA', 'JAM', 'BUN', 'KITE', 'BOAT', 'BELL', 'DOVE',
  'LARK', 'ROSE', 'SAGE', 'MINT', 'CORN', 'HIVE', 'NEST', 'POND', 'LAMP', 'SOCK', 'CAKE', 'LIME']
const makeCode = () => `${WORDS[randomBytes(1)[0] % WORDS.length]}-${10 + (randomBytes(1)[0] % 90)}`
const tidyCode = (code) => String(code).trim().toUpperCase().replace(/\s+/g, '-')
const validLearner = (id) => typeof id === 'string' && /^[a-z0-9-]{8,64}$/i.test(id)

const app = express()
app.use(express.json({ limit: '10kb' }))

// Tutor: open a new room
app.post('/api/rooms', async (req, res) => {
  const tutorKey = randomBytes(16).toString('hex')
  for (let tries = 0; tries < 20; tries++) {
    const code = makeCode()
    if (await store.createRoom(code, tutorKey)) return res.status(201).json({ code, tutorKey })
  }
  res.status(503).json({ error: 'No free room codes right now. Try again in a moment.' })
})

// Learner: check a room exists before joining
app.get('/api/rooms/:code', async (req, res) => {
  const key = await store.getTutorKey(tidyCode(req.params.code))
  if (!key) return res.status(404).json({ error: 'No room with that code' })
  res.json({ code: tidyCode(req.params.code) })
})

// Learner: join, and report finished lessons (sending the whole list every time is safe to repeat)
app.put('/api/rooms/:code/learners/:learnerId', async (req, res) => {
  const code = tidyCode(req.params.code)
  const { learnerId } = req.params
  if (!validLearner(learnerId)) return res.status(400).json({ error: 'Bad learner id' })
  if (!(await store.getTutorKey(code))) return res.status(404).json({ error: 'No room with that code' })
  const done = Array.isArray(req.body?.done) ? req.body.done.filter((l) => LESSON_IDS.has(l)) : []
  await store.setProgress(code, learnerId, done)
  res.json({ ok: true })
})

// Only the tutor who made the room (who has the tutor key) can see totals or close it
async function tutorOnly(req, res, next) {
  const key = await store.getTutorKey(tidyCode(req.params.code))
  if (!key) return res.status(404).json({ error: 'Room closed or not found' })
  if (req.get('x-tutor-key') !== key) return res.status(403).json({ error: 'Not your room' })
  next()
}

app.get('/api/rooms/:code/summary', tutorOnly, async (req, res) => {
  res.json(await store.summary(tidyCode(req.params.code)))
})

app.delete('/api/rooms/:code', tutorOnly, async (req, res) => {
  await store.deleteRoom(tidyCode(req.params.code))
  res.json({ ok: true })
})

// Talk to Penny: the ElevenLabs agent that understands what the learner says
addPennyRoutes(app)

// If something goes wrong, say so simply and keep running
app.use((err, req, res, next) => {
  console.error(err.message)
  res.status(500).json({ error: 'Something went wrong on the server' })
})

// Tidy up old rooms every hour
setInterval(() => store.deleteOldRooms(ROOM_HOURS).catch(() => {}), 3600_000)

app.listen(PORT, () => {
  console.log(`Tutor server running on http://localhost:${PORT} (storing rooms in ${store.name})`)
  console.log(process.env.ELEVENLABS_AGENT_ID ? 'Talk to Penny: ElevenLabs agent is on' : 'Talk to Penny: no ELEVENLABS_AGENT_ID, so the app uses simple word matching')
})
