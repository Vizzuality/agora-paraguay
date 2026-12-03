import { describe, expect, it } from 'vitest';

import { showsDisease } from '@/lib/analysis/risk-interpretation';
import type { Indicator } from '@/lib/api/metadata/schemas';
import { RISK_INTERPRETATION } from '@/lib/platform-metadata';

const rust: Indicator = {
  id: 'roya_asiatica',
  name: 'Roya asiática',
  indicator_type: { type: 'range', min: 0, max: 3, step: 1 },
};

const quality: Indicator = {
  id: 'data_quality',
  name: 'Calidad de los datos',
  indicator_type: { type: 'range', min: 0, max: 100, step: 1 },
};

const temperature: Indicator = {
  id: 'temperature_avg',
  name: 'Temperatura promedio (72 h)',
  indicator_type: { type: 'numeric' },
};

const widget = (id: string) => ({ id });

describe('showsDisease', () => {
  it('is true when a widget reads a disease: an index on a short scale', () => {
    expect(showsDisease([widget('data_quality'), widget('roya_asiatica')], [quality, rust])).toBe(
      true,
    );
  });

  it('is false when the widgets read no disease', () => {
    expect(showsDisease([widget('data_quality')], [quality, rust, temperature])).toBe(false);
    expect(showsDisease([], [rust])).toBe(false);
    expect(showsDisease([widget('roya_asiatica')], undefined)).toBe(false);
  });
});

describe('RISK_INTERPRETATION', () => {
  it('explains each class once, in the order the copy gives them', () => {
    expect(RISK_INTERPRETATION.title).toBe('Interpretación de los niveles de riesgo');
    expect(RISK_INTERPRETATION.paragraphs.map(({ lead }) => lead)).toEqual([
      'Un valor Moderado',
      'Un valor Severo',
      'Sin riesgo',
    ]);
    expect(RISK_INTERPRETATION.paragraphs[2].text).toBe(
      'indica que no se alcanzaron los umbrales meteorológicos definidos, pero no descarta la presencia de inóculo o síntomas.',
    );
  });
});
