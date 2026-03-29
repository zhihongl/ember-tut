import { TfIdfEmbedder } from '../src/embedder';

const corpus = [
  'The quick brown fox jumps over the lazy dog',
  'Machine learning is a subset of artificial intelligence',
  'Paris is the capital and most populous city of France',
  'The Eiffel Tower is located in Paris France',
  'Neural networks are inspired by biological neurons',
];

describe('TfIdfEmbedder', () => {
  let embedder: TfIdfEmbedder;

  beforeEach(() => {
    embedder = new TfIdfEmbedder();
  });

  it('is not fitted initially', () => {
    expect(embedder.isFitted).toBe(false);
  });

  it('throws embed() before fit()', () => {
    expect(() => embedder.embed('hello')).toThrow('Call fit() before embed()');
  });

  it('throws fit() on empty corpus', () => {
    expect(() => embedder.fit([])).toThrow();
  });

  it('becomes fitted after fit()', () => {
    embedder.fit(corpus);
    expect(embedder.isFitted).toBe(true);
    expect(embedder.vocabularySize).toBeGreaterThan(0);
  });

  it('returns a vector of correct dimension', () => {
    embedder.fit(corpus);
    const v = embedder.embed('Paris France');
    expect(v.length).toBe(embedder.vocabularySize);
  });

  it('produces normalised vectors (L2 norm ≈ 1)', () => {
    embedder.fit(corpus);
    const v = embedder.embed('machine learning');
    const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    expect(norm).toBeCloseTo(1, 5);
  });

  it('returns zero vector for out-of-vocabulary text', () => {
    embedder.fit(corpus);
    const v = embedder.embed('zzz qqq xxx');
    expect(v.every((x) => x === 0)).toBe(true);
  });

  it('similar texts produce higher cosine similarity than dissimilar texts', () => {
    embedder.fit(corpus);
    const paris = embedder.embed('Paris is the capital of France');
    const eiffel = embedder.embed('Eiffel Tower Paris France');
    const fox = embedder.embed('quick brown fox lazy dog');

    const dotSimilar = paris.reduce((s, v, i) => s + v * (eiffel[i] ?? 0), 0);
    const dotDissimilar = paris.reduce((s, v, i) => s + v * (fox[i] ?? 0), 0);

    expect(dotSimilar).toBeGreaterThan(dotDissimilar);
  });

  it('tokenize strips punctuation and lowercases', () => {
    const tokens = embedder.tokenize('Hello, World! How are you?');
    expect(tokens).not.toContain('Hello,');
    expect(tokens).toContain('hello');
    expect(tokens).toContain('world');
  });
});
