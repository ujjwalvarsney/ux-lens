/**
 * Clipboard-based export for Figma/FigJam. This is NOT a live Figma API
 * integration (that would need OAuth, a registered Figma app, and a backend
 * this app doesn't have) - it's a smart clipboard write, formatted so that
 * pasting into Figma/FigJam produces something meaningful:
 *
 * - FigJam auto-converts multi-line pasted plain text into separate sticky
 *   notes, one per line - so we join items with newlines.
 * - Figma can paste raw SVG markup as real editable vector layers when the
 *   clipboard offers an `image/svg+xml` entry. Not every browser allows
 *   writing that MIME type via the Clipboard API, so this falls back to
 *   plain text (still paste-able, just as a single text layer instead of
 *   vector shapes) if the browser rejects it.
 */

export async function copyAsFigJamStickies(items: string[]): Promise<void> {
  const text = items.filter(Boolean).join('\n');
  await navigator.clipboard.writeText(text);
}

export async function copyAsFigmaText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

export async function copyAsFigmaSVG(svg: string): Promise<void> {
  try {
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const item = new ClipboardItem({ 'image/svg+xml': blob });
    await navigator.clipboard.write([item]);
  } catch {
    // Browser doesn't allow writing this MIME type to the clipboard - fall
    // back to plain text so the copy still works, just as a text paste.
    await navigator.clipboard.writeText(svg);
  }
}
