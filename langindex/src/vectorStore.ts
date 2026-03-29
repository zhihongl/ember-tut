import type { Document, RetrievalResult } from './types';

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    const ai = a[i] ?? 0;
    const bi = b[i] ?? 0;
    dot += ai * bi;
    normA += ai * ai;
    normB += bi * bi;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * In-memory vector store with cosine-similarity nearest-neighbour search.
 * All data lives in the process — no network calls, no external database.
 */
export class VectorStore {
  private documents: Document[] = [];

  /** Insert a document (must have an `embedding` set). */
  add(document: Document): void {
    if (!document.embedding || document.embedding.length === 0) {
      throw new Error(`Document "${document.id}" has no embedding`);
    }
    this.documents.push({ ...document });
  }

  /**
   * Return the `topK` most similar documents to `queryEmbedding`.
   * Results are sorted by descending score.
   */
  search(queryEmbedding: number[], topK = 5): RetrievalResult[] {
    if (this.documents.length === 0) return [];

    return this.documents
      .map((doc) => ({
        document: doc,
        score: cosineSimilarity(queryEmbedding, doc.embedding ?? []),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  /** Number of stored documents. */
  get size(): number {
    return this.documents.length;
  }

  /** Remove all documents. */
  clear(): void {
    this.documents = [];
  }

  /** Serialise the store to a plain array (for persistence). */
  toJSON(): Document[] {
    return this.documents.map((d) => ({ ...d }));
  }

  /** Restore the store from a previously serialised array. */
  fromJSON(documents: Document[]): void {
    this.documents = documents.map((d) => ({ ...d }));
  }
}
