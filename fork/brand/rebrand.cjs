/**
 * Our product name, applied while the app is built.
 *
 * The official sources keep saying "GenOffice", so a sync brings no conflicts
 * and text the official project adds later is renamed as well. Lowercase
 * `genoffice` (package names, the command line, file markers) is an internal
 * identifier and is never touched.
 *
 * No imports here: the Vite configs inline this file into an ES module.
 */
const PRODUCT_NAME = 'X Office'

/** Bundled font families are looked up by these exact names. */
const FONT_WORDS = [
  'Balanced Space',
  'Barlow',
  'Batang',
  'Bengali',
  'Box Drawing',
  'Che Latin',
  'Cordia',
  'DM Sans',
  'Ethiopic',
  'Fullwidth',
  'Gothic',
  'Heiti',
  'Hiragino',
  'MS Mincho',
  'MingLiU',
  'Myungjo',
  'PMincho',
  'PUA Blank',
  'Poppins',
  'Sans KR',
  'Sarabun',
  'Serif KR',
  'SimSun',
  'Songti',
  'Symbol',
  'Tamil',
  'UI Kana',
  'YaHei',
]

/** Not renamed: identifiers, font families, and a marker stored inside saved PDFs. */
const NAME = new RegExp(
  `(?<![A-Za-z0-9_$])GenOffice(?![A-Za-z0-9_$])(?! (?:${FONT_WORDS.join('|')})\\b)` +
    '(?! \\[A-Za-z)(?! visual signature field)',
  'g',
)

/** A line with this comment keeps the old name (code that looks for old data). */
const KEEP_LINE = 'brand:keep'

function rebrandLine(line) {
  if (line.includes(KEEP_LINE)) return line
  return (
    line
      // an HTTP product token cannot hold a space
      .replace(/(?<![A-Za-z0-9_$])GenOffice\/(?=\$\{|\d)/g, `${PRODUCT_NAME.replace(/\s/g, '')}/`)
      .replace(NAME, PRODUCT_NAME)
  )
}

function rebrand(text) {
  return text.includes('GenOffice') ? text.split('\n').map(rebrandLine).join('\n') : text
}

module.exports = { PRODUCT_NAME, rebrand }
