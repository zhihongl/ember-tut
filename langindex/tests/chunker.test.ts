import { chunkText } from '../src/chunker';

describe('chunkText', () => {
  it('returns empty array for empty string', () => {
    expect(chunkText('')).toEqual([]);
    expect(chunkText('   ')).toEqual([]);
  });

  it('returns single chunk when text fits within chunkSize', () => {
    const text = 'hello world foo bar';
    expect(chunkText(text, 10, 2)).toEqual([text]);
  });

  it('splits text into multiple chunks', () => {
    const words = Array.from({ length: 20 }, (_, i) => `word${i}`);
    const text = words.join(' ');
    const chunks = chunkText(text, 10, 2);
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c) => expect(c.split(' ').length).toBeLessThanOrEqual(10));
  });

  it('creates overlapping chunks', () => {
    const words = Array.from({ length: 12 }, (_, i) => `w${i}`);
    const text = words.join(' ');
    const chunks = chunkText(text, 8, 4);
    // chunk[0] ends with words 4-7; chunk[1] starts with words 4-7
    const tail = chunks[0]!.split(' ').slice(-4);
    const head = chunks[1]!.split(' ').slice(0, 4);
    expect(tail).toEqual(head);
  });

  it('throws on invalid chunkSize', () => {
    expect(() => chunkText('hi', 0)).toThrow(RangeError);
    expect(() => chunkText('hi', -1)).toThrow(RangeError);
  });

  it('throws when chunkOverlap >= chunkSize', () => {
    expect(() => chunkText('hi', 5, 5)).toThrow(RangeError);
    expect(() => chunkText('hi', 5, 6)).toThrow(RangeError);
  });

  it('throws on negative chunkOverlap', () => {
    expect(() => chunkText('hi', 5, -1)).toThrow(RangeError);
  });
});
