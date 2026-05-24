/** Sanitize Charm copy so it never sounds robotic or uses banned punctuation. */

export function sanitizeCharmText(text: string): string {
  return text
    .replace(/\u2014/g, ',')
    .replace(/\u2013/g, ',')
    .replace(/#/g, '')
    .replace(/^[\t ]*[-•*●▪▸►]\s+/gm, '')
    .replace(/\n[\t ]*[-•*●▪▸►]\s+/g, '\n')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
