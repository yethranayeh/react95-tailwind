import { createContext } from 'react';

/**
 * The reference has no keyboard model of its own (`// TODO keyboard controls`),
 * so this is the port's: a roving tabindex over the menu's enabled items. The
 * list owns which item is active; an item renders `tabIndex` 0 when it is that
 * item and -1 otherwise, and reads nothing else from here.
 */
export type MenuListContextValue = {
  /** The item that carries `tabIndex` 0, or null while the list has no items. */
  activeItem: HTMLElement | null;
  setActiveItem: (item: HTMLElement | null) => void;
};

/** Null outside a MenuList, which is how an item knows it has no list. */
const MenuListContext = createContext<MenuListContextValue | null>(null);

export default MenuListContext;
