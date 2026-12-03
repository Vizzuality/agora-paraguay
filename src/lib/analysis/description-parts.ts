/*
 * Productivo's descriptions say what an indicator measures, then how to read it, in one
 * run of text: "… por hectárea. Interpretación: Valores altos …". The info button and the
 * report's Anexo set the reading apart, as a paragraph of its own under a bold label.
 */

const LABEL = 'Interpretación';

/**
 * The label where a sentence starts (the text's start, or after `.`, `?` or `!`) and a
 * colon follows. As the copy has it, sometimes with no space after the colon or no accent.
 * The word inside a sentence, or without its colon, is prose and stays.
 */
const LABEL_AT_SENTENCE_START = /(^|[.!?])\s*Interpretaci[oó]n\s*:\s*/gu;

/** A paragraph of a description; `label` is "Interpretación" on a reading of it. */
export type DescriptionPart = { label?: typeof LABEL; text: string };

/**
 * A description in its paragraphs: the description, then each interpretation, labelled.
 * A text without one is a single paragraph, as is; an empty paragraph is left out.
 */
export function descriptionParts(text: string): DescriptionPart[] {
  const parts: DescriptionPart[] = [];
  let label: typeof LABEL | undefined;
  let start = 0;

  const add = (end: number) => {
    const paragraph = text.slice(start, end).trim();
    if (paragraph !== '') parts.push(label ? { label, text: paragraph } : { text: paragraph });
  };

  for (const match of text.matchAll(LABEL_AT_SENTENCE_START)) {
    // The sentence's full stop stays with the paragraph it closes.
    add(match.index + match[1].length);
    label = LABEL;
    start = match.index + match[0].length;
  }
  add(text.length);

  return parts;
}
