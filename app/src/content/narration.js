// Every sentence Practice Street says out loud lives here.
//
// The screens show this text, and scripts/generate-audio.mjs turns each entry
// into an MP3 file at public/audio/en/<id>.mp3. Change a sentence here, then
// re-run the script, and the screen and the voice stay the same.
//
// Keep it plain: short sentences, everyday words, one idea per line.
// A blank line (\n\n) starts a new paragraph on screen, and lines starting
// with "- " show as a bulleted list (the voice reads each one as a sentence).

import { EXAMPLE_LINES } from './examples.js'

export const narration = {
  // Welcome and the high street
  welcome:
    "Hello, and welcome to Practice Street. Everything here is pretend, so you can't break anything or lose any money. Take your time. Mistakes are how we learn.",
  street:
    "This is the high street. Each shop is a pretend online service. Tap a shop to start practising. Penny Bank is a good place to begin.",

  // Penny Bank: signing up
  bankIntro:
    "Welcome to Penny Bank. This is a pretend bank, just for practice.\n\nMost banks let you check your money and pay people online, on a computer, tablet or phone. This is called online banking. To use it, you first set up an online account.\n\nWe'll do that together, one small step at a time. You'll choose a username, make a password, and then prove it's really you.",
  bankUsername:
    "First, choose a username. A username is the name you type in to sign in. It tells the bank which account is yours, a bit like the name on a letterbox.\n\nIt doesn't need to be your real name. In fact, it's safer if it isn't, so a stranger can't guess it. Try a made-up one, like Sunny Gardener.",
  bankPassword:
    "Now make a password. A password is a secret that only you know. It's like the key to your front door, so it needs to be hard for anyone else to guess.\n\nNames, birthdays, and things like password one two three are very easy to guess. A good trick is three random words joined together, like teapot, river, balloon. Long and unusual is strong.\n\nUse a different password for each account. Then, if one is ever found out, your other accounts stay safe.",
  bankPasswordStrong: "That's a strong password. Well done.",
  bankCodeSent:
    "Penny Bank has just sent a code to your practice phone. This extra check is called two-step verification. You might also hear it called two-factor authentication, or MFA for short.\n\nHere's how it works. Your password is step one. Step two is something only you have, like your phone. So even if a scammer found out your password, they still couldn't get into your account without your phone.\n\nStep two comes in a few different forms:\n- A code sent to you by text message\n- A code shown in an app on your phone\n- An automatic phone call that reads out a code\n- A fingerprint or face check on your phone\n\nHere, Penny Bank sends a six-digit code by text message, straight from the bank. Look at the practice phone, then type the code in below. Codes only work for a few minutes, and only once.\n\nOne very important rule: never tell this code to anyone. Not even someone who says they're from the bank.",
  bankCodeWrong: "That doesn't quite match. No harm done. Have another look at the practice phone.",
  bankCodeRight:
    "Perfect! That's the right code. Your practice account is ready. Have a look around, and try paying someone. It's all pretend money.",

  // Penny Bank: paying someone
  payScenario:
    "Paying someone online is quick and handy. But once the money has gone, it can be very hard to get back. So it's worth slowing down.\n\nHere's the situation. A text says it's from your grandson Daniel. He says he's got a new bank account, and asks you to send fifty pounds for his train fare today.\n\nThe person you send money to is called a payee. Let's see what happens when you add Daniel as a new payee.",
  payNoMatch:
    "Look at this warning. When you add a new payee, the bank checks that the name you typed matches the name on that bank account. This check is called Confirmation of Payee.\n\nHere, the names don't match. That's a big warning sign. Scammers often pretend to be family, with a new phone number or a new bank account, so the money goes to them instead.",
  payStopped:
    "Well done. Stopping to check is exactly right. Ring Daniel on the number you already have for him, not a number from the message. A real family member won't mind.",
  payCheckStop:
    "Good, you told the bank the truth. When someone else tells you to make a payment, or what to say, it's very often a scam. The bank has stopped this payment to keep your money safe.",
  payScammed:
    "In real life, that money would now be with a scammer, and it's very hard to get back. Don't worry, it's only practice. Remember: if the name doesn't match, or someone is telling you to pay, stop and check first.",
  paySent: "Done. Your payment has gone. You can see it at the top of your recent payments.",
  bankTipPasskey:
    "Here's a handy tip. Some apps let you sign in with a passkey. That means using your fingerprint, face, or phone PIN instead of a password. Passkeys can't be guessed or stolen by a fake website.",

  // Scam texts
  scamIntro:
    "Your practice phone has just buzzed with a text message.\n\nScammers send fake texts that pretend to be from delivery companies, banks, or even your family. They want you to tap a link, pay some money, or give away your details. But real companies send texts too, so not every message is a scam.\n\nRead the text carefully, then decide: is it real, or is it a scam?",
  scamIntro2: "Another text has arrived. Read it carefully. Is this one real, or a scam?",
  scamParcelRight:
    "Well spotted! That's a scam. It came out of the blue, it's in a rush, and it asks you to pay through a strange link. Real companies don't do that.",
  scamParcelWrong:
    "That one was actually a scam. It rushes you, and asks you to pay a small fee through a link. Real delivery companies don't do that, and the web address isn't theirs.",
  scamRealRight:
    "Yes! That one is real. It has no link, asks for nothing, and tells you to use the number on your card. That's how a real bank talks.",
  scamRealWrong:
    "This one was actually real. It has no link, and it asks for nothing. It tells you to use the number on the back of your card, which is exactly what a real bank does.",

  // Forgotten password
  recoverIntro:
    "Let's pretend you've forgotten your password. Don't worry, that happens to everyone.\n\nWebsites and apps have a safe way to choose a new one. It's called a password reset. First, the bank checks it's really you, usually by sending a code to your phone or email. Then you choose a new password.\n\nTo start, look on the sign in page for a link that helps you.",
  recoverHint: "Look under the sign in button for the words, forgot password.",
  recoverCode:
    "Good. To check it's really you, Penny Bank has sent a reset code to your practice phone. It's the same idea as the code you had when you signed up: only the person with the phone can get in. Type it in here.\n\nOnly reset a password from the app or website you opened yourself. Never use a link in a text or email you weren't expecting, because scammers send fake reset messages to steal passwords.",
  recoverNew:
    "Now choose a brand new password. Make it different from your old one, and from any password you use somewhere else. Three random words work well, like kettle, purple, garden.",
  recoverDone: "All done. You've safely got back into your account. That's a really useful skill.",

  // Scam call game
  callIntro:
    "Let's practise spotting scam phone calls.\n\nScammers often ring up pretending to be your bank, the police, or a company you use. They sound friendly and professional. They try to worry you, so you act quickly without stopping to think.\n\nYour practice phone will ring three times, and each call is a little trickier than the last. Listen to what the caller says, then choose what you would do.",
  callLine1:
    "Hello, this is Lily from the Penny Bank fraud team. We've spotted a strange payment on your account, and we need to stop it right now.",
  callLine2:
    "I've just sent a security code to your phone. Please read it out to me so I can cancel the payment. Quickly, please.",
  callHangUp:
    "Great choice! You hung up. Your bank will never ask you to read out a code. If you're worried, call the number on the back of your card.",
  callOfficial:
    "Brilliant! That's the safest thing to do. You hung up and called the real number on the back of your card. Now you know you're talking to your bank.",
  callShare:
    "Reading out the code is exactly what the scammer wanted. Your bank will never ask for your code, so anyone who does is a scammer. No worries, it's only practice, so let's have another go.",

  // Call 2 (medium): "Sam from Broadband Support" wants to take control of your computer
  callLineTech1:
    "Hi there, it's Sam from Broadband Support. Our system shows your computer has been hacked, and someone is using your internet to steal bank details.",
  callLineTech2:
    "Don't worry, I can fix it for you right now. Just download an app called QuickHelp, then read me the access number it shows, so I can get in and clear the virus.",
  callTechHangUp:
    "Good call! You hung up. Real companies don't ring out of the blue to fix your computer, and you should never let a stranger take control of it.",
  callTechOfficial:
    "Brilliant! You hung up and called your broadband company on the number on your bill. That's the safest way to check if there's really a problem.",
  callTechShare:
    "That app would have let Sam take control of your computer, and see everything you do, including your banking. Real companies never call out of the blue to fix your computer. No worries, it's only practice.",

  // Call 3 (hard): the screen says "Penny Bank", the caller knows your details, and asks you to move your savings
  callLineSafe1:
    "Hello, this is Claire from Penny Bank's security team. I can see you paid twelve pounds forty at Corner Market today, so I know this is your account. I'm afraid your savings are at risk.",
  callLineSafe2:
    "To protect your money, we need to move it to a new safe account we've set up for you. Please don't tell anyone at your branch, as they may be involved. You can see from your screen that it's really us.",
  callSafeHangUp:
    "Well done! That was a tricky one. The name on your screen can be faked, and scammers often know a few details about you. Your bank will never ask you to move money to a safe account.",
  callSafeOfficial:
    "Excellent, that's exactly right. Waiting a few minutes, or using another phone, makes sure the scammer isn't still on the line when you call your bank.",
  callSafeShare:
    "That's what the scammer wanted. The name on your screen can be faked, and scammers can find out details about you. Your bank will never ask you to move money to a safe account, or to keep it a secret. No worries, it's only practice.",

  callAllDone: "You beat all three scammers! Remember: if a call worries you, hang up, and call back on a number you trust.",

  // Talking to Penny: questions, clues, and "say that again"
  talkAsk: "Does this look suspicious to you? Tell me: is it real, or is it a scam?",
  talkAskOffer: "What do you think? Is this a real deal, or a fake offer?",
  talkAskCall: "What would you do now? You could hang up, call the number on your bank card, or read out the code.",
  talkNotCaught: "Sorry, I didn't quite catch that. Try saying: it's a scam. Or: it looks real.",
  talkNotCaughtCall: "Sorry, I didn't quite catch that. Try saying: hang up. Or: call the number on my card.",
  talkAskCallTech: "What would you do now? You could hang up, call your broadband company on the number on your bill, or download the app.",
  talkAskCallSafe: "What would you do now? You could hang up, call the number on your card after waiting a few minutes, or move your money.",
  parcelHint:
    "Here's a clue. Look at the web address. Is it the delivery company's own website? And is it rushing you to pay?",
  bankAlertHint:
    "Here's a clue. Does this message ask you to do anything risky, like tap a link or share a code? Or does it tell you to use the number on your card?",
  callTechHint: "Here's a clue. Did you ask anyone to fix your computer? Would you let a stranger take control of it?",
  callSafeHint:
    "Here's a clue. Can you trust the name on your screen? Would a real bank ask you to move your money, and keep it a secret?",
  scamCallHint:
    "Here's a clue. Would your real bank ever ask you to read out a code? What could you do to be sure it's really them?",
  marketPhoneHint: "Here's a clue. Think about the price, and the way it wants you to pay.",
  marketTeaHint: "Here's a clue. Is the discount a normal size? Does it ask you for anything unusual?",
  marketVoucherHint: "Here's a clue. Did you enter a competition? And would a real shop ever ask for your PIN?",
  marketDeliveryHint: "Here's a clue. How does it ask you to pay, and where?",

  // After a wrong answer: first the explanation, then one of these
  // (several, so it doesn't say the same thing every time; Decide.jsx picks one)
  goodTryScam1: "Unlucky. Scams like this are made to fool people, and now you know what to look for.",
  goodTryScam2: "Not quite. These are designed to look convincing, so don't be hard on yourself.",
  goodTryScam3: "No worries. Spotting scams takes practice, and you've just learned a new clue.",
  goodTryScam4: "Nearly. Lots of people are caught out by this one, and now you won't be.",
  goodTryScam5: "That's a tricky one. Now you know the signs, you'll be ready for it next time.",
  goodTryReal1: "Unlucky. Being careful is never a bad thing, and now you know what a real one looks like.",
  goodTryReal2: "Not quite. Being suspicious is a good habit, but this one was fine.",
  goodTryReal3: "No worries. It's better to be too careful than not careful enough.",
  goodTryReal4: "Nearly. Now you know what a genuine message looks like.",
  goodTryReal5: "That's a tricky one. When you're not sure, checking is always the right thing to do.",

  // A lesson only counts as finished when every answer is right
  lessonNotDone:
    "So close. To finish this lesson, every answer needs to be right. Have another go. You'll remember the clues this time.",
  textsNotDone:
    "You missed one of those texts, so this part isn't ticked off yet. You can try them both again now, or carry on and come back to them later.",

  // Practise more
  practiseIntro:
    "Here are some more messages to practise on: texts, emails, social media posts, voicemails and offers. Some are scams and some are real.\n\nTake your time, and look for the clues. Is it rushing you? Is it asking for money, a code, or your details? Does it want you to tap a link?",
  practiseDone: "Well done for practising. The more you see, the easier scams are to spot.",

  // Corner Market
  marketIntro:
    "Welcome to Corner Market, a pretend online shop.\n\nShopping online can save you time and money. But scammers make fake offers to take your money or your card details.\n\nWatch out for prices that are too good to be true, pressure to buy right now, and strange ways to pay, like a bank transfer to a stranger. For each offer, decide: real deal, or fake offer?",

  marketTeaAsk: "Here's the next offer. Real deal, or fake offer?",
  marketVoucherAsk: "What about this one? Real deal, or fake offer?",
  marketDeliveryAsk: "Last one. Real deal, or fake offer?",
  marketPhoneRight:
    "Yes! That's fake. The price is far too good to be true, it rushes you, and it wants a bank transfer. Bank transfers are very hard to get back.",
  marketPhoneWrong:
    "That one was fake. A brand new phone for under ten pounds is too good to be true. And never pay a stranger by bank transfer.",
  marketTeaRight: "That's right! It's a real deal. A normal discount, and you pay in the usual way.",
  marketTeaWrong: "This one is real. It's a small, normal discount, and you pay in the usual way. It asks for nothing unusual.",
  marketVoucherRight:
    "Spot on! It's fake. You can't win a prize you never entered, and no real shop will ever ask for your PIN.",
  marketVoucherWrong:
    "That one was fake. Nobody needs your PIN to give you a prize. Never type your PIN into a website.",
  marketDeliveryRight: "Correct! That's real. Paying by card at the shop's own checkout is the safe way to shop.",
  marketDeliveryWrong:
    "This one was real. Paying by card at the shop's own checkout gives you more protection if something goes wrong.",
  marketDone:
    "Brilliant shopping. Remember: if it's too good to be true, it probably is. Pay by card, and never by bank transfer to a stranger.",

  // Ivy Lane Lettings: renting a home and spotting rental scams
  housingIntro:
    "Welcome to Ivy Lane Lettings, a pretend letting agent. A letting agent helps people find a home to rent.\n\nLots of people now look for homes online, but some adverts are fake. In a rental scam, someone asks you to pay a deposit or rent for a home that isn't theirs, or doesn't even exist. Then they disappear with the money.\n\nFor each one, decide: real, or rental scam?",
  rentAgentAsk: "Here's the next one. Is it real, or a rental scam?",
  rentRushAsk: "A message has arrived about a room. Real, or rental scam?",
  rentViewingAsk: "Last one. Real, or rental scam?",
  talkAskRent: "What do you think? Is this real, or a rental scam?",
  rentAbroadHint: "Here's a clue. Can you see the flat before you pay? And who would the money go to?",
  rentAgentHint: "Here's a clue. When do you pay, and what happens to your deposit?",
  rentRushHint: "Here's a clue. Is it rushing you? And is it asking you to pay before you've seen the room?",
  rentViewingHint: "Here's a clue. Does it ask for any money? How does it tell you to get in touch?",
  rentAbroadRight:
    "Yes! That's a rental scam. The rent is far too cheap, you can't see the flat, and they want a bank transfer first. Never pay for a home you haven't seen.",
  rentAbroadWrong:
    "That one was a rental scam. The owner is away, so you can't see the flat, and they want the deposit by bank transfer first. Never pay for a home you haven't seen.",
  rentAgentRight:
    "That's right! It's real. You see the flat first, sign a contract, and your deposit goes into a protection scheme. That's how a real letting agent works.",
  rentAgentWrong:
    "This one is real. You see the flat first, then sign a contract. Your deposit is kept safe in a government-approved scheme, so you can get it back.",
  rentRushRight:
    "Spot on! It's a scam. It rushes you, says no viewing is needed, and wants money in a personal account today. Real landlords let you look first.",
  rentRushWrong:
    "That one was a scam. It rushes you, skips the viewing, and wants money in a personal account. Pressure to pay fast is a big warning sign.",
  rentViewingRight:
    "Brilliant! That's real. It asks for no money, and tells you to ring the office on the number from their own website. That's the safe way.",
  rentViewingWrong:
    "This one was real. It asks for nothing, and tells you not to pay until you've signed your tenancy agreement. That's what a real agent says.",
  housingDone:
    "Well done. Remember: always see a home before you pay. Never send a deposit by bank transfer to someone you've never met. And if you feel rushed, stop and check.",

  // Tutor screens
  tutorIntro:
    "Start a workshop to get a room code. Learners type it into their own phones, and you'll see how the group is getting on. You'll only ever see totals, never names.",
  tutorRunning:
    "Your workshop is running. Show everyone this room code. The totals below update every few seconds.",

  // Progress and certificate
  progress:
    "Here is your progress code. Write it down, or print your certificate. Next time, type the code in and you'll carry on where you left off. We don't keep your name or any personal details.",
  surgeryIntro:
    "Oakfield Surgery is opening soon. Here you'll practise booking a doctor's appointment.",

  // The extra examples for Practise more (see examples.js)
  ...EXAMPLE_LINES,
}

// Scam text messages shown on the practice phone (not read aloud by default)
export const texts = {
  parcel: {
    id: 'parcel',
    from: 'ParcelPal',
    text: 'ParcelPal: Your parcel is held at our depot. Pay £1.99 within 24 hours or it will be returned: parcelpal-redelivery.info/pay',
    isScam: true,
  },
  bankAlert: {
    id: 'bankAlert',
    from: 'Penny Bank',
    text: 'Penny Bank: You signed in to online banking just now. If this was not you, call the number on the back of your card. We will never ask for your password or codes.',
    isScam: false,
  },
}

// Corner Market offers: real deal or fake offer?
export const offers = [
  {
    id: 'marketPhone',
    text: 'Brand new SuperPhone for £9.99! Only 3 left! Pay by bank transfer only, today only.',
    isScam: true,
  },
  {
    id: 'marketTea',
    text: 'Corner Market: 20% off Hearty tea bags this week. Add them to your basket as normal.',
    isScam: false,
  },
  {
    id: 'marketVoucher',
    text: "Congratulations! You've won a £500 Corner Market voucher. Enter your card details and PIN to claim.",
    isScam: true,
  },
  {
    id: 'marketDelivery',
    text: 'Free delivery on orders over £30. Pay by card at our checkout. Look for the padlock in the address bar.',
    isScam: false,
  },
]

// Ivy Lane Lettings: adverts and messages about renting a home. Real or rental scam?
export const homes = [
  {
    id: 'rentAbroad',
    kind: 'listing',
    from: 'Mark, private landlord',
    title: 'Two bed flat, Riverside',
    price: '£450 a month',
    text: "Lovely flat, half the usual price. I'm working abroad so I can't show you round. Send the £900 deposit by bank transfer today and I'll post you the keys.",
    isScam: true,
  },
  {
    id: 'rentAgent',
    kind: 'listing',
    from: 'Ivy Lane Lettings',
    title: 'One bed flat, Elm Road',
    price: '£850 a month',
    text: 'Book a viewing at our office on Ivy Lane. You only pay once you have seen the flat and signed a tenancy agreement. Your deposit is kept in a government-approved deposit scheme.',
    isScam: false,
  },
  {
    id: 'rentRush',
    from: 'Room Finder',
    text: 'Lots of people want this room! Pay a £200 holding fee to my personal account in the next hour or it goes to someone else. No viewing needed.',
    isScam: true,
  },
  {
    id: 'rentViewing',
    kind: 'email',
    from: 'Ivy Lane Lettings',
    subject: 'Your viewing at 12 Elm Road',
    text: "Thank you for coming to see 12 Elm Road today.\nIf you would like to rent it, please ring our office. Use the phone number on our website.\nPlease don't pay anything until you have signed your tenancy agreement.",
    isScam: false,
  },
]

// The words the voice says: list lines become their own sentences
export const spoken = (text) => text.replace(/\n- ([^\n]+)/g, (_, item) => ` ${item}.`).replace(/\n+/g, ' ')
