import type { Embedder } from './types';

/**
 * TF-IDF based embedder that runs entirely on-device with no external API calls.
 *
 * Workflow:
 *   1. Call `fit(texts)` with your full corpus to build the vocabulary and IDF weights.
 *   2. Call `embed(text)` to get a normalized TF-IDF vector for any text.
 */
export class TfIdfEmbedder implements Embedder {
  private vocabulary: Map<string, number> = new Map();
  private idfWeights: number[] = [];
  private _isFitted = false;

  get isFitted(): boolean {
    return this._isFitted;
  }

  /** Lowercase, strip punctuation, and split into tokens. */
  tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 1);
  }

  /**
   * Build the vocabulary and IDF table from a corpus.
   * Re-calling fit() resets all prior state.
   */
  fit(texts: string[]): void {
    if (texts.length === 0) throw new Error('Cannot fit on an empty corpus');

    const docCount = texts.length;
    const termDf = new Map<string, number>();

    for (const text of texts) {
      const unique = new Set(this.tokenize(text));
      for (const token of unique) {
        termDf.set(token, (termDf.get(token) ?? 0) + 1);
      }
    }

    // Sorted for deterministic vector indices
    const terms = Array.from(termDf.keys()).sort();

    this.vocabulary = new Map(terms.map((term, idx) => [term, idx]));

    // Smooth IDF: log((N+1)/(df+1)) + 1
    this.idfWeights = terms.map((term) => {
      const df = termDf.get(term) ?? 0;
      return Math.log((docCount + 1) / (df + 1)) + 1;
    });

    this._isFitted = true;
  }

  /**
   * Produce a unit-length TF-IDF vector for the given text.
   * Requires fit() to have been called first.
   */
  embed(text: string): number[] {
    if (!this._isFitted) throw new Error('Call fit() before embed()');

    const tokens = this.tokenize(text);
    const tf = new Array<number>(this.vocabulary.size).fill(0);

    for (const token of tokens) {
      const idx = this.vocabulary.get(token);
      if (idx !== undefined) (tf[idx] as number)++;
    }

    const docLen = tokens.length || 1;
    const raw = tf.map((count, idx) => (count / docLen) * (this.idfWeights[idx] ?? 1));

    // L2 normalise so cosine similarity == dot product
    const norm = Math.sqrt(raw.reduce((s, v) => s + v * v, 0));
    return norm > 0 ? raw.map((v) => v / norm) : raw;
  }

  /** Number of unique terms in the vocabulary. */
  get vocabularySize(): number {
    return this.vocabulary.size;
  }
}
