import React, { useState } from 'react';
import { GroupBox } from '../GroupBox';
import { Checkbox } from './Checkbox';

// The old decorator's wrapper and its `#cutout` rule, kept as inline style props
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

const cutoutStyle: React.CSSProperties = {
  padding: '1rem',
  width: 250,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-around',
  background: 'var(--t-canvas)'
};

export default {
  title: 'Controls/Checkbox',
  component: Checkbox,
  decorators: [(story: () => React.ReactNode) => <Wrapper>{story()}</Wrapper>]
};

export function Default() {
  const [state, setState] = useState({
    cheese: true,
    bacon: false,
    broccoli: false
  });

  const { cheese, bacon, broccoli } = state;
  const ingredientsArr = Object.values(state).map(val => (val ? 1 : 0));
  const possibleIngredients = Object.keys(state).length;
  const chosenIngredients = ingredientsArr.reduce<number>((a, b) => a + b, 0);

  const isIndeterminate = ![0, possibleIngredients].includes(chosenIngredients);

  const toggleAll = () => {
    console.log(ingredientsArr);
    if (isIndeterminate) {
      setState({
        cheese: true,
        bacon: true,
        broccoli: true
      });
    } else if (ingredientsArr[0] === 1) {
      setState({
        cheese: false,
        bacon: false,
        broccoli: false
      });
    } else {
      setState({
        cheese: true,
        bacon: true,
        broccoli: true
      });
    }
  };

  const toggleIngredient = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value as 'cheese' | 'bacon' | 'broccoli';
    setState({
      ...state,
      [value]: !state[value]
    });
  };

  return (
    <div style={{ maxWidth: '250px' }}>
      <GroupBox label='Pizza toppings'>
        <Checkbox
          name='allToppings'
          label='All'
          value='allToppings'
          indeterminate={isIndeterminate}
          checked={
            !isIndeterminate && chosenIngredients === possibleIngredients
          }
          onChange={toggleAll}
        />
        <div style={{ paddingLeft: '1.5rem' }}>
          <Checkbox
            checked={!!cheese}
            onChange={toggleIngredient}
            value='cheese'
            label='🧀 Extra cheese'
            name='ingredients'
          />
          <br />
          <Checkbox
            checked={!!bacon}
            onChange={toggleIngredient}
            value='bacon'
            label='🥓 Bacon'
            name='ingredients'
          />
          <br />
          <Checkbox
            checked={!!broccoli}
            onChange={toggleIngredient}
            value='broccoli'
            label='🥦 Broccoli'
            name='ingredients'
          />
        </div>
      </GroupBox>
      <Checkbox
        name='shipping'
        value='shipping'
        label='Free shipping'
        defaultChecked
        disabled
        style={{ marginTop: '1rem' }}
      />
    </div>
  );
}

Default.story = {
  name: 'default'
};

export function Flat() {
  const [state, setState] = useState({
    cheese: true,
    bacon: false,
    broccoli: false
  });

  const { cheese, bacon, broccoli } = state;
  const ingredientsArr = Object.values(state).map(val => (val ? 1 : 0));
  const possibleIngredients = Object.keys(state).length;
  const chosenIngredients = ingredientsArr.reduce<number>((a, b) => a + b, 0);

  const isIndeterminate = ![0, possibleIngredients].includes(chosenIngredients);

  const toggleAll = () => {
    console.log(ingredientsArr);
    if (isIndeterminate) {
      setState({
        cheese: true,
        bacon: true,
        broccoli: true
      });
    } else if (ingredientsArr[0] === 1) {
      setState({
        cheese: false,
        bacon: false,
        broccoli: false
      });
    } else {
      setState({
        cheese: true,
        bacon: true,
        broccoli: true
      });
    }
  };

  const toggleIngredient = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value as 'cheese' | 'bacon' | 'broccoli';
    setState({
      ...state,
      [value]: !state[value]
    });
  };

  return (
    <div id='cutout' style={cutoutStyle}>
      <div style={{ maxWidth: '250px' }}>
        <GroupBox variant='flat' label='Pizza toppings'>
          <Checkbox
            variant='flat'
            name='allToppings'
            label='All'
            value='allToppings'
            indeterminate={isIndeterminate}
            checked={
              !isIndeterminate && chosenIngredients === possibleIngredients
            }
            onChange={toggleAll}
          />
          <div style={{ paddingLeft: '1.5rem' }}>
            <Checkbox
              variant='flat'
              checked={!!cheese}
              onChange={toggleIngredient}
              value='cheese'
              label='🧀 Extra cheese'
              name='ingredients'
            />
            <br />
            <Checkbox
              variant='flat'
              checked={!!bacon}
              onChange={toggleIngredient}
              value='bacon'
              label='🥓 Bacon'
              name='ingredients'
            />
            <br />
            <Checkbox
              variant='flat'
              checked={!!broccoli}
              onChange={toggleIngredient}
              value='broccoli'
              label='🥦 Broccoli'
              name='ingredients'
            />
          </div>
        </GroupBox>
        <Checkbox
          variant='flat'
          name='shipping'
          value='shipping'
          label='Free shipping'
          defaultChecked
          disabled
          style={{ marginTop: '1rem' }}
        />
      </div>
    </div>
  );
}

Flat.story = {
  name: 'flat'
};
