// `path` with a query string made from an object: withQuery('/words', { after: 'x' }) → '/words?after=x'.
// Empty values (undefined, null, '', 0, false) are left out, and with nothing left there is no `?` at all.
// An array repeats the key: { ids: ['x', 'y'] } → `ids=x&ids=y`. Values are encoded.

export function withQuery(path, params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const item of [].concat(value ?? [])) {
      if (item) search.append(key, item);
    }
  }
  const text = search.toString();
  return text ? `${path}?${text}` : path;
}
