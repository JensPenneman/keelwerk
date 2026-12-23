import { describe, expect, test } from 'vitest';
import { field } from '../fields/field.ts';
import { shape } from '../fields/shape.ts';
import { configView } from './config-view.ts';

const config = shape({
  greeting: field.string(),
  apiKey: field.secret(),
  webhookKey: field.secret().optional(),
  spareKey: field.secret().optional(),
  token: field.string().optional(),
});

describe('the view of a configuration (G10)', () => {
  test('set secrets read kw:withheld, unset stay absent, other members as stored', () => {
    const stored = {
      greeting: 'hello',
      apiKey: 'kwc1.b.t.m.apiKey.1.n.c',
      webhookKey: null,
      token: 'plain',
      extra: 7,
    };
    const view = configView(config, stored);
    expect(view).toEqual({
      greeting: 'hello',
      apiKey: 'kw:withheld',
      webhookKey: null,
      token: 'plain',
      extra: 7,
    });
    expect(Object.hasOwn(view, 'spareKey')).toBe(false);
    expect(stored.apiKey).toBe('kwc1.b.t.m.apiKey.1.n.c');
  });

  test('a secret member that holds undefined stays undefined', () => {
    expect(configView(config, { apiKey: undefined })).toEqual({ apiKey: undefined });
  });
});
