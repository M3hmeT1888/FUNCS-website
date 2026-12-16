import { describe, it, expect } from 'vitest';
import { insertSnippet, backspace } from './equationKeys';

describe('denklem tuşları', () => {
  it('imleç konumuna ekler', () => {
    expect(insertSnippet('2+1', 1, 1, 'x')).toEqual({ value: '2x+1', cursor: 2 });
  });

  it('fonksiyonlarda imleci parantezin içine koyar', () => {
    expect(insertSnippet('', 0, 0, 'sin()')).toEqual({ value: 'sin()', cursor: 4 });
  });

  it('seçili metni parantez içine alır', () => {
    expect(insertSnippet('2x+1', 0, 2, 'abs()')).toEqual({ value: 'abs(2x)+1', cursor: 7 });
  });

  it('seçili metni düz ekleme ile değiştirir', () => {
    expect(insertSnippet('abc', 0, 3, 'x')).toEqual({ value: 'x', cursor: 1 });
  });

  it('geri silme', () => {
    expect(backspace('2x+1', 4, 4)).toEqual({ value: '2x+', cursor: 3 });
    expect(backspace('2x+1', 0, 0)).toEqual({ value: '2x+1', cursor: 0 });
    expect(backspace('2x+1', 1, 3)).toEqual({ value: '21', cursor: 1 });
  });
});
