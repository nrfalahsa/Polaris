import { describe, it, expect } from 'vitest';
import { generateSlug } from './utils';

describe('utils', () => {
  it('generateSlug should format string to slug', () => {
    expect(generateSlug('Hello World')).toBe('hello-world');
    expect(generateSlug('Pemrograman Berbasis Objek')).toBe('pemrograman-berbasis-objek');
    expect(generateSlug('123 Test!')).toBe('123-test');
  });
});