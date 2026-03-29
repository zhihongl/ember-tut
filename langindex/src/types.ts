/** A stored document chunk with its embedding vector. */
export interface Document {
  id: string;
  text: string;
  metadata?: Record<string, unknown>;
  embedding?: number[];
}

/** A single retrieval result pairing a document with its similarity score. */
export interface RetrievalResult {
  document: Document;
  score: number;
}

/** Configuration for LangIndex. */
export interface LangIndexConfig {
  /** Max words per chunk (default: 256) */
  chunkSize?: number;
  /** Overlapping words between chunks (default: 32) */
  chunkOverlap?: number;
  /** Default number of results to return (default: 5) */
  topK?: number;
}

/** Interface for embedding providers. */
export interface Embedder {
  /**
   * Train the embedder on a corpus of texts.
   * Must be called before embed().
   */
  fit(texts: string[]): void;

  /** Convert a text string into a fixed-length numeric vector. */
  embed(text: string): number[];

  /** Whether the embedder has been fitted. */
  readonly isFitted: boolean;
}
