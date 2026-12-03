import { isShortRange } from '@/lib/analysis/widget-config';
import type { Indicators } from '@/lib/api/metadata/schemas';

/*
 * Riesgo fitosanitario's diseases share one reading of their classes (Sin riesgo,
 * Moderado, Severo): `RISK_INTERPRETATION`, printed once over the cards rather than in
 * every disease's info text.
 */

/**
 * Whether a widget reads a disease: a range indicator on a short scale (an index 0–3),
 * the kind read in Sin riesgo, Moderado and Severo. A long range (Calidad de los datos,
 * 0–100) is not one.
 */
export function showsDisease(
  widgets: readonly { id: string }[],
  indicators: Indicators | undefined,
): boolean {
  return widgets.some(({ id }) => {
    const type = indicators?.find((indicator) => indicator.id === id)?.indicator_type;

    return type?.type === 'range' && isShortRange(type);
  });
}
