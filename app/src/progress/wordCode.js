// Turns progress into a friendly word code like "blue-otter-42", and back.
//
// How it works:
// - Each lesson is one "bit" (a yes/no switch). Up to 8 lessons fit in a number from 0 to 255.
// - The number at the end (10 to 99) is picked at random. We use it to "mix up"
//   the progress number, so two learners with the same progress get different codes.
// - The colour and animal hold the mixed-up number: 16 colours x 16 animals = 256 slots.
// No names, emails or other personal details are ever part of the code.

import { LESSONS } from './lessons.js'

const COLOURS = ['red', 'blue', 'green', 'gold', 'pink', 'teal', 'plum', 'mint',
  'amber', 'coral', 'navy', 'lilac', 'peach', 'ruby', 'sky', 'olive']
const ANIMALS = ['otter', 'badger', 'robin', 'hedgehog', 'fox', 'owl', 'swan', 'hare',
  'puffin', 'mole', 'deer', 'wren', 'seal', 'frog', 'bee', 'duck']

// A small scramble based on the number, so the code looks different each time.
const mask = (n) => (n * 151 + 73) % 256

export function makeCode(done) {
  let bits = 0
  LESSONS.forEach((lesson, i) => {
    if (done.includes(lesson.id)) bits |= 1 << i
  })
  const number = 10 + Math.floor(Math.random() * 90)
  const mixed = bits ^ mask(number)
  return `${COLOURS[mixed >> 4]}-${ANIMALS[mixed & 15]}-${number}`
}

// Returns the list of finished lesson ids, or null if the code doesn't look right.
export function readCode(code) {
  const parts = code.trim().toLowerCase().split(/[\s-]+/)
  if (parts.length !== 3) return null
  const c = COLOURS.indexOf(parts[0])
  const a = ANIMALS.indexOf(parts[1])
  const number = Number(parts[2])
  if (c < 0 || a < 0 || !(number >= 10 && number <= 99)) return null
  const bits = ((c << 4) | a) ^ mask(number)
  if (bits >> LESSONS.length) return null // spare bits must be empty, catches typos
  return LESSONS.filter((_, i) => bits & (1 << i)).map((l) => l.id)
}
