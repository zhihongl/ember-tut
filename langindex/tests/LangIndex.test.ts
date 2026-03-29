import { LangIndex } from '../src/LangIndex';

const documents = [
  'The capital of France is Paris. Paris is known for the Eiffel Tower.',
  'Machine learning is a branch of artificial intelligence that learns from data.',
  'The Amazon rainforest produces 20% of the worlds oxygen.',
  'JavaScript is a programming language used primarily for web development.',
  'The Great Wall of China stretches over 13000 miles.',
];

describe('LangIndex', () => {
  let index: LangIndex;

  beforeEach(() => {
    index = new LangIndex();
  });

  describe('construction', () => {
    it('starts empty and unbuilt', () => {
      expect(index.size).toBe(0);
      expect(index.isReady).toBe(false);
    });

    it('accepts custom config', () => {
      const custom = new LangIndex({ chunkSize: 64, chunkOverlap: 8, topK: 3 });
      expect(custom.size).toBe(0);
    });
  });

  describe('addText', () => {
    it('increases size after adding text', () => {
      index.addText('Hello world');
      expect(index.size).toBe(1);
    });

    it('supports method chaining', () => {
      const result = index.addText('foo').addText('bar');
      expect(result).toBe(index);
    });

    it('marks index as not ready after adding new text', () => {
      documents.forEach((d) => index.addText(d));
      index.build();
      expect(index.isReady).toBe(true);

      index.addText('new document');
      expect(index.isReady).toBe(false);
    });
  });

  describe('build', () => {
    it('marks index as ready', () => {
      index.addText('hello world');
      index.build();
      expect(index.isReady).toBe(true);
    });

    it('is a no-op with no documents', () => {
      index.build();
      expect(index.isReady).toBe(false);
    });
  });

  describe('retrieve', () => {
    beforeEach(() => {
      documents.forEach((d) => index.addText(d));
    });

    it('returns results for a query', () => {
      const results = index.retrieve('What is the capital of France?');
      expect(results.length).toBeGreaterThan(0);
    });

    it('returns at most topK results', () => {
      const results = index.retrieve('programming language', 2);
      expect(results.length).toBeLessThanOrEqual(2);
    });

    it('returns results sorted by descending score', () => {
      const results = index.retrieve('machine learning AI');
      for (let i = 1; i < results.length; i++) {
        expect(results[i - 1]!.score).toBeGreaterThanOrEqual(results[i]!.score);
      }
    });

    it('returns relevant document for geography query', () => {
      const results = index.retrieve('capital city Paris France');
      const topText = results[0]!.document.text.toLowerCase();
      expect(topText).toMatch(/paris|france|capital/);
    });

    it('returns relevant document for programming query', () => {
      const results = index.retrieve('JavaScript web development programming');
      const topText = results[0]!.document.text.toLowerCase();
      expect(topText).toMatch(/javascript|programming|web/);
    });

    it('triggers lazy build if not already built', () => {
      expect(index.isReady).toBe(false);
      const results = index.retrieve('test');
      expect(index.isReady).toBe(true);
      expect(Array.isArray(results)).toBe(true);
    });

    it('returns empty array when index is empty', () => {
      const empty = new LangIndex();
      expect(empty.retrieve('anything')).toEqual([]);
    });
  });

  describe('clear', () => {
    it('resets the index', () => {
      documents.forEach((d) => index.addText(d));
      index.build();
      index.clear();
      expect(index.size).toBe(0);
      expect(index.isReady).toBe(false);
      expect(index.retrieve('Paris')).toEqual([]);
    });

    it('supports method chaining', () => {
      expect(index.clear()).toBe(index);
    });
  });

  describe('serialisation', () => {
    it('round-trips through toJSON / fromJSON', () => {
      documents.forEach((d) => index.addText(d));
      index.build();

      const original = index.retrieve('Paris France capital');

      const json = index.toJSON() as { config: object; documents: object[] };
      const restored = LangIndex.fromJSON(
        json as Parameters<typeof LangIndex.fromJSON>[0],
      );
      const fromRestored = restored.retrieve('Paris France capital');

      // Same top document text
      expect(fromRestored[0]?.document.text).toBe(original[0]?.document.text);
    });
  });

  describe('metadata', () => {
    it('preserves metadata on retrieved documents', () => {
      const meta = { source: 'wiki', lang: 'en' };
      index.addText('The sun is a star at the centre of the solar system.', meta);
      const results = index.retrieve('sun star solar');
      expect(results[0]?.document.metadata).toEqual(meta);
    });
  });
});
