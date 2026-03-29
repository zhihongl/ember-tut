import { chunkText } from './chunker';
import { TfIdfEmbedder } from './embedder';
import { VectorStore } from './vectorStore';
import type { Document, Embedder, LangIndexConfig, RetrievalResult } from './types';

let _idCounter = 0;

function generateId(): string {
  // Use the Web Crypto API when available, fall back to a counter-based ID
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `doc-${Date.now()}-${++_idCounter}`;
}

/**
 * LangIndex — on-device RAG pipeline for Node.js.
 *
 * Quick start:
 * ```ts
 * const index = new LangIndex();
 * index.addText('The capital of France is Paris.');
 * index.addText('Mount Everest is the tallest mountain on Earth.');
 * index.build();
 * const results = index.retrieve('What is the capital of France?');
 * console.log(results[0].document.text);
 * ```
 */
export class LangIndex {
  private readonly store: VectorStore;
  private readonly embedder: Embedder;
  private readonly config: Required<LangIndexConfig>;
  private pendingDocs: Document[] = [];
  private built = false;

  constructor(config: LangIndexConfig = {}, embedder?: Embedder) {
    this.config = {
      chunkSize: config.chunkSize ?? 256,
      chunkOverlap: config.chunkOverlap ?? 32,
      topK: config.topK ?? 5,
    };
    this.store = new VectorStore();
    this.embedder = embedder ?? new TfIdfEmbedder();
  }

  /**
   * Add a text document to the index.
   * The text is automatically chunked before storage.
   * Call `build()` after adding all documents, or rely on lazy building on first `retrieve()`.
   *
   * @param text     - Raw text to index.
   * @param metadata - Optional key-value pairs attached to every chunk.
   */
  addText(text: string, metadata?: Record<string, unknown>): this {
    const chunks = chunkText(text, this.config.chunkSize, this.config.chunkOverlap);
    for (const chunk of chunks) {
      this.pendingDocs.push({ id: generateId(), text: chunk, metadata });
    }
    this.built = false;
    return this;
  }

  /**
   * Fit the embedder on all pending documents and compute embeddings.
   * Call explicitly after all `addText()` calls for best performance,
   * or let `retrieve()` trigger it lazily.
   */
  build(): this {
    if (this.pendingDocs.length === 0) return this;

    const allTexts = this.pendingDocs.map((d) => d.text);
    this.embedder.fit(allTexts);

    this.store.clear();
    for (const doc of this.pendingDocs) {
      this.store.add({ ...doc, embedding: this.embedder.embed(doc.text) });
    }

    this.built = true;
    return this;
  }

  /**
   * Retrieve the most relevant document chunks for a query.
   * Triggers `build()` automatically if the index has pending documents.
   *
   * @param query - Natural language query string.
   * @param topK  - Override the default number of results.
   * @returns Ranked array of `RetrievalResult` objects.
   */
  retrieve(query: string, topK?: number): RetrievalResult[] {
    if (!this.built) this.build();
    if (this.store.size === 0) return [];

    const embedding = this.embedder.embed(query);
    return this.store.search(embedding, topK ?? this.config.topK);
  }

  /** Remove all documents and reset the embedder. */
  clear(): this {
    this.store.clear();
    this.pendingDocs = [];
    this.built = false;
    return this;
  }

  /** Total number of indexed document chunks. */
  get size(): number {
    return this.built ? this.store.size : this.pendingDocs.length;
  }

  /** Whether the index has been built and is ready to query. */
  get isReady(): boolean {
    return this.built;
  }

  /**
   * Serialise the entire index to a JSON-safe object for persistence.
   * Restore with `LangIndex.fromJSON()`.
   */
  toJSON(): object {
    return {
      config: this.config,
      documents: this.store.toJSON(),
    };
  }

  /**
   * Restore a previously serialised index.
   * Note: the embedder vocabulary is not stored; call `build()` after loading
   * if you need to add more documents.
   */
  static fromJSON(
    data: { config: LangIndexConfig; documents: Document[] },
    embedder?: Embedder,
  ): LangIndex {
    const instance = new LangIndex(data.config, embedder);
    instance.pendingDocs = data.documents;
    return instance;
  }
}
