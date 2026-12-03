import { describe, expect, it } from 'vitest';

import { descriptionParts } from '@/lib/analysis/description-parts';

describe('descriptionParts', () => {
  it('sets the interpretation apart from the description, labelled', () => {
    expect(
      descriptionParts(
        'Producción media de soja por hectárea. Interpretación: Valores altos indican una parcela productiva.',
      ),
    ).toEqual([
      { text: 'Producción media de soja por hectárea.' },
      { label: 'Interpretación', text: 'Valores altos indican una parcela productiva.' },
    ]);
  });

  it('keeps a text without an interpretation whole', () => {
    expect(descriptionParts('Qué años de zafra de soja ha habido.')).toEqual([
      { text: 'Qué años de zafra de soja ha habido.' },
    ]);
  });

  it('reads the label without a space after its colon, or without its accent', () => {
    expect(descriptionParts('Riesgo agregado. Interpretación:Bajo es mejor.')).toEqual([
      { text: 'Riesgo agregado.' },
      { label: 'Interpretación', text: 'Bajo es mejor.' },
    ]);
    expect(descriptionParts('Riesgo agregado. Interpretacion: Bajo es mejor.')).toEqual([
      { text: 'Riesgo agregado.' },
      { label: 'Interpretación', text: 'Bajo es mejor.' },
    ]);
  });

  it('reads the label at the start of the text, or of a sentence ending in ? or !', () => {
    expect(descriptionParts('Interpretación: Bajo es mejor.')).toEqual([
      { label: 'Interpretación', text: 'Bajo es mejor.' },
    ]);
    expect(descriptionParts('¿Llovió? Interpretación: Sí.')).toEqual([
      { text: '¿Llovió?' },
      { label: 'Interpretación', text: 'Sí.' },
    ]);
  });

  it('leaves the word alone inside a sentence or without a colon', () => {
    const texts = [
      'Debe interpretarse junto al rendimiento.',
      'Su Interpretación: depende del año.',
      'Riesgo agregado. Interpretación del valor en la ficha.',
    ];

    for (const text of texts) expect(descriptionParts(text)).toEqual([{ text }]);
  });

  it('labels each interpretation of a text that has several', () => {
    expect(descriptionParts('A. Interpretación: B. C. Interpretación: D.')).toEqual([
      { text: 'A.' },
      { label: 'Interpretación', text: 'B. C.' },
      { label: 'Interpretación', text: 'D.' },
    ]);
  });

  it('drops a label with nothing after it', () => {
    expect(descriptionParts('Riesgo agregado. Interpretación: ')).toEqual([
      { text: 'Riesgo agregado.' },
    ]);
  });
});
