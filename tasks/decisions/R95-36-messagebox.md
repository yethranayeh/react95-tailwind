# R95-36 MessageBox — decision record

Date 2026-12-24. Task R95-36. `MessageBox` is an additive component, not part of
`react95@4.0.0`: a message dialog built on the ported `Window`, `WindowHeader` and `Button`.
This record says why its focus and dismissal are hand-written, why it does not use the native
`<dialog>` element or R95-7's interaction layer, how both placements work, and what stays out of
scope.

## 1. A plain role='alertdialog' root, not `<dialog>`

The root is a plain element (`div` by default, `as`-changeable) with `role='alertdialog'`,
`tabIndex={-1}`, `aria-labelledby` on the title and `aria-describedby` on the body. Focus and
dismissal are hand-written around that root.

- **`<dialog>.showModal()` is rejected.** It promotes the dialog to the top layer and makes the
  whole document inert, so a dialog cannot be contained inside one `Window`: the rest of the page
  would be blocked even for the `'window'` placement that is meant to leave the page usable.
- **Non-modal `show()` is rejected.** It provides no focus trap and no Escape handling; the same
  behaviour would have to be hand-written anyway.
- **jsdom 31 has no `dialog` methods** (`show`, `showModal`, `close`), so the component's tests
  could not exercise the native path.

## 2. Why R95-7's interaction layer is not used

- R95-7 is a recommendation record only, not an adopted decision; no dependency was added for it.
- Its pinned choice, `@ui-sdk/core`, is for anchored popup positioning and edge collision, which a
  centred message box does not need: the box is centred by layout (`m-auto`), not tethered to a
  trigger or clamped at a viewport edge.
- Avoiding a portal or focus-scope dependency keeps the overlay in place in the DOM, so
  `'window'` placement can render inside the consumer's positioned `Window` without reparenting.

## 3. How the two placements work

| | `'page'` (default) | `'window'` |
| --- | --- | --- |
| Overlay | `fixed inset-0` | `absolute inset-0` within the nearest positioned ancestor |
| Modal ARIA | `aria-modal` set | no `aria-modal` |
| Outside focus | `focusin` guard on `document` brings focus back to the root | no `focusin` guard |
| Rest of window | covered and inert by the overlay | consumer makes the rest of that window inert; the rest of the page stays usable |
| Overlay mousedown | `preventDefault` on the overlay itself keeps focus inside | same mousedown handling |
| Tab / Shift+Tab | trapped among the focusable elements | trapped among the focusable elements |
| Escape | calls `onCancel` | calls `onCancel` |
| Unmount | restores the previously focused element | restores the previously focused element |

Both placements share the same root keyboard handler: Escape calls `onCancel` and stops
propagation; Tab and Shift+Tab cycle within the box (and focus the root when nothing inside is
focusable). A layout effect focuses the default button on mount — the `default: true` button, or
the first non-disabled button, falling back to the root — and on unmount returns focus to the
element that was focused before.

## 4. Public API

```ts
type MessageBoxButton = {
  label: string;
  onClick?: () => void;
  default?: boolean;
  disabled?: boolean;
};

type MessageBoxProps = {
  title: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  buttons: MessageBoxButton[];
  onCancel?: () => void;
  placement?: 'page' | 'window';
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;
```

- The default button receives focus and the library's primary dark frame; without an explicit
  `default`, the first button is the default.
- `icon` is supplied by the application; the library ships no Windows icons.
- `className`, `style`, div attributes and `as` follow the fork's conventions.

## 5. Deliberately out of scope

- Dragging or resizing the box.
- An imperative `alert()`/`confirm()` function; the component is declarative and consumer-owned.
- Sounds.
- Shipped icons.
