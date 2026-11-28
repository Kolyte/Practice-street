// How easy is a password to guess? Works it out on the phone, the way real
// password checkers (like zxcvbn) do: it looks for the things people use and
// attackers try first (names, everyday words, common passwords, keyboard
// patterns, years and dates) and estimates how many guesses a computer would
// need. Nothing is sent anywhere.

/* ---------- What attackers try first ---------- */

// The most-used passwords (simplified from public lists of leaked passwords)
const COMMON_PASSWORDS = `password 123456 123456789 12345678 12345 qwerty abc123 password1 111111 123123 1234567 1234567890
iloveyou 000000 letmein welcome monkey dragon football baseball master sunshine princess shadow superman
qwertyuiop 654321 666666 121212 trustno1 starwars passw0rd whatever freedom hello charlie donald
loveme batman access696 login admin flower hottie azerty solo zaq1zaq1 michael jordan liverpool chelsea
arsenal manchester rangers celtic secret lovely 7777777 888888 qazwsx asdfgh zxcvbn computer internet
cookie summer winter spring autumn mustang pepper ginger buster tigger daniel jessica ashley thomas
hannah matthew andrew robert joshua jennifer michelle nicole pussycat purple orange yellow silver golden
changeme default guest test test123 temp pass mypass mypassword passport banking money cash pennybank
penny practice street practicestreet onlinebank mybank bank1 welcome1 hello123 love123 abcd1234
qwerty123 password123 letmein1 football1 iloveyou1 princess1 monkey1 dragon1 master1 sunshine1`.split(/\s+/)

// Common first names in the UK, across generations
const FIRST_NAMES = `oliver george harry jack jacob noah charlie muhammad mohammed thomas oscar william james leo alfie henry
joshua freddie archie ethan isaac alexander joseph edward samuel max daniel arthur lucas mohammad logan
theo harrison benjamin mason sebastian finley adam dylan zachary riley teddy theodore david toby jake
louie elijah reuben arlo hugo luca jaxon matthew harvey reggie michael tommy jenson ryan liam rory
alex alexandra john peter paul mark andrew richard robert stephen christopher anthony kevin brian gary
colin keith barry derek trevor nigel graham malcolm alan ian neil simon martin philip tony steve dave
mike chris rob bob bill billy fred frank albert ernest stanley ronald kenneth raymond geoffrey roger
olivia amelia isla ava emily isabella mia poppy ella lily sophia sophie grace evie scarlett ruby chloe
isabelle freya daisy florence alice phoebe matilda rosie elsie evelyn harper willow sienna jessica
millie emma lucy charlotte hannah sarah laura rebecca katie amy holly megan georgia abigail lauren
elizabeth mary margaret patricia susan linda karen helen sandra janet carol christine jean pauline
gillian jacqueline julie wendy diane anne ann joan dorothy doris betty barbara shirley sheila valerie
maureen brenda irene june joyce edna elsie hilda mabel ethel vera iris gladys ivy violet lilian
kate katherine catherine jane victoria rachel natalie claire nicola kelly emma louise zoe jade
priya aisha fatima zainab maryam amira nadia sana hassan ali omar yusuf ibrahim ahmed bilal imran
raj ravi sanjay amit deepak arjun rohan anil sunil vijay kwame kofi ama adwoa chidi emeka ngozi
tunde femi wei li chen ying mei jan piotr anna kasia tomasz agnieszka marek ewa sean patrick
siobhan aoife ciara niamh connor declan rhys dafydd gareth sian cerys morgan bethan angus fraser
hamish iain callum kirsty fiona morag eilidh`.split(/\s+/)

// Common surnames in the UK
const SURNAMES = `smith jones williams taylor brown davies evans wilson thomas johnson roberts robinson thompson
wright walker white edwards hughes green hall lewis harris clarke patel jackson wood turner martin
cooper hill ward morris moore clark lee king baker harrison morgan allen james scott phillips watson
davis parker price bennett young griffiths mitchell kelly cook carter richardson bailey collins bell
shaw murphy miller cox richards khan marshall anderson simpson ellis adams singh begum wilkinson foster
chapman powell webb rogers gray grey mason ali hussain campbell matthews owen palmer holmes mills barnes
knight lloyd butler russell barker fisher stevens jenkins murray dixon harvey graham pearson ahmed
fletcher walsh kaur gibson howard andrews stewart elliott reynolds saunders payne fox ford pearce day
brooks west lawrence cole atkinson bradley spencer gill dawson ball burton obrien watts rose booth perry
ryan grant wells armstrong francis rees hayes hart hudson newman barrett webster hunt mcdonald macdonald
mcdonnell oconnor doyle byrne kennedy reid ross hamilton stewart wallace paterson morrison young kerr`.split(/\s+/)

// Everyday words people build passwords from
const WORDS = `love baby sweet honey angel heart happy lucky magic sunny star stars moon sun sky blue red green
black white pink gold silver dog dogs cat cats puppy kitty horse bird fish tiger lion bear wolf fox
rabbit bunny mouse duck chicken cow pig sheep goat dragon monkey snake home house garden flower rose
tree water fire earth wind rain snow summer winter spring autumn christmas easter birthday family mum
mummy mam mother dad daddy father nan nanna nana gran granny grandad grandma grandpa son daughter
sister brother wife husband friend friends baby girl boy man woman king queen prince princess lady
sir life live god jesus church faith hope peace freedom free secret private personal account money
cash card bank pound pounds pence shop shopping online email mail phone mobile computer internet login
pass word words letmein open door key keys lock safe secure security hello hi welcome thanks please
good bad best better great super cool nice fun funny crazy silly little big small old new young
first last one two three four five six seven eight nine ten hundred thousand million number numbers
team club city united football rugby cricket golf tennis music song dance party holiday beach sea
ocean island mountain river lake london england britain scotland wales ireland manchester liverpool
leeds birmingham bristol glasgow edinburgh cardiff belfast york tea coffee cake chocolate cookie
pizza bread butter cheese apple banana orange lemon cherry strawberry sugar spice biscuit teapot
kettle cup mug table chair bed book books read reading write tv film films movie movies game games
play player win winner lucky number lucky seven forever always never everything nothing something
today tomorrow yesterday morning night day week month year time clock watch car cars bike train bus
road street lane avenue drive park close way garden station church school work office job doctor
nurse teacher police army navy royal union jack spitfire pirate ninja hero magic wizard fairy unicorn
balloon river ladder pencil window turtle orchard lantern violin compass anchor marble velvet
grace lily ivy violet iris daisy poppy holly hope faith joy summer autumn dawn penny pennybank practice`.split(/\s+/)

const KEYBOARD_ROWS = ['`1234567890-=', 'qwertyuiop[]', "asdfghjkl;'#", 'zxcvbnm,./', '1234567890', 'abcdefghijklmnopqrstuvwxyz']
const LEET = { '@': 'a', 4: 'a', 8: 'b', '(': 'c', 3: 'e', 6: 'g', 9: 'g', 1: 'i', '!': 'i', '|': 'i', 0: 'o', $: 's', 5: 's', 7: 't', '+': 't', 2: 'z' }

const rankMap = (list) => new Map(list.map((w, i) => [w, i + 1]))
const PASSWORDS = rankMap(COMMON_PASSWORDS)
const FIRSTS = new Set(FIRST_NAMES)
const SURNAME_SET = new Set(SURNAMES)
const WORD_SET = new Set(WORDS)

/* ---------- Finding patterns ---------- */

// Each match: { start, end, kind, guesses }
function findMatches(password, username) {
  const lower = password.toLowerCase()
  const unleet = [...lower].map((c) => LEET[c] ?? c).join('')
  const matches = []
  const n = password.length
  const nameParts = username.toLowerCase().split(/[^a-z0-9]+/).filter((p) => p.length >= 3)

  // Upper-case letters in a word only add a little: attackers try Capitals and ALLCAPS first
  const caseFactor = (s) => {
    const word = password.slice(s.start, s.end)
    if (word === word.toLowerCase()) return 1
    if (word === word[0].toUpperCase() + word.slice(1).toLowerCase() || word === word.toUpperCase()) return 2
    return Math.min(2 ** [...word].filter((c) => c !== c.toLowerCase()).length * 4, 1000)
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 3; j <= Math.min(n, i + 24); j++) {
      const plain = lower.slice(i, j)
      const swapped = unleet.slice(i, j)
      const leeted = plain !== swapped
      for (const [text, extra] of leeted ? [[plain, 1], [swapped, 4]] : [[plain, 1]]) {
        const add = (kind, guesses) => matches.push({ start: i, end: j, kind, guesses: guesses * extra })
        if (PASSWORDS.has(text)) add('common', PASSWORDS.get(text))
        if (nameParts.includes(text) || (username && text === username.toLowerCase().replace(/[^a-z0-9]/g, ''))) add('username', 10)
        if (FIRSTS.has(text) && !WORD_SET.has(text)) add('name', 2000) // Rose, Lily: everyday words too
        if (SURNAME_SET.has(text)) add('name', 2000)
        if (WORD_SET.has(text)) add('word', 20000)
      }
    }
  }
  for (const m of matches) m.guesses *= caseFactor(m)

  // Names only count as whole words: "Ball" in "Ballon" or "TeapotRiverBallon" isn't a name.
  // A word is split by spaces, symbols, digits and Capitals. In a run of
  // all-lowercase letters ("alexsmith") a name can start or end the run.
  const isBoundary = (i) => {
    if (i <= 0 || i >= n) return true
    const a = password[i - 1], b = password[i]
    const letter = (c) => /[a-z]/i.test(c)
    if (letter(a) !== letter(b)) return true
    return letter(a) && /[a-z]/.test(a) && /[A-Z]/.test(b)
  }
  const runOf = (i) => {
    let start = i, end = i
    while (start > 0 && /[a-z]/i.test(password[start - 1])) start--
    while (end < n && /[a-z]/i.test(password[end])) end++
    return { start, end, lower: password.slice(start, end) === password.slice(start, end).toLowerCase() }
  }
  for (let k = matches.length - 1; k >= 0; k--) {
    const m = matches[k]
    if (m.kind !== 'name') continue
    const whole = isBoundary(m.start) && isBoundary(m.end)
    const run = runOf(m.start)
    const lowerEdge = run.lower && (m.start === run.start || m.end === run.end)
    if (!whole && !lowerEdge) matches.splice(k, 1)
  }

  // Full names. Attackers have lists of hundreds of thousands of surnames, so a
  // word next to a first name ("Alex Kowalski", "alexkowalski") counts as a
  // surname, and a word next to a surname counts as a first name. Only whole
  // words count: the "ball" in "Balloon" isn't a name.
  const words = [...password.matchAll(/[A-Z]?[a-z]+|[A-Z]+(?![a-z])/g)].map((w) => ({ start: w.index, end: w.index + w[0].length, text: w[0] }))
  const runs = [...password.matchAll(/[A-Za-z]+/g)].map((r) => ({ start: r.index, end: r.index + r[0].length, text: r[0] }))
  const nameAt = (start, end) => matches.push({ start, end, kind: 'name', guesses: 1e5 * 2 })
  for (const m of matches.filter((x) => x.kind === 'name')) {
    const i = words.findIndex((w) => w.start === m.start && w.end === m.end)
    if (i >= 0) {
      const capital = /^[A-Z]/.test(words[i].text)
      for (const other of [words[i + 1], words[i - 1]]) {
        const gap = other && (other.start > m.start ? other.start - m.end : m.start - other.end)
        if (other && gap <= 1 && other.text.length >= 2 && /^[A-Z]/.test(other.text) === capital) nameAt(other.start, other.end)
      }
      continue
    }
    // all in lower case with no gap: "alexkowalski", "kolawolesmith"
    const run = runs.find((r) => r.start <= m.start && r.end >= m.end)
    if (run && run.text === run.text.toLowerCase()) {
      if (m.start === run.start && run.end - m.end >= 2) nameAt(m.end, run.end)
      if (m.end === run.end && m.start - run.start >= 2) nameAt(run.start, m.start)
    }
  }
  // Two capitalised words and nothing else ("Kolawole Adeyemi") looks like a name too
  const twoWords = /^([A-Z][a-z]{1,15})[\s.-]([A-Z][a-z]{1,20})$/.exec(password)
  if (twoWords) {
    matches.push({ start: 0, end: twoWords[1].length, kind: 'name', guesses: 1e5 * 2 })
    matches.push({ start: password.length - twoWords[2].length, end: password.length, kind: 'name', guesses: 1e5 * 2 })
  }

  // Keyboard runs and sequences (qwerty, asdf, 1234, abcd), forwards or backwards
  for (let i = 0; i < n; i++) {
    for (const row of KEYBOARD_ROWS) {
      for (const dir of [row, [...row].reverse().join('')]) {
        let j = i
        let at = dir.indexOf(lower[i])
        if (at < 0) continue
        while (j + 1 < n && dir[at + 1] === lower[j + 1]) { j++; at++ }
        if (j - i + 1 >= 3) matches.push({ start: i, end: j + 1, kind: 'pattern', guesses: 50 * (j - i + 1) })
      }
    }
  }

  // The same character over and over (aaaa, 1111), or the same chunk twice (abcabc, catcat)
  for (let i = 0; i < n; i++) {
    let j = i
    while (j + 1 < n && lower[j + 1] === lower[i]) j++
    if (j - i + 1 >= 3) matches.push({ start: i, end: j + 1, kind: 'repeat', guesses: 12 * (j - i + 1) })
    for (let len = 2; i + len * 2 <= n; len++) {
      const chunk = lower.slice(i, i + len)
      let k = i + len
      while (lower.slice(k, k + len) === chunk) k += len
      if (k > i + len) matches.push({ start: i, end: k, kind: 'repeat', guesses: 100 * len * ((k - i) / len) })
    }
  }

  // Years (1950, 2024) and dates (251258, 25121958, 25/12/58, 1958-12-25).
  // Only whole groups of digits count, so a long string of random digits
  // ("31415926535") isn't mistaken for a date.
  for (const g of password.matchAll(/[0-9]+/g)) {
    const digits = g[0], at = g.index
    // a year on its own, or at the start or end of a group of digits ("1958", "19581", "alex1958")
    for (const [y, offset] of [[digits.slice(0, 4), 0], [digits.slice(-4), digits.length - 4]]) {
      if (digits.length >= 4 && digits.length <= 6 && /^(19[0-9]{2}|20[0-4][0-9])$/.test(y)) {
        matches.push({ start: at + offset, end: at + offset + 4, kind: 'date', guesses: 150 })
      }
    }
    if (digits.length === 6 || digits.length === 8) {
      const d = Number(digits.slice(0, 2)), mo = Number(digits.slice(2, 4))
      const looksLikeDate = (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) || (digits.length === 8 && /^(19|20)/.test(digits))
      if (looksLikeDate) matches.push({ start: at, end: at + digits.length, kind: 'date', guesses: 40000 })
    }
  }
  for (const m of password.matchAll(/\b([0-3]?[0-9])[/.-]([01]?[0-9])[/.-]((19|20)?[0-9]{2})\b|\b((19|20)[0-9]{2})[/.-]([01]?[0-9])[/.-]([0-3]?[0-9])\b/g)) {
    matches.push({ start: m.index, end: m.index + m[0].length, kind: 'date', guesses: 40000 })
  }
  return matches
}

// How many different characters a computer would try for one unknown character
function charPool(c) {
  if (/[a-z]/.test(c)) return 26
  if (/[A-Z]/.test(c)) return 26
  if (/[0-9]/.test(c)) return 10
  if (c === ' ') return 3 // spaces between words add very little
  return 33
}

// The cheapest way to guess the whole password: try every way of splitting it
// into known patterns and unknown characters, and keep the easiest.
export function estimateGuesses(password, username = '') {
  const n = password.length
  if (!n) return { guesses: 0, parts: [] }
  const matches = findMatches(password, username)
  const byEnd = Array.from({ length: n + 1 }, () => [])
  for (const m of matches) byEnd[m.end].push(m)

  // best[i] = log10 of guesses for the first i characters; pieces counts parts
  const best = new Array(n + 1).fill(Infinity)
  const how = new Array(n + 1).fill(null)
  best[0] = 0
  for (let i = 1; i <= n; i++) {
    // one unknown character
    const brute = best[i - 1] + Math.log10(charPool(password[i - 1]))
    if (brute < best[i]) { best[i] = brute; how[i] = { start: i - 1, end: i, kind: 'unknown' } }
    for (const m of byEnd[i]) {
      // each extra piece costs a little, because the attacker must also guess how the pieces join
      const cost = best[m.start] + Math.log10(m.guesses) + (m.start > 0 ? Math.log10(2) : 0)
      if (cost < best[i]) { best[i] = cost; how[i] = m }
    }
  }
  const parts = []
  for (let i = n; i > 0; i = how[i].start) parts.unshift({ ...how[i], text: password.slice(how[i].start, how[i].end) })
  // join runs of unknown characters into one part
  const joined = []
  for (const p of parts) {
    const last = joined[joined.length - 1]
    if (p.kind === 'unknown' && last?.kind === 'unknown') { last.end = p.end; last.text += p.text }
    else joined.push({ ...p })
  }
  return { log10: best[n], guesses: 10 ** best[n], parts: joined }
}

/* ---------- In plain words ---------- */

// A computer trying 100,000 guesses a second (a well-protected website being attacked offline)
export function timeToGuess(log10Guesses) {
  const seconds = 10 ** (log10Guesses - 5)
  const units = [
    [60, 'second'], [60, 'minute'], [24, 'hour'], [30, 'day'], [12, 'month'], [100, 'year'],
  ]
  if (seconds < 1) return 'instantly'
  let value = seconds
  for (const [size, name] of units) {
    if (value < size) {
      const n = Math.max(1, Math.round(value))
      return `about ${n} ${name}${n === 1 ? '' : 's'}`
    }
    value /= size
  }
  return value < 10 ? 'hundreds of years' : 'thousands of years or more'
}

export const STRONG_LOG10 = 12 // a trillion guesses: months to years for an attacker

// The checklist the learner sees, and an overall verdict
export function checkPassword(password, username = '') {
  const { log10 = 0, parts } = estimateGuesses(password, username)
  const has = (kind) => password.length > 0 && parts.some((p) => p.kind === kind)
  // A well-known password tucked inside a long passphrase ("purple" in
  // "purple elephant dancing") is fine; it matters when it's most of the password.
  const commonShare = parts.filter((p) => p.kind === 'common').reduce((n, p) => n + p.text.length, 0) / Math.max(password.length, 1)
  const checks = [
    { ok: password.length >= 12, text: 'At least 12 characters long (three random words is an easy way)' },
    { ok: password.length > 0 && commonShare < 0.5, text: 'Not a well-known password like "password123" or "letmein"' },
    { ok: password.length > 0 && !has('name') && !has('username'), text: "No names: not yours, your username's, or anyone else's" },
    { ok: password.length > 0 && !has('pattern') && !has('repeat'), text: 'No patterns like 1234, abcd, qwerty or aaaa' },
    { ok: password.length > 0 && !has('date'), text: 'No years or dates, like 1958 or a birthday' },
  ]
  const score = password.length === 0 ? 0 : log10 < 6 ? 1 : log10 < 9 ? 2 : log10 < STRONG_LOG10 ? 3 : 4
  const strong = checks.every((c) => c.ok) && log10 >= STRONG_LOG10
  return { checks, score, strong, log10, parts, time: timeToGuess(log10) }
}
