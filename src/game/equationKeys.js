// Denklem kutusu için hızlı tuşlar (telefonda ^, ( ) gibi karakterleri yazmak zahmetli).

export const EQUATION_KEYS = [
  { label: 'x', snippet: 'x' },
  { label: 'x²', snippet: 'x^2' },
  { label: '^', snippet: '^' },
  { label: '( )', snippet: '()' },
  { label: 'sin', snippet: 'sin()' },
  { label: 'cos', snippet: 'cos()' },
  { label: 'abs', snippet: 'abs()' },
  { label: '√', snippet: 'sqrt()' },
  { label: 'π', snippet: 'pi' },
];

/** Metni imleç konumuna ekler. "()" ile biten parçalarda imleç parantezin içine gider; seçim varsa parantez içine alınır. */
export function insertSnippet(value, selStart, selEnd, snippet) {
  const before = value.slice(0, selStart);
  const selected = value.slice(selStart, selEnd);
  const after = value.slice(selEnd);
  if (snippet.endsWith('()')) {
    const open = snippet.slice(0, -1); // "sin("
    const inner = `${open}${selected}`;
    // Seçim sarıldıysa imleç kapanan parantezin arkasına geçer.
    return { value: `${before}${inner})${after}`, cursor: before.length + inner.length + (selected ? 1 : 0) };
  }
  return { value: `${before}${snippet}${after}`, cursor: before.length + snippet.length };
}

export function backspace(value, selStart, selEnd) {
  if (selStart !== selEnd) return { value: value.slice(0, selStart) + value.slice(selEnd), cursor: selStart };
  if (selStart === 0) return { value, cursor: 0 };
  return { value: value.slice(0, selStart - 1) + value.slice(selStart), cursor: selStart - 1 };
}
