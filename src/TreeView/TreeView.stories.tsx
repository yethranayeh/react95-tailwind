import React, { useCallback, useState } from 'react';
import { Button } from '../Button/Button';
import { GroupBox } from '../GroupBox';
import { TreeView } from './index';
import type { TreeLeaf } from './TreeView';

// The old decorator's wrapper, kept as inline style props instead of a styled
// wrapper
const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      padding: '5rem',
      background: 'var(--t-material)'
    }}
  >
    {children}
  </div>
);

// The old story panel, kept as inline style props instead of a styled wrapper
const Panel = ({ children }: { children: React.ReactNode }) => (
  <div style={{ padding: '2rem' }}>{children}</div>
);

export default {
  title: 'Controls/TreeView',
  component: TreeView,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

const categories = [
  {
    id: 'beverages',
    label: 'Beverages',
    icon: <>🥤</>,
    items: [
      {
        id: 'juices',
        label: 'Juices',
        icon: <>🧃</>,
        items: [
          { id: 'apple-juice', label: 'Apple juice', icon: <>🍎</> },
          { id: 'orange-juice', label: 'Orange juice', icon: <>🍊</> },
          { id: 'strawberry-juice', label: 'Strawberry juice', icon: <>🍓</> }
        ]
      },
      {
        id: 'coffee',
        label: 'Coffee',
        icon: <>☕</>,
        items: [
          { id: 'latte', label: 'Latte', icon: <>☕</> },
          { id: 'espresso', label: 'Espresso', icon: <>☕</> }
        ]
      }
    ]
  },
  {
    id: 'dairy',
    label: 'Dairy',
    icon: <>🧈</>,
    items: [
      {
        id: 'cheeses',
        label: 'Cheeses',
        icon: <>🧀</>,
        items: [
          { id: 'goat-cheese', label: 'Goat cheese', icon: <>🧀</> },
          { id: 'camembert-cheese', label: 'Camembert', icon: <>🧀</> },
          { id: 'cheddar-cheese', label: 'Cheddar', icon: <>🧀</> }
        ]
      },
      {
        id: 'milk',
        label: 'Milk',
        icon: <>🥛</>,
        items: [
          { id: 'cow-milk', label: 'Cow Milk', icon: <>🐄</> },
          { id: 'soya-milk', label: 'Soya milk', icon: <>🥛</> },
          { id: 'oat-milk', label: 'Oat milk', icon: <>🥛</> }
        ]
      }
    ]
  }
];

const allIds: string[] = [];

function getIds(item: TreeLeaf<string>) {
  allIds.push(item.id);
  // eslint-disable-next-line no-unused-expressions
  item.items?.forEach(getIds);
}

categories.forEach(getIds);

export function Basic() {
  return (
    <div style={{ maxWidth: '250px' }}>
      <GroupBox label='Catalog'>
        <TreeView tree={categories} />
      </GroupBox>
    </div>
  );
}

Basic.story = {
  name: 'basic'
};

export function Controlled() {
  const [selected, setSelected] = useState('oat-milk');
  const [expanded, setExpanded] = useState(['dairy', 'milk']);

  const handleExpandClick = useCallback(() => {
    setExpanded(oldExpanded => (oldExpanded.length === 0 ? allIds : []));
  }, []);

  return (
    <div style={{ maxWidth: '250px' }}>
      <Panel>
        <Button onClick={handleExpandClick}>
          {expanded.length === 0 ? 'Expand all' : 'Collapse all'}
        </Button>
      </Panel>

      <GroupBox label='Catalog'>
        <TreeView
          tree={categories}
          onNodeSelect={(_, id) => setSelected(id)}
          onNodeToggle={(_, ids) => setExpanded(ids)}
          expanded={expanded}
          selected={selected}
        />
      </GroupBox>
    </div>
  );
}

Controlled.story = {
  name: 'controlled'
};

export function Disabled() {
  return (
    <div style={{ maxWidth: '250px' }}>
      <GroupBox label='Catalog'>
        <TreeView tree={categories} disabled />
      </GroupBox>
    </div>
  );
}

Disabled.story = {
  name: 'disabled'
};

export function DisabledTreeItems() {
  function disableSecondItem<T>(items: TreeLeaf<T>[]): TreeLeaf<T>[] {
    return items.map((item, index) => ({
      ...item,
      items: item.items ? disableSecondItem(item.items) : undefined,
      disabled: index === 1
    }));
  }
  const modifiedTree = disableSecondItem(categories);

  return (
    <div style={{ maxWidth: '250px' }}>
      <GroupBox label='Catalog'>
        <TreeView tree={modifiedTree} />
      </GroupBox>
    </div>
  );
}

DisabledTreeItems.story = {
  name: 'disabled tree items'
};
