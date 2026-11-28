// What Percy knows about each question he asks out loud.
//
// When the learner talks to Percy, the server sends one of these to the AI so
// it knows exactly what's on the screen, what the right answer is, and why.
// The AI then decides: did they give an answer, ask a question, or was it
// unclear? Only the server reads this file. The app just sends the scenario's
// name (like 'parcel'), so nobody can change what Percy is told.

import { narration, texts, offers, homes } from './narration.js'
import { EXAMPLES } from './examples.js'

const REAL_OR_SCAM = {
  real: 'They think it is real, genuine or safe.',
  scam: 'They think it is a scam, fake or suspicious.',
}

const REAL_OR_FAKE_OFFER = {
  real: 'They think it is a real deal, genuine or safe.',
  scam: 'They think it is a fake offer, a scam or suspicious.',
}

const offer = (id) => offers.find((o) => o.id === id)

const offerScenario = (id) => ({
  setting: 'Corner Market, a pretend online shop.',
  shows: `An offer on the shop's website: "${offer(id).text}"`,
  question: narration.talkAskOffer,
  choices: REAL_OR_FAKE_OFFER,
  answer: offer(id).isScam ? 'scam' : 'real',
  why: narration[`${id}Right`],
  clue: narration[`${id}Hint`],
})

const home = (id) => homes.find((h) => h.id === id)

const homeScenario = (id) => {
  const h = home(id)
  const what = h.kind === 'listing'
    ? `A flat to rent advert, advertised by "${h.from}": "${h.title}, ${h.price}. ${h.text}"`
    : h.kind === 'email'
      ? `An email from "${h.from}", subject "${h.subject}": "${h.text.replace(/\n/g, ' ')}"`
      : `A text message from "${h.from}": "${h.text}"`
  return {
    setting: 'Ivy Lane Lettings, a pretend letting agent. The learner is practising spotting rental scams.',
    shows: what,
    question: narration.talkAskRent,
    choices: REAL_OR_SCAM,
    answer: h.isScam ? 'scam' : 'real',
    why: narration[`${id}Right`],
    clue: narration[`${id}Hint`],
  }
}

// The extra examples in "Practise more"
const exampleScenario = (e) => ({
  setting: 'Practise more: extra examples to judge, real or scam.',
  shows: `${{ text: 'A text message', email: 'An email', post: 'A social media post', voicemail: 'A voicemail', offer: 'An offer online' }[e.kind]} from "${e.from}"${e.subject ? `, subject "${e.subject}"` : ''}: "${e.text}"`,
  question: e.kind === 'offer' ? narration.talkAskOffer : narration.talkAsk,
  choices: e.kind === 'offer' ? REAL_OR_FAKE_OFFER : REAL_OR_SCAM,
  answer: e.isScam ? 'scam' : 'real',
  why: e.right,
  clue: e.hint,
})

export const SCENARIOS = {
  ...Object.fromEntries(EXAMPLES.map((e) => [e.id, exampleScenario(e)])),
  parcel: {
    setting: 'Penny Bank lesson, on the practice phone.',
    shows: `A text message from "${texts.parcel.from}": "${texts.parcel.text}"`,
    question: narration.talkAsk,
    choices: REAL_OR_SCAM,
    answer: 'scam',
    why: narration.scamParcelRight,
    clue: narration.parcelHint,
  },
  bankAlert: {
    setting: 'Penny Bank lesson, just after the learner signed in to their practice account.',
    shows: `A text message from "${texts.bankAlert.from}": "${texts.bankAlert.text}"`,
    question: narration.talkAsk,
    choices: REAL_OR_SCAM,
    answer: 'real',
    why: narration.scamRealRight,
    clue: narration.bankAlertHint,
  },
  marketPhone: offerScenario('marketPhone'),
  marketTea: offerScenario('marketTea'),
  marketVoucher: offerScenario('marketVoucher'),
  marketDelivery: offerScenario('marketDelivery'),
  ...Object.fromEntries(homes.map((h) => [h.id, homeScenario(h.id)])),
  scamCall: {
    setting: 'A pretend phone call game. The caller says she is "Lily from the Penny Bank fraud team". There was no caller ID.',
    shows: `Lily said: "${narration.callLine1}" Then: "${narration.callLine2}" A text has just arrived with a Penny Bank code that says never share it with anyone.`,
    question: narration.talkAskCall,
    choices: {
      callHangUp: 'They would hang up, ignore her, or end the call.',
      callOfficial: 'They would hang up and call the bank themselves, using the number on their bank card.',
      callShare: 'They would read out, tell or give Lily the code.',
    },
    // Both of these are good answers; sharing the code is the mistake
    answer: 'callOfficial (best) or callHangUp (also good)',
    why: narration.callOfficial,
    clue: narration.scamCallHint,
  },
  scamCallTech: {
    setting: 'A pretend phone call game, call 2 of 3. The caller says he is "Sam from Broadband Support". The learner did not ask for any help.',
    shows: `Sam said: "${narration.callLineTech1}" Then: "${narration.callLineTech2}"`,
    question: narration.talkAskCallTech,
    choices: {
      callHangUp: 'They would hang up, ignore him, or end the call.',
      callOfficial: 'They would hang up and call their broadband company themselves, using the number on their bill.',
      callShare: 'They would download the app, or read Sam the access number, or let him in.',
    },
    answer: 'callOfficial (best) or callHangUp (also good)',
    why: narration.callTechOfficial,
    clue: narration.callTechHint,
  },
  scamCallSafe: {
    setting: 'A pretend phone call game, call 3 of 3, the hardest. The phone screen shows "Penny Bank" as the caller (scammers can fake this). The caller, "Claire", knows a recent payment.',
    shows: `Claire said: "${narration.callLineSafe1}" Then: "${narration.callLineSafe2}"`,
    question: narration.talkAskCallSafe,
    choices: {
      callHangUp: 'They would hang up, ignore her, or end the call.',
      callOfficial: 'They would hang up, wait a few minutes or use another phone, then call the number on their bank card.',
      callShare: 'They would move their money to the safe account, or do what Claire says.',
    },
    answer: 'callOfficial (best) or callHangUp (also good)',
    why: narration.callSafeOfficial,
    clue: narration.callSafeHint,
  },
}
