/**
 * Splits `text` into overlapping word-based chunks.
 *
 * @param text        - The input text to split.
 * @param chunkSize   - Maximum number of words per chunk.
 * @param chunkOverlap - Number of words shared between consecutive chunks.
 * @returns An array of non-empty text chunks.
 */
export function chunkText(
  text: string,
  chunkSize = 256,
  chunkOverlap = 32,
): string[] {
  if (chunkSize <= 0) throw new RangeError('chunkSize must be greater than 0');
  if (chunkOverlap < 0) throw new RangeError('chunkOverlap must be >= 0');
  if (chunkOverlap >= chunkSize)
    throw new RangeError('chunkOverlap must be less than chunkSize');

  const words = text.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return [];
  if (words.length <= chunkSize) return [words.join(' ')];

  const chunks: string[] = [];
  const step = chunkSize - chunkOverlap;

  for (let start = 0; start < words.length; start += step) {
    const slice = words.slice(start, start + chunkSize);
    chunks.push(slice.join(' '));

    if (start + chunkSize >= words.length) break;
  }

  return chunks;
}
