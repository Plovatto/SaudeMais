import { useState } from 'react';

export function useIncreaseCount(value: number): number {
  const [state, setState] = useState({ value, increases: 0 });
  if (value !== state.value) {
    setState({ value, increases: value > state.value ? state.increases + 1 : state.increases });
  }
  return state.increases;
}
