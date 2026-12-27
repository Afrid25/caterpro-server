// Sentences without AI and without any amount. The cards below them carry the numbers.
const REPLIES = {
  en: {
    fit: 'These packages fit what you told me. Every price below is the real fixed price.',
    closest: 'No package fits everything you asked for. These are the closest ones. Fewer guests, more guests or a higher budget can open more choices.',
    empty: 'There is no package to suggest right now. Please look at the Packages page again later.',
    general: 'Tell me the event, the number of guests and your budget, and I will look for a package.',
  },
  bn: {
    fit: 'আপনার চাহিদার সঙ্গে এই প্যাকেজগুলো মেলে। নিচের প্রতিটি দাম আসল নির্ধারিত দাম।',
    closest: 'আপনার সব চাহিদার সঙ্গে মেলে এমন প্যাকেজ নেই। এগুলো সবচেয়ে কাছাকাছি। অতিথির সংখ্যা বা বাজেট বদলালে আরও প্যাকেজ পাওয়া যেতে পারে।',
    empty: 'এই মুহূর্তে দেখানোর মতো কোনো প্যাকেজ নেই। পরে আবার প্যাকেজ পেজ দেখুন।',
    general: 'অনুষ্ঠানের ধরন, অতিথির সংখ্যা আর বাজেট বলুন, আমি প্যাকেজ খুঁজে দেব।',
  },
  banglish: {
    fit: 'Apnar chahidar sathe ei package gulo mile. Nicher protita dam ashol fixed dam.',
    closest: 'Apnar shob chahidar sathe mile emon package nei. Egulo shobcheye kachakachi. Guest er shongkha ba budget bodlale aro package paoa jete pare.',
    empty: 'Ei muhurte dekhanor moto kono package nei. Pore abar Packages page dekhun.',
    general: 'Event er dhoron, guest koto jon ar budget koto bolun, ami package khuje debo.',
  },
}

const BANGLA = /\p{Script=Bengali}/u
const BANGLISH = /\b(?:ami|amar|amader|apni|apnar|jonno|koto|lagbe|chai|ache|kivabe|kibhabe|kemne|dorkar|hobe|korte|joner?|kokhon|naki|taka|dite|diye|bolun|bolen|dekhao|ki|er|theke|khabar)\b/i

export function getLanguage(text) {
  if (BANGLA.test(text)) return 'bn'
  return BANGLISH.test(text) ? 'banglish' : 'en'
}

export function getPlainReply(message, { hasNeeds, isFit, hasPackages }) {
  const replies = REPLIES[getLanguage(message)]
  if (!hasPackages) return replies.empty
  if (!hasNeeds) return replies.general
  return isFit ? replies.fit : replies.closest
}
