import { describe, expect, it } from 'vitest';
import { MY_HEALTH_PATH } from '@constants/areas';
import { screenOf, screenUrl } from './assistant-screens';

describe('assistant screens', () => {
  it('opens the health page of the patient', () => {
    expect(screenUrl('patient.health')).toBe(MY_HEALTH_PATH);
    expect(screenUrl('patient.health')).toBe('/paciente/saude');
  });

  it('names the health page as the current screen', () => {
    expect(screenOf('/paciente/saude')).toBe('patient.health');
  });
});
