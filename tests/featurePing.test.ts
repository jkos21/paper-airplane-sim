import { beforeEach, describe, expect, it } from 'vitest';
import { pingFeature, resetSeenFeaturesForTests } from '../src/utils/featurePing';

const FEATURE_SLUGS = [
  'studio',
  'flight-arena',
  'crease-editor',
  'preset-select',
] as const;

describe('pingFeature', () => {
  beforeEach(() => {
    resetSeenFeaturesForTests();
  });

  it('sends cookieless GET requests with low priority for all feature slugs', () => {
    const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
    const fakeFetch: typeof fetch = (async (input, init) => {
      calls.push({ url: String(input), init });
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    for (const slug of FEATURE_SLUGS) {
      expect(pingFeature(slug, fakeFetch)).toBe(true);
    }

    expect(calls).toHaveLength(FEATURE_SLUGS.length);
    for (let i = 0; i < FEATURE_SLUGS.length; i += 1) {
      const { url, init } = calls[i];
      expect(url).toBe(`/_feature/${FEATURE_SLUGS[i]}`);
      expect(init?.method).toBe('GET');
      expect(init?.keepalive).toBe(true);
      expect(init?.cache).toBe('no-store');
      expect((init as Record<string, unknown>)?.priority).toBe('low');
    }
  });

  it('deduplicates repeated slugs until reset', () => {
    let count = 0;
    const fakeFetch: typeof fetch = (async () => {
      count += 1;
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    expect(pingFeature('flight-arena', fakeFetch)).toBe(true);
    expect(pingFeature('flight-arena', fakeFetch)).toBe(false);
    expect(count).toBe(1);

    resetSeenFeaturesForTests();
    expect(pingFeature('flight-arena', fakeFetch)).toBe(true);
    expect(count).toBe(2);
  });

  it('rejects invalid slugs without calling fetch', () => {
    let count = 0;
    const fakeFetch: typeof fetch = (async () => {
      count += 1;
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    const invalid = [
      '',
      'UpperCase',
      '-leading-dash',
      '_leading_underscore',
      'has/slash',
      'has space',
      'has?query=1',
      '../traversal',
      'a'.repeat(65),
    ];

    for (const slug of invalid) {
      expect(pingFeature(slug, fakeFetch)).toBe(false);
    }
    expect(count).toBe(0);
  });

  it('suppresses synchronous throws and rejected promises', async () => {
    const throwingFetch: typeof fetch = (() => {
      throw new Error('network down');
    }) as typeof fetch;

    expect(pingFeature('studio', throwingFetch)).toBe(false);

    const rejectingFetch: typeof fetch = (async () => {
      throw new Error('offline');
    }) as typeof fetch;

    expect(pingFeature('preset-select', rejectingFetch)).toBe(true);
    await Promise.resolve();
  });
});
