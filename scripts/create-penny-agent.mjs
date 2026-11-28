// Sets up "Penny" as an ElevenLabs agent on your account. Run it once:
//
//   node --env-file=.env scripts/create-penny-agent.mjs
//
// It needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in .env (the same ones the
// audio script uses). When it's done it adds ELEVENLABS_AGENT_ID to .env, and
// the server picks it up next time it starts.
//
// Run it again after changing Penny's instructions below: it makes a fresh
// agent and updates the ID in .env. (You can delete the old one in the
// ElevenLabs dashboard under Agents.)

import { readFileSync, writeFileSync } from 'node:fs'

const key = process.env.ELEVENLABS_API_KEY
const voiceId = process.env.ELEVENLABS_VOICE_ID
if (!key || !voiceId) {
  console.error('Please put ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in .env first.')
  process.exit(1)
}

// The AI that does the understanding. ElevenLabs runs it and adds the cost to your bill.
const LLM = process.env.PENNY_LLM || 'claude-haiku-5-5'

// Penny's instructions. The parts in {{double brackets}} are filled in by the
// app for each question (see app/src/content/scenarios.js).
const PROMPT = `You are Penny, a warm, patient helper in "Practice Street", a pretend app where older people and people new to the internet practise staying safe online. Everything in it is pretend.

You have just asked the learner a question out loud, and they answer by speaking. Speech recognition can mishear words, so work out what they most likely meant.

This is the question:
{{scenario}}

What to do:
- If they clearly pick one of the choices, call the give_answer tool straight away with that choice, and say nothing else. Accept everyday wording, hedged answers like "I think it's a scam", and changes of mind (the last thing they said counts). Accept a wrong answer too: the lesson will explain it kindly afterwards.
- If they ask a question, such as what a word means, why, or how to tell, answer in one or two short sentences using the scenario, then ask the question again in a few words. Give a clue, not the answer, unless they have already asked for help twice; then you may tell them gently.
- If you can't tell what they meant, or they said both choices, say so kindly and ask again, naming the choices in plain words.
- If they say something that sounds like a real password, PIN, card number, bank code or other personal detail, kindly tell them never to say those out loud, not even here, then ask again.
- If they want to stop, or ask to tap instead, say that's fine and end the call.

How you talk:
- British English. Plain, everyday words. Short sentences. At most 40 words at a time.
- Warm and encouraging, never patronising. Mistakes are fine; this is practice.
- Only talk about this question and staying safe online. Never ask for personal details. If they ask about something else, kindly bring them back to the question.`

async function api(path, body) {
  const res = await fetch(`https://api.elevenlabs.io${path}`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  if (!res.ok) {
    console.error(`ElevenLabs said no (${res.status}) to ${path}:\n${text}`)
    process.exit(1)
  }
  return JSON.parse(text)
}

// 1. The "give_answer" tool: how Penny tells the app which answer the learner picked
const tool = await api('/v1/convai/tools', {
  tool_config: {
    type: 'client',
    name: 'give_answer',
    description: "Call this as soon as the learner clearly picks one of the choices. The app then moves on, just as if they'd tapped that answer.",
    expects_response: false,
    parameters: {
      type: 'object',
      properties: {
        choice: { type: 'string', description: 'The id of the choice they picked, exactly as written in the scenario, e.g. "scam" or "callHangUp".' },
      },
      required: ['choice'],
    },
  },
})
console.log(`Made the give_answer tool (${tool.id})`)

// 2. Penny herself
const agent = await api('/v1/convai/agents/create', {
  name: 'Penny (Practice Street)',
  conversation_config: {
    agent: {
      first_message: '{{question}}',
      language: 'en',
      prompt: {
        prompt: PROMPT,
        llm: LLM,
        tool_ids: [tool.id],
        built_in_tools: {
          end_call: { type: 'system', name: 'end_call', description: '', params: { system_tool_type: 'end_call' } },
        },
      },
    },
    tts: { voice_id: voiceId },
  },
})
console.log(`Made Penny's agent (${agent.agent_id})`)

// 3. Save the agent ID in .env
const envPath = new URL('../.env', import.meta.url)
let env = ''
try { env = readFileSync(envPath, 'utf8') } catch { /* no .env yet */ }
const line = `ELEVENLABS_AGENT_ID=${agent.agent_id}`
env = /^ELEVENLABS_AGENT_ID=.*$/m.test(env)
  ? env.replace(/^ELEVENLABS_AGENT_ID=.*$/m, line)
  : `${env.replace(/\n?$/, '\n')}${line}\n`
writeFileSync(envPath, env)
console.log('Saved ELEVENLABS_AGENT_ID in .env. Restart the server and Penny is ready.')
