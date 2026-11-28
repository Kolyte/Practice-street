// Listening to the learner's answer, and working out what they meant.
//
// It uses the browser's own speech recognition. On most phones that sends the
// recording to Google (Chrome, Android) or Apple (Safari, iPhone) to turn it
// into words, so the learner is asked first (see TalkToPenny.jsx). Practice
// Street never sends or keeps the recording. When Percy's ElevenLabs agent is
// set up, she does the listening instead (see penny-ai.js), and this file is
// the backup.

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

export const canListen = () => Boolean(Recognition)

let active = null

export function stopListening() {
  active?.abort()
  active = null
}

// Listens for one answer. Resolves with what was heard (the phone's best
// guesses, best first). Rejects with 'denied', 'silence', 'offline' or 'other'.
export function listenOnce({ onHeard } = {}) {
  return new Promise((resolve, reject) => {
    if (!Recognition) return reject(new Error('other'))
    stopListening()
    const rec = new Recognition()
    active = rec
    rec.lang = 'en-GB'
    rec.interimResults = true
    rec.maxAlternatives = 3
    rec.continuous = false
    let guesses = []
    let settled = false
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (active === rec) active = null
      fn(value)
    }
    // Stop after 12 seconds, in case the phone never says it's finished
    const timer = setTimeout(() => rec.stop(), 12000)

    rec.onresult = (event) => {
      const result = event.results[event.results.length - 1]
      guesses = Array.from(result, (alt) => alt.transcript)
      onHeard?.(guesses[0])
      if (result.isFinal) finish(resolve, guesses)
    }
    rec.onerror = (event) => {
      const code = {
        'not-allowed': 'denied',
        'service-not-allowed': 'denied',
        'no-speech': 'silence',
        network: 'offline',
        aborted: 'aborted',
      }[event.error] ?? 'other'
      finish(reject, new Error(code))
    }
    rec.onend = () => (guesses.length ? finish(resolve, guesses) : finish(reject, new Error('silence')))
    try {
      rec.start()
    } catch {
      finish(reject, new Error('other'))
    }
  })
}

/* ---------- Understanding the answer ---------- */

// Everyday ways of saying each answer. Longer phrases win over shorter ones.
export const REAL_OR_SCAM = {
  scam: [
    'scam', 'scammer', 'scammers', 'fake', 'suspicious', 'dodgy', 'fraud', 'fraudulent', 'phishing', 'con',
    'rip off', 'too good to be true', 'not real', 'not genuine', 'not safe', 'not legit', 'a trick', 'a lie',
    'liar', 'spam', 'fishy', 'shady', 'false', 'bogus', 'criminal', 'crook',
  ],
  real: [
    'real', 'genuine', 'legit', 'legitimate', 'safe', 'fine', 'okay', 'ok', 'trust it', 'trustworthy',
    'normal', 'honest', 'true', 'real deal', 'good deal', 'proper', 'alright', 'all right', 'authentic', 'official',
  ],
  unsure: [
    'not sure', "don't know", 'dont know', 'no idea', 'unsure', 'maybe', 'help', 'hint', 'clue', 'confused',
    "can't tell", 'cannot tell', 'hard to say', 'i wonder', 'what do you think',
  ],
  why: ['why', 'explain', 'how do you know', 'tell me more', 'how can i tell', 'what should i look for'],
}

export const CALL_CHOICES = {
  callHangUp: [
    'hang up', 'put the phone down', 'put it down', 'end the call', 'end call', 'cut them off', 'cut her off',
    'ignore', 'decline', 'block', 'goodbye', 'bye',
  ],
  callOfficial: [
    'call the bank', 'ring the bank', 'phone the bank', 'call my bank', 'ring my bank', 'phone my bank',
    'number on the card', 'number on my card', 'number on my bank card', 'back of my card', 'back of the card',
    'call them back', 'ring them back', 'real number', 'official number', 'call the number',
    'number on my bill', 'number on the bill', 'broadband company', 'call my broadband', 'ring my broadband',
    'wait five minutes', 'wait a few minutes', 'another phone', 'different phone', 'call from another phone',
  ],
  callShare: [
    'read it out', 'read out the code', 'read the code', 'tell her', 'tell her the code', 'give her the code',
    'give the code', 'give it to her', 'share the code', 'say the code', 'tell them the code', 'give her it',
    'download the app', 'download it', 'install the app', 'install it', 'get the app', 'read the number',
    'read him the number', 'let him in', 'move my money', 'move the money', 'move my savings', 'transfer the money',
    'do what they say', 'do as they say', 'do what she says', 'do what he says',
  ],
  unsure: REAL_OR_SCAM.unsure,
  why: REAL_OR_SCAM.why,
}

// "not a scam" means real, "wouldn't tell her" means hang up, and so on
const OPPOSITE = { scam: 'real', real: 'scam', callShare: 'callHangUp', callHangUp: 'unsure', callOfficial: 'unsure' }
const NEGATORS = new Set([
  'not', 'never', "don't", 'dont', "doesn't", 'doesnt', "isn't", 'isnt', "aren't", 'arent', "won't", 'wont',
  "wouldn't", 'wouldnt', "shouldn't", 'shouldnt', "can't", 'cant', 'cannot', "didn't", 'didnt', 'nothing',
])

const tidy = (text) => ` ${text.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()} `

// Works out what the learner meant. Returns an intent name (like 'scam'), or
// null if we couldn't tell. If they change their mind ("real... no, fake"),
// the last thing they said counts.
export function understand(guesses, intents) {
  const list = Array.isArray(guesses) ? guesses : [guesses]
  const phrases = Object.entries(intents)
    .flatMap(([intent, words]) => words.map((w) => [tidy(w).trim(), intent]))
    .sort((a, b) => b[0].length - a[0].length)

  for (const guess of list) {
    const text = tidy(guess)
    const taken = new Array(text.length).fill(false)
    const found = []
    for (const [phrase, intent] of phrases) {
      let from = 0
      for (;;) {
        const at = text.indexOf(` ${phrase} `, from)
        if (at < 0) break
        const start = at + 1
        const end = start + phrase.length
        from = start
        if (taken.slice(start, end).some(Boolean)) continue
        for (let i = start; i < end; i++) taken[i] = true
        // Is there a "not" (or similar) just before it?
        const before = text.slice(0, start).trim().split(' ').slice(-3)
        const negated = !phrase.startsWith('not ') && before.some((w) => NEGATORS.has(w))
        found.push({ at: start, intent: negated ? OPPOSITE[intent] ?? intent : intent })
      }
    }
    if (found.length) {
      found.sort((a, b) => a.at - b.at)
      return found[found.length - 1].intent
    }
  }
  return null
}
