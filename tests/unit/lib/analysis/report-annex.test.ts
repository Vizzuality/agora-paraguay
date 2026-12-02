import { describe, expect, it } from 'vitest';

import { reportAnnex } from '@/lib/analysis/report-annex';
import type { Indicator, Indicators } from '@/lib/api/metadata/schemas';

const range = { type: 'range', min: 0, max: 3 } as const;
const numeric = { type: 'numeric' } as const;

function indicator(
  id: string,
  name: string,
  description: string | undefined,
  category?: Indicator['category'],
): Indicator {
  return {
    id,
    name,
    indicator_type: numeric,
    ...(description !== undefined && { description }),
    ...(category !== undefined && { category }),
  };
}

/** A crop's six projection scenarios, each described as its scenario and horizon. */
function scenarios(crop: string, text = (id: string) => `Texto ${id}.`): Indicators {
  return ['LOW', 'MID', 'HIGH'].flatMap((scenario) =>
    ['H5', 'H10'].map((horizon) => {
      const id = `${scenario}_${horizon}_${crop}`;

      return indicator(id, `Proyección ${id}`, text(id), 'future');
    }),
  );
}

describe('reportAnnex', () => {
  it('lists each indicator by name and description, in the order given', () => {
    const indicators: Indicators = [
      {
        id: 'roya',
        name: 'Roya asiática',
        description: 'Enfermedad fúngica.',
        indicator_type: range,
      },
      { id: 'mildiu', name: 'Mildiu', description: 'Otra enfermedad.', indicator_type: range },
    ];

    expect(reportAnnex(indicators)).toEqual([
      {
        key: 'none',
        title: null,
        entries: [
          { key: 'roya', names: ['Roya asiática'], paragraphs: [{ text: 'Enfermedad fúngica.' }] },
          { key: 'mildiu', names: ['Mildiu'], paragraphs: [{ text: 'Otra enfermedad.' }] },
        ],
      },
    ]);
  });

  it('prints the text the info button shows, through the same resolver', () => {
    const indicators = [indicator('a', 'A', 'Según disease_filters.')];

    const [section] = reportAnnex(indicators, (text) =>
      text?.replace('disease_filters', 'los filtros'),
    );

    expect(section.entries[0].paragraphs).toEqual([{ text: 'Según los filtros.' }]);
  });

  it('leaves out an indicator without a description, and blank ones', () => {
    const indicators = [
      indicator('a', 'A', 'Texto A.'),
      indicator('b', 'B', undefined),
      indicator('c', 'C', '   '),
    ];

    expect(reportAnnex(indicators)[0].entries.map((entry) => entry.key)).toEqual(['a']);
  });

  it('is empty when no indicator has a description, so no annex prints', () => {
    expect(reportAnnex([indicator('a', 'A', undefined)])).toEqual([]);
    expect(reportAnnex([])).toEqual([]);
  });

  it('prints a text shared by several indicators once, under every name', () => {
    const shared = 'Mide la consistencia de la producción.';
    const indicators = [
      indicator('IEP_H5_soja', 'IEP, horizonte 5 años', shared, 'future'),
      indicator('Conf_H5_soja', 'Confianza', 'Otra cosa.', 'future'),
      // The API pads some texts with a space: still the same text.
      indicator('IEP_H10_soja', 'IEP, horizonte 10 años', `${shared} `, 'future'),
    ];

    expect(reportAnnex(indicators)[0].entries).toEqual([
      {
        key: 'IEP_H5_soja',
        names: ['IEP, horizonte 5 años', 'IEP, horizonte 10 años'],
        paragraphs: [{ text: shared }],
      },
      { key: 'Conf_H5_soja', names: ['Confianza'], paragraphs: [{ text: 'Otra cosa.' }] },
    ]);
  });

  it('groups the entries as the checklist does: untitled first, then historic, then projected', () => {
    const indicators = [
      indicator('fut', 'Futuro', 'F.', 'future'),
      indicator('his', 'Histórico', 'H.', 'historic'),
      indicator('none', 'Sin categoría', 'N.'),
    ];

    expect(
      reportAnnex(indicators).map(({ key, title, entries }) => ({
        key,
        title,
        keys: entries.map((entry) => entry.key),
      })),
    ).toEqual([
      { key: 'none', title: null, keys: ['none'] },
      { key: 'historic', title: 'Análisis histórico de productividad', keys: ['his'] },
      { key: 'future', title: 'Análisis de productividad proyectada', keys: ['fut'] },
    ]);
  });

  it("lists a crop's projection as one entry: the checklist row, then each scenario's 5-year text", () => {
    const [section] = reportAnnex(scenarios('soja'));

    expect(section.entries).toEqual([
      {
        key: 'projection_soja',
        names: ['Producción proyectada a 5 y 10 años'],
        paragraphs: [
          { label: 'Neutro', text: 'Texto MID_H5_soja.' },
          { label: 'Optimista', text: 'Texto HIGH_H5_soja.' },
          { label: 'Pesimista', text: 'Texto LOW_H5_soja.' },
        ],
      },
    ]);
  });

  it("falls back to a scenario's 10-year text, and skips a scenario with neither", () => {
    const text = (id: string) =>
      id.startsWith('MID_H5') || id.startsWith('LOW') ? '' : `Texto ${id}.`;

    expect(reportAnnex(scenarios('soja', text))[0].entries[0].paragraphs).toEqual([
      { label: 'Neutro', text: 'Texto MID_H10_soja.' },
      { label: 'Optimista', text: 'Texto HIGH_H5_soja.' },
    ]);
  });

  it('names each crop on its projection when both crops are listed', () => {
    const [section] = reportAnnex([...scenarios('soja'), ...scenarios('arroz')]);

    expect(section.entries.map((entry) => entry.names)).toEqual([
      ['Producción proyectada a 5 y 10 años (Soja)'],
      ['Producción proyectada a 5 y 10 años (Arroz)'],
    ]);
  });
});
