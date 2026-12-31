import { textWidth } from '../../../modules/breathing-canvas';

const MIN_SIZE = 11;

/**
 * Widest piece of a text that must stay whole. Japanese has no spaces, so there it is the full text.
 * Measured in bold, because iOS Bold Text draws lighter weights that heavy. The spare point covers
 * layout rounding to whole pixels.
 */
export const widestWord = (text: string, size: number, letterSpacing = 0) =>
  Math.ceil(Math.max(...text.trim().split(/\s+/).map((word) => textWidth(word, size, 'bold', letterSpacing)))) + 1;

/** The given size, or the largest smaller one at which no word is wider than the line. */
export function wholeWordSize(text: string, size: number, lineWidth: number, letterSpacing = 0) {
  while (size > MIN_SIZE && widestWord(text, size, letterSpacing) > lineWidth) size -= 0.5;
  return size;
}
