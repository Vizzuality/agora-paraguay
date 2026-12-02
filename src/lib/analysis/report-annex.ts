import { pickerEntries, pickerSections, type PickerEntry } from '@/lib/analysis/indicator-picker';
import { projectionCrop } from '@/lib/analysis/projection';
import type { Indicators } from '@/lib/api/metadata/schemas';
import { PROJECTION_TEXT } from '@/lib/platform-metadata';

/*
 * The printed report's Anexo: what each indicator shown in the report means, as its info
 * button says it. Pure, node-tested; `ReportAnnex` prints it.
 */

/** A paragraph of an entry; `label` names a projection scenario ("Neutro"). */
type AnnexParagraph = { label?: string; text: string };

/** One description, under the name of every indicator that carries it. */
type AnnexEntry = { key: string; names: string[]; paragraphs: AnnexParagraph[] };

/** A run of entries under its category's title, as Personalizar indicadores groups them. */
export type AnnexSection = { key: string; title: string | null; entries: AnnexEntry[] };

/** Resolves a description as the info button shows it (`useDescribe`). */
type Describe = (description: string | undefined) => string | undefined;

/**
 * The annex for the indicators the report shows (the checklist's selection), one entry
 * per checklist row (`pickerEntries`), grouped and ordered like the checklist
 * (`pickerSections`). An entry is the indicator's name and description; a crop's
 * projection is its checklist row with each scenario's text (`projectionParagraphs`).
 * Indicators sharing a text print it once, under all their names; one without a text is
 * left out, and an annex with no text at all is empty.
 */
export function reportAnnex(
  indicators: Indicators,
  describe: Describe = (text) => text,
): AnnexSection[] {
  const textOf = (id: string) => {
    const text = describe(indicators.find((indicator) => indicator.id === id)?.description)?.trim();

    return text === '' ? undefined : text;
  };
  const byText = new Map<string, AnnexEntry>();

  return pickerSections(pickerEntries(indicators))
    .map(({ key, title, entries }) => ({
      key,
      title,
      entries: entries.flatMap((row): AnnexEntry[] => {
        const paragraphs = paragraphsOf(row, textOf);

        if (paragraphs.length === 0) return [];

        const same = JSON.stringify(paragraphs);
        const earlier = byText.get(same);

        if (earlier) {
          earlier.names.push(row.name);
          return [];
        }

        const entry = { key: row.id, names: [row.name], paragraphs };
        byText.set(same, entry);

        return [entry];
      }),
    }))
    .filter((section) => section.entries.length > 0);
}

function paragraphsOf(
  row: PickerEntry,
  textOf: (id: string) => string | undefined,
): AnnexParagraph[] {
  const crop = row.ids.length > 1 ? projectionCrop(row.ids[0]) : null;

  if (crop !== null) return projectionParagraphs(row.ids, crop, textOf);

  const text = textOf(row.id);

  return text === undefined ? [] : [{ text }];
}

/**
 * A crop's projection: one paragraph per scenario, labelled ("Neutro"), in the metadata's
 * order. A scenario's text names both horizons, so the first horizon with a text speaks
 * for it; a scenario with none is skipped.
 */
function projectionParagraphs(
  ids: string[],
  crop: string,
  textOf: (id: string) => string | undefined,
): AnnexParagraph[] {
  return PROJECTION_TEXT.scenarios.flatMap(({ key: scenario, label }) => {
    const text = PROJECTION_TEXT.horizons
      .map(({ key: horizon }) =>
        ids.find((id) => id.toLowerCase() === `${scenario}_${horizon}_${crop}`.toLowerCase()),
      )
      .flatMap((id) => (id === undefined ? [] : (textOf(id) ?? [])))
      .at(0);

    return text === undefined ? [] : [{ label, text }];
  });
}
