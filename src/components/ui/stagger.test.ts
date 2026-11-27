import { describe, expect, it } from 'vitest';
import { stagger, staggerChildren, staggerDelay } from './stagger';

describe('stagger', () => {
  it('rises by default and waits one step per index', () => {
    expect(stagger(0)).toContain('motion-safe:animate-rise');
    expect(stagger(2)).toContain('var(--stagger-step)*2');
  });

  it('caps the delay at five steps', () => {
    expect(stagger(9)).toBe(stagger(5));
    expect(stagger(-3)).toBe(stagger(0));
  });

  it('uses the requested entrance', () => {
    expect(stagger(1, 'row')).toContain('motion-safe:animate-row-in');
    expect(stagger(1, 'enter')).toContain('motion-safe:animate-enter');
  });

  it('offers the delay alone for elements with their own entrance', () => {
    expect(staggerDelay(3)).not.toContain('animate-');
    expect(stagger(3)).toContain(staggerDelay(3));
  });

  it('staggers the children of a container from a starting step', () => {
    const classes = staggerChildren('rise', 4);
    expect(classes).toContain('*:motion-safe:animate-rise');
    expect(classes).toContain('*:nth-2:');
    expect(classes).toContain('[--stagger-start:calc(var(--stagger-step)*4)]');
  });
});
