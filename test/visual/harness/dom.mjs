// The DOM surface: a normalised semantic tree per case, rooted at the subject
// element, plus a path-level diff between the reference and the fork tree.
//
// Class, style, id and data-* attributes are dropped on purpose: they are how the two
// implementations differ by construction (Tailwind classes vs styled-components), and
// comparing them would report every node as different. What survives is the structure
// and the semantics a consumer can depend on.

// The attributes kept. `aria-*` is kept wholesale.
const KEPT_ATTRIBUTES = ['type', 'disabled', 'role', 'tabindex', 'title', 'href', 'alt', 'for'];
const ARIA_PREFIX = 'aria-';

// One round trip per frame per stage. The tree is built in the page from the live
// DOM: tag names, kept attributes, direct text, children in document order.
export async function readDom(frame, caseIds) {
  return frame.evaluate(
    ({ ids, attributes, ariaPrefix }) => {
      const build = (element) => {
        const attrs = {};
        for (const attribute of element.attributes) {
          if (attributes.includes(attribute.name) || attribute.name.startsWith(ariaPrefix)) {
            attrs[attribute.name] = attribute.value;
          }
        }
        // Sorted keys make the JSON (and therefore the diff paths) stable across runs.
        const sorted = {};
        for (const name of Object.keys(attrs).sort()) {
          sorted[name] = attrs[name];
        }

        let direct = '';
        for (const child of element.childNodes) {
          if (child.nodeType === 3) direct += child.textContent ?? '';
        }
        const text = direct.replaceAll(/\s+/g, ' ').trim();

        const node = { tag: element.tagName.toLowerCase(), attrs: sorted };
        // `text` is omitted when empty: an empty string and an absent key mean the same
        // thing here, and omitting it keeps the tree small.
        if (text) node.text = text;
        node.children = [...element.children].map(build);
        return node;
      };

      const trees = {};
      for (const id of ids) {
        const cell = document.querySelector(`[data-case="${id}"]`);
        if (!cell) throw new Error(`no case cell for ${id}`);
        const root = cell.querySelector('[data-subject]');
        if (!root) throw new Error(`no subject element in ${id}`);
        // The root keeps its own tag and attributes: a reference `div` vs a fork `div`
        // is visible, a class difference is not.
        trees[id] = build(root);
      }
      return trees;
    },
    { ids: caseIds, attributes: KEPT_ATTRIBUTES, ariaPrefix: ARIA_PREFIX }
  );
}

// `missing` marks a node that exists on one side only, so the report can say which
// side has it.
const render = (node) => (node === undefined ? null : JSON.stringify(node));

function walk(referenceNode, forkNode, path, entries) {
  if (referenceNode === undefined || forkNode === undefined) {
    entries.push({
      path,
      reference: render(referenceNode),
      fork: render(forkNode),
    });
    return;
  }

  if (referenceNode.tag !== forkNode.tag) {
    entries.push({ path: `${path}.tag`, reference: referenceNode.tag, fork: forkNode.tag });
  }

  const attributeNames = [...new Set([...Object.keys(referenceNode.attrs), ...Object.keys(forkNode.attrs)])].sort();
  for (const name of attributeNames) {
    const reference = referenceNode.attrs[name] ?? null;
    const fork = forkNode.attrs[name] ?? null;
    if (reference !== fork) {
      entries.push({ path: `${path}.attrs.${name}`, reference, fork });
    }
  }

  const referenceText = referenceNode.text ?? '';
  const forkText = forkNode.text ?? '';
  if (referenceText !== forkText) {
    entries.push({ path: `${path}.text`, reference: referenceText, fork: forkText });
  }

  const referenceChildren = referenceNode.children;
  const forkChildren = forkNode.children;
  if (referenceChildren.length !== forkChildren.length) {
    entries.push({
      path: `${path}.children.length`,
      reference: String(referenceChildren.length),
      fork: String(forkChildren.length),
    });
  }
  const shared = Math.min(referenceChildren.length, forkChildren.length);
  for (let index = 0; index < shared; index += 1) {
    walk(referenceChildren[index], forkChildren[index], `${path}.children[${index}]`, entries);
  }
  // A child that exists on one side only is a difference at `<path>.children[<index>]`.
  for (let index = shared; index < referenceChildren.length; index += 1) {
    walk(referenceChildren[index], undefined, `${path}.children[${index}]`, entries);
  }
  for (let index = shared; index < forkChildren.length; index += 1) {
    walk(undefined, forkChildren[index], `${path}.children[${index}]`, entries);
  }
}

// The differing leaf paths, with both values, for the report.
export function diffDomEntries(referenceTree, forkTree) {
  const entries = [];
  walk(referenceTree, forkTree, 'root', entries);
  return entries;
}

// The differing leaf paths, sorted and stable across runs. That is the list an
// exception records (`root.attrs.type`, `root.children[0].tag`, `root.text`,
// `root.children.length`, ...).
export function diffDom(referenceTree, forkTree) {
  return diffDomEntries(referenceTree, forkTree)
    .map((entry) => entry.path)
    .sort();
}
