import React, {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import useForkRef from '../common/hooks/useForkRef';
import {
  LabelText,
  StyledLabel,
  switchLabelClasses
} from '../common/SwitchBase';
import { cn, KEYBOARD_KEY_CODES } from '../common/utils';
import { CommonStyledProps } from '../types';

type TreeLeaf<T> = {
  disabled?: boolean;
  icon?: React.ReactNode;
  id: T;
  items?: TreeLeaf<T>[];
  label?: string;
};

type TreeViewProps<T> = {
  className?: string;
  defaultExpanded?: T[];
  defaultSelected?: T;
  disabled?: boolean;
  expanded?: T[];
  onNodeSelect?: (event: React.MouseEvent<HTMLElement>, id: T) => void;
  /**
   * ArrowRight/ArrowLeft expand and collapse without a click and pass a
   * keyboard event; Enter/Space activate through the item's own click and pass
   * a mouse event, which is why `onNodeSelect` stays a mouse event.
   */
  onNodeToggle?: (
    event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>,
    expandedIds: T[]
  ) => void;
  selected?: T;
  style?: React.CSSProperties;
  tree: TreeLeaf<T>[];
} & CommonStyledProps;

type TreeBranchProps<T> = {
  activePath: number[] | null;
  basePath: number[];
  className?: string;
  disabled: boolean;
  expanded: T[];
  innerRef?: React.Ref<HTMLUListElement>;
  level: number;
  onBlur?: React.FocusEventHandler<HTMLUListElement>;
  onFocus?: React.FocusEventHandler<HTMLUListElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLUListElement>;
  select: (event: React.MouseEvent<HTMLElement>, item: TreeLeaf<T>) => void;
  selected: T | undefined;
  style?: React.CSSProperties;
  tree: TreeLeaf<T>[];
};

type ActiveNode = {
  control: HTMLElement;
  path: number[];
};

/** How long the typeahead buffer survives after the last keystroke. */
const TYPEAHEAD_TIMEOUT = 500;

const pathsEqual = (left: number[], right: number[]) =>
  left.length === right.length &&
  left.every((value, index) => value === right[index]);

const getItems = (root: HTMLElement | null): HTMLElement[] =>
  root === null
    ? []
    : Array.from(root.querySelectorAll<HTMLElement>('[role="treeitem"]')).filter(
        item => item.closest('[role="tree"]') === root
      );

const getControl = (item: HTMLElement): HTMLElement | null => {
  for (const child of Array.from(item.children)) {
    if (child.tagName === 'BUTTON') return child as HTMLElement;
    if (child.tagName === 'DETAILS') {
      for (const detailChild of Array.from(child.children)) {
        if (detailChild.tagName === 'SUMMARY') return detailChild as HTMLElement;
      }
    }
  }
  return null;
};

const getGroupList = (item: HTMLElement): HTMLElement | null => {
  for (const child of Array.from(item.children)) {
    if (child.tagName === 'DETAILS') {
      for (const detailChild of Array.from(child.children)) {
        if (
          detailChild.tagName === 'UL' &&
          detailChild.getAttribute('role') === 'group'
        ) {
          return detailChild as HTMLElement;
        }
      }
    }
  }
  return null;
};

const getParentItem = (item: HTMLElement): HTMLElement | null => {
  const list = item.parentElement;
  if (list === null || list.getAttribute('role') === 'tree') return null;
  const details = list.parentElement;
  const parent = details?.parentElement ?? null;
  return parent !== null && parent.getAttribute('role') === 'treeitem'
    ? parent
    : null;
};

const getControls = (root: HTMLElement | null): HTMLElement[] =>
  getItems(root)
    .map(getControl)
    .filter((control): control is HTMLElement => control !== null);

const getEnabledControls = (root: HTMLElement | null): HTMLElement[] =>
  getItems(root)
    .filter(item => item.getAttribute('aria-disabled') !== 'true')
    .map(getControl)
    .filter((control): control is HTMLElement => control !== null);

const getPath = (root: HTMLElement, node: HTMLElement): number[] => {
  const path: number[] = [];
  let item: HTMLElement | null =
    node.getAttribute('role') === 'treeitem'
      ? node
      : node.closest<HTMLElement>('[role="treeitem"]');

  while (item !== null) {
    const list = item.parentElement;
    if (list === null) break;
    const siblings = Array.from(list.children).filter(
      child => child.getAttribute('role') === 'treeitem'
    );
    const index = siblings.indexOf(item);
    if (index < 0) break;
    path.push(index);
    if (list === root) break;
    item = getParentItem(item);
  }

  return path.reverse();
};

const controlAtPath = (
  root: HTMLElement,
  path: number[]
): HTMLElement | null => {
  if (path.length === 0) return null;
  let list: HTMLElement | null = root;
  let item: HTMLElement | null = null;

  for (let index = 0; index < path.length; index += 1) {
    if (list === null) return null;
    const items = Array.from(list.children).filter(
      child => child.getAttribute('role') === 'treeitem'
    ) as HTMLElement[];
    item = items[path[index]] ?? null;
    if (item === null) return null;
    if (index < path.length - 1) {
      list = getGroupList(item);
    }
  }

  return item === null ? null : getControl(item);
};

const getNodeAtPath = <T,>(
  tree: TreeLeaf<T>[],
  path: number[]
): TreeLeaf<T> | null => {
  let list = tree;
  let node: TreeLeaf<T> | null = null;

  for (let index = 0; index < path.length; index += 1) {
    node = list[path[index]] ?? null;
    if (node === null) return null;
    if (index < path.length - 1) {
      list = node.items ?? [];
    }
  }

  return node;
};

const isSameActive = (left: ActiveNode | null, right: ActiveNode | null) => {
  if (left === right) return true;
  if (left === null || right === null) return false;
  return left.control === right.control && pathsEqual(left.path, right.path);
};

const findControlByLabel = <T,>(
  root: HTMLElement,
  controls: HTMLElement[],
  tree: TreeLeaf<T>[],
  needle: string,
  from: number
): HTMLElement | null => {
  for (let step = 0; step < controls.length; step += 1) {
    const control = controls[(from + step) % controls.length];
    const node = getNodeAtPath(tree, getPath(root, control));
    const label = (node?.label ?? '').trim().toLowerCase();
    if (label.startsWith(needle)) return control;
  }
  return null;
};

function toggleItem<T>(state: T[], id: T) {
  return state.includes(id)
    ? state.filter(item => item !== id)
    : [...state, id];
}

function preventDefault(event: React.SyntheticEvent) {
  event.preventDefault();
}

const iconClasses =
  'flex items-center justify-center w-[16px] h-[16px] mr-[6px]';

const titleClasses = cn(
  'relative z-[1] bg-none border-0 font-[inherit]',
  'pt-[8px] pb-[8px] m-0'
);

/*
 * The reference renders a leaf as a `button`, so its box keeps the UA declaration the
 * reference never overrides (`padding: 1px 6px`, `line-height: normal`); the port's
 * preflight zeroes a button's padding and inherits the cell's line-height. Both are
 * restored here: the top and bottom padding come from the shared `titleClasses`, and
 * the branch label, which the reference renders as a `label`, keeps neither.
 */
const leafTitleClasses = cn(titleClasses, 'px-[6px] [line-height:normal]');

function TreeBranch<T>({
  activePath,
  basePath,
  className,
  disabled,
  expanded,
  innerRef,
  level,
  onBlur,
  onFocus,
  onKeyDown,
  select,
  selected,
  style,
  tree = []
}: TreeBranchProps<T>) {
  const isRootLevel = level === 0;

  return (
    <ul
      ref={isRootLevel ? innerRef : undefined}
      role={isRootLevel ? 'tree' : 'group'}
      style={isRootLevel ? style : undefined}
      className={
        isRootLevel
          ? cn('box-content relative isolate tree-view', className)
          : 'box-content relative isolate pl-[19.5px]'
      }
      onBlur={isRootLevel ? onBlur : undefined}
      onFocus={isRootLevel ? onFocus : undefined}
      onKeyDown={isRootLevel ? onKeyDown : undefined}
    >
      {tree.map((item, index) => {
        const hasItems = Boolean(item.items && item.items.length > 0);
        const isMenuShown = expanded.includes(item.id);
        const isNodeDisabled = (disabled || item.disabled) ?? false;
        const isSelected = selected === item.id;
        const path = [...basePath, index];
        const isActive =
          activePath !== null && pathsEqual(activePath, path);
        const tabIndex = isNodeDisabled ? -1 : isActive ? 0 : -1;
        const onClickSummary = !isNodeDisabled
          ? (event: React.MouseEvent<HTMLLabelElement>) => select(event, item)
          : preventDefault;
        const onClickLeaf = !isNodeDisabled
          ? (event: React.MouseEvent<HTMLElement>) => select(event, item)
          : preventDefault;
        const icon = (
          <span aria-hidden className={iconClasses}>
            {item.icon}
          </span>
        );
        const text = (
          <LabelText className='whitespace-nowrap tree-text'>
            {item.label}
          </LabelText>
        );

        return (
          <li
            key={item.label}
            role='treeitem'
            aria-level={level + 1}
            aria-posinset={index + 1}
            aria-setsize={tree.length}
            aria-selected={isSelected}
            aria-expanded={hasItems ? isMenuShown : undefined}
            aria-disabled={isNodeDisabled ? true : undefined}
            className={cn('relative', hasItems ? 'pl-0' : 'pl-[13px]')}
          >
            {!hasItems ? (
              <button
                tabIndex={tabIndex}
                onClick={onClickLeaf}
                className={cn(
                  switchLabelClasses(isNodeDisabled),
                  isNodeDisabled ? 'cursor-default' : 'cursor-pointer',
                  leafTitleClasses,
                  'focus:outline-none tree-label',
                  !isNodeDisabled && 'tree-focusable'
                )}
              >
                {icon}
                {text}
              </button>
            ) : (
              <details open={isMenuShown} className='relative z-[2]'>
                {/*
                 * `box-content`: the reference's reset never sets
                 * `box-sizing: border-box` on a `summary`, so its declared
                 * `padding-left: 18px` adds to the computed width instead of
                 * being taken out of it. Preflight makes every element
                 * border-box, which would shrink the measured width.
                 */}
                <summary
                  tabIndex={tabIndex}
                  onClick={onClickSummary}
                  className={cn(
                    'relative z-[1] inline-flex items-center box-content',
                    'text-material-text select-none pl-[18px] focus:outline-none',
                    isNodeDisabled ? 'cursor-default' : 'cursor-pointer',
                    !isNodeDisabled && 'tree-focusable'
                  )}
                >
                  <StyledLabel
                    $disabled={isNodeDisabled}
                    className={cn(
                      titleClasses,
                      'tree-label',
                      isNodeDisabled ? 'cursor-default' : 'cursor-pointer'
                    )}
                  >
                    {icon}
                    {text}
                  </StyledLabel>
                </summary>

                {isMenuShown && (
                  <TreeBranch
                    activePath={activePath}
                    basePath={path}
                    disabled={isNodeDisabled}
                    expanded={expanded}
                    level={level + 1}
                    select={select}
                    selected={selected}
                    tree={item.items ?? []}
                  />
                )}
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function TreeInner<T>(
  {
    className,
    defaultExpanded = [],
    defaultSelected,
    disabled = false,
    expanded,
    onNodeSelect,
    onNodeToggle,
    selected,
    style,
    tree = []
  }: TreeViewProps<T>,
  ref: React.ForwardedRef<HTMLUListElement>
) {
  const [expandedInternal, setExpandedInternal] = useControlledOrUncontrolled({
    defaultValue: defaultExpanded,
    onChange: onNodeToggle,
    onChangePropName: 'onNodeToggle',
    value: expanded,
    valuePropName: 'expanded'
  });

  const [selectedInternal, setSelectedInternal] = useControlledOrUncontrolled({
    defaultValue: defaultSelected,
    onChange: onNodeSelect,
    onChangePropName: 'onNodeSelect',
    value: selected,
    valuePropName: 'selected'
  });

  const listRef = useRef<HTMLUListElement>(null);
  const handleRef = useForkRef(ref, listRef);
  const [active, setActive] = useState<ActiveNode | null>(null);
  const focusedRef = useRef<HTMLElement | null>(null);
  const typeaheadRef = useRef<{
    buffer: string;
    cycling: boolean;
    timeout?: number;
  }>({ buffer: '', cycling: false });

  const toggleMenu = useCallback(
    (
      event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>,
      id: T
    ) => {
      if (onNodeToggle) {
        const newState = toggleItem(expandedInternal, id);
        onNodeToggle(event, newState);
      }

      setExpandedInternal(previouslyExpandedIds =>
        toggleItem(previouslyExpandedIds, id)
      );
    },
    [expandedInternal, onNodeToggle, setExpandedInternal]
  );

  const select = useCallback(
    (event: React.MouseEvent<HTMLElement>, id: T) => {
      setSelectedInternal(id);

      if (onNodeSelect) {
        onNodeSelect(event, id);
      }
    },
    [onNodeSelect, setSelectedInternal]
  );

  const handleSelect = useCallback(
    (event: React.MouseEvent<HTMLElement>, item: TreeLeaf<T>) => {
      event.preventDefault();
      select(event, item.id);
      if (item.items && item.items.length) {
        toggleMenu(event, item.id);
      }
    },
    [select, toggleMenu]
  );

  /*
   * Roving tabindex: the tree has one active control. A layout effect keeps it
   * valid as nodes leave (e.g. an ancestor collapses), moving the stop to the
   * nearest visible enabled ancestor, else the first enabled visible node.
   */
  useLayoutEffect(() => {
    const root = listRef.current;
    if (root === null) return;

    const controls = getEnabledControls(root);
    let nextActive: ActiveNode | null = active;
    let nextControl: HTMLElement | null = active?.control ?? null;

    if (nextControl !== null && controls.includes(nextControl)) {
      const actualPath = getPath(root, nextControl);
      if (active === null || !pathsEqual(actualPath, active.path)) {
        nextActive = { control: nextControl, path: actualPath };
      }
    } else {
      let fallback: HTMLElement | null = null;
      if (active !== null) {
        for (
          let length = active.path.length - 1;
          length >= 1;
          length -= 1
        ) {
          const candidate = controlAtPath(root, active.path.slice(0, length));
          if (candidate !== null && controls.includes(candidate)) {
            fallback = candidate;
            break;
          }
        }
      }
      if (fallback === null) {
        fallback = controls[0] ?? null;
      }
      nextControl = fallback;
      nextActive =
        fallback === null
          ? null
          : { control: fallback, path: getPath(root, fallback) };
    }

    if (!isSameActive(nextActive, active)) {
      setActive(nextActive);
    }

    const focused = focusedRef.current;
    if (focused !== null && !root.contains(focused)) {
      if (nextControl !== null) {
        nextControl.focus();
      }
      focusedRef.current = nextControl;
    }
  });

  useEffect(
    () => () => {
      window.clearTimeout(typeaheadRef.current.timeout);
    },
    []
  );

  const moveTo = (control: HTMLElement) => {
    const root = listRef.current;
    if (root === null) return;
    setActive({ control, path: getPath(root, control) });
    focusedRef.current = control;
    control.focus();
  };

  const handleFocus = (event: React.FocusEvent<HTMLUListElement>) => {
    const root = listRef.current;
    if (root === null) return;
    const target = event.target as HTMLElement;
    if (!getControls(root).includes(target)) return;
    focusedRef.current = target;
    if (!getEnabledControls(root).includes(target)) return;
    setActive({ control: target, path: getPath(root, target) });
  };

  const handleBlur = (event: React.FocusEvent<HTMLUListElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next !== null && event.currentTarget.contains(next)) return;
    if (next === null && !(event.target as Node).isConnected) return;
    focusedRef.current = null;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const root = listRef.current;
    if (root === null) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    const target = event.target as HTMLElement;
    const targetItem = target.closest<HTMLElement>('[role="treeitem"]');
    const controls = getEnabledControls(root);
    const currentItem =
      targetItem ??
      (active === null
        ? null
        : active.control.closest<HTMLElement>('[role="treeitem"]'));
    const currentControl =
      targetItem !== null
        ? getControl(targetItem)
        : active?.control ?? null;

    if (currentControl !== null && !controls.includes(currentControl)) {
      return;
    }

    const current =
      currentControl !== null && controls.includes(currentControl)
        ? currentControl
        : active !== null && controls.includes(active.control)
        ? active.control
        : null;
    const index = current === null ? -1 : controls.indexOf(current);
    const { key } = event;

    if (key === KEYBOARD_KEY_CODES.ARROW_DOWN) {
      if (controls.length === 0) return;
      event.preventDefault();
      if (index >= 0 && index + 1 < controls.length) {
        moveTo(controls[index + 1]);
      }
      return;
    }

    if (key === KEYBOARD_KEY_CODES.ARROW_UP) {
      if (controls.length === 0) return;
      event.preventDefault();
      if (index > 0) {
        moveTo(controls[index - 1]);
      }
      return;
    }

    if (key === KEYBOARD_KEY_CODES.HOME) {
      if (controls.length === 0) return;
      event.preventDefault();
      moveTo(controls[0]);
      return;
    }

    if (key === KEYBOARD_KEY_CODES.END) {
      if (controls.length === 0) return;
      event.preventDefault();
      moveTo(controls[controls.length - 1]);
      return;
    }

    if (key === KEYBOARD_KEY_CODES.ENTER || key === ' ') {
      if (current === null || index < 0) return;
      event.preventDefault();
      current.click();
      return;
    }

    if (key === KEYBOARD_KEY_CODES.ARROW_RIGHT) {
      if (currentItem === null || current === null) return;
      const expandedAttribute = currentItem.getAttribute('aria-expanded');
      if (expandedAttribute === null) return;
      if (expandedAttribute === 'false') {
        const node = getNodeAtPath(tree, getPath(root, currentItem));
        if (node !== null) {
          event.preventDefault();
          toggleMenu(event, node.id);
        }
        return;
      }
      const group = getGroupList(currentItem);
      if (group === null) return;
      const childItems = Array.from(group.children).filter(
        child => child.getAttribute('role') === 'treeitem'
      );
      for (const childItem of childItems) {
        if (childItem.getAttribute('aria-disabled') === 'true') continue;
        const childControl = getControl(childItem as HTMLElement);
        if (childControl !== null) {
          event.preventDefault();
          moveTo(childControl);
          return;
        }
      }
      return;
    }

    if (key === KEYBOARD_KEY_CODES.ARROW_LEFT) {
      if (currentItem === null) return;
      const expandedAttribute = currentItem.getAttribute('aria-expanded');
      if (expandedAttribute === 'true') {
        const node = getNodeAtPath(tree, getPath(root, currentItem));
        if (node !== null) {
          event.preventDefault();
          toggleMenu(event, node.id);
        }
        return;
      }

      let parentItem = getParentItem(currentItem);
      while (parentItem !== null) {
        if (parentItem.getAttribute('aria-disabled') !== 'true') {
          const parentControl = getControl(parentItem);
          if (parentControl !== null) {
            event.preventDefault();
            moveTo(parentControl);
            return;
          }
        }
        parentItem = getParentItem(parentItem);
      }
      return;
    }

    /* Escape belongs to the consumer. */

    /*
     * Typeahead mirrors MenuList: one character searches after the current
     * node, repeating it cycles, a different character after cycling starts a
     * new one-character search, otherwise the buffer is a prefix from the
     * current node, matched against the node's label over enabled nodes.
     */
    if (key.length !== 1 || key === ' ') return;

    const typeahead = typeaheadRef.current;
    window.clearTimeout(typeahead.timeout);
    typeahead.timeout = window.setTimeout(() => {
      typeahead.buffer = '';
      typeahead.cycling = false;
    }, TYPEAHEAD_TIMEOUT);

    let needle: string;
    let from: number;

    if (typeahead.buffer.length === 0) {
      typeahead.buffer = key;
      needle = key;
      from = index + 1;
    } else if (typeahead.cycling) {
      typeahead.buffer = key;
      needle = key;
      from = index + 1;
    } else if (
      key === typeahead.buffer[typeahead.buffer.length - 1] &&
      typeahead.buffer
        .split('')
        .every(character => character === typeahead.buffer[0])
    ) {
      typeahead.cycling = true;
      typeahead.buffer += key;
      needle = key;
      from = index + 1;
    } else {
      typeahead.buffer += key;
      needle = typeahead.buffer;
      from = Math.max(index, 0);
    }

    const match = findControlByLabel(
      root,
      controls,
      tree,
      needle.toLowerCase(),
      from
    );
    if (match !== null) {
      moveTo(match);
    }
  };

  return (
    <TreeBranch
      activePath={active?.path ?? null}
      basePath={[]}
      className={className}
      disabled={disabled}
      expanded={expandedInternal}
      level={0}
      innerRef={handleRef}
      onBlur={handleBlur}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
      select={handleSelect}
      selected={selectedInternal}
      style={style}
      tree={tree}
    />
  );
}

/* eslint-disable no-use-before-define */
const TreeView = forwardRef(TreeInner) as <T>(
  // eslint-disable-next-line no-use-before-define
  props: TreeViewProps<T> & { ref?: React.ForwardedRef<HTMLUListElement> }
) => ReturnType<typeof TreeInner<T>>;
/* eslint-enable no-use-before-define */

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
TreeView.displayName = 'TreeView';

export { TreeView };
export type { TreeViewProps, TreeLeaf };
