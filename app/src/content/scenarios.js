// What Penny knows about each question she asks out loud.
//
// When the learner talks to Penny, the server sends one of these to the AI so
// it knows exactly what's on the screen, what the right answer is, and why.
// The AI then decides: did they give an answer, ask a question, or was it
// unclear? Only the server reads this file. The app just sends the scenario's
// name (like 'parcel'), so nobody can change what Penny is told.

import { narration, texts, offers } from './narration.js'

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

export const SCENARIOS = {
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
}
