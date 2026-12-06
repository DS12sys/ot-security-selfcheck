// Builds one HTML element. Every piece of text goes into the page through
// textContent or a fixed attribute, never innerHTML, so typed notes can't run.

export type Attrs = Record<string, string | number | boolean | undefined>;

/**
 * Creates `<tag>` with the given attributes and children.
 * The special attribute `text` sets the element's text.
 * `true` adds an empty attribute; `false` or `undefined` leaves it out.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  attrs: Attrs = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k === 'text') node.textContent = String(v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) node.append(typeof c === 'string' ? doc.createTextNode(c) : c);
  return node;
}
