import { describe, expect, it } from 'vitest';
import { identityReturnState, returnPathOf } from './identity-return';

describe('identity return', () => {
  it('reads back the path it stored', () => {
    expect(returnPathOf(identityReturnState('/paciente/agendar'))).toBe('/paciente/agendar');
  });

  it.each([
    null,
    undefined,
    'texto',
    {},
    { completeIdentityFor: 3 },
    identityReturnState('https://x.test'),
    identityReturnState('//x.test'),
    identityReturnState('/\\x.test'),
  ])('ignores %o', (state) => {
    expect(returnPathOf(state)).toBeNull();
  });
});
