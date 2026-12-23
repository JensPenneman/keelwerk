import { describe, expect, test } from 'vitest';
import { configPrefixOf } from './config-prefix-of.ts';

describe('the prefix of the config entity (G10)', () => {
  test('m2-parts gives cfg_m_parts; knobs gives cfg_knobs', () => {
    expect(configPrefixOf('m2-parts')).toBe('cfg_m_parts');
    expect(configPrefixOf('knobs')).toBe('cfg_knobs');
  });

  test('a run of other characters becomes one _, a trailing one is dropped', () => {
    expect(configPrefixOf('a-.9b')).toBe('cfg_a_b');
    expect(configPrefixOf('m01')).toBe('cfg_m');
    expect(configPrefixOf('shopCart')).toBe('cfg_shop_art');
  });
});
