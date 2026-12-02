import { describe, expect, it } from 'vitest';
import { splitPracticeName } from './brand';

describe('splitPracticeName', () => {
  it('puts the profession under the name', () => {
    expect(splitPracticeName('Mpho Lefophane Occupational Therapy')).toEqual({ name: 'Mpho Lefophane', sub: 'Occupational Therapy' });
    expect(splitPracticeName('  Mpho  Lefophane occupational therapy ')).toEqual({ name: 'Mpho Lefophane', sub: 'occupational therapy' });
  });
  it('leaves other names on one line', () => {
    expect(splitPracticeName('Lefophane Practice')).toEqual({ name: 'Lefophane Practice', sub: null });
    expect(splitPracticeName('Occupational Therapy')).toEqual({ name: 'Occupational Therapy', sub: null });
  });
});
