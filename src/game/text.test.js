import { describe, expect, it } from 'vitest';
import { sentenceCase } from './text';

describe('sentenceCase', () => {
  it('büyük harfli adı Türkçe kurallarıyla küçültür', () => {
    expect(sentenceCase('V HARFİ')).toBe('V harfi');
    expect(sentenceCase('İLK ADIM')).toBe('İlk adım');
    expect(sentenceCase('ZİKZAK')).toBe('Zikzak');
  });
});
