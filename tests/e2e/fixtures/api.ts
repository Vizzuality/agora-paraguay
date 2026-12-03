import type { Page } from '@playwright/test';

const NEXT_YEAR = new Date().getFullYear() + 1;

/** The hero filters as the live API shapes them: a category and two dates, one defaulted. */
export const HERO_FILTERS = [
  {
    id: 'crop_type',
    name: 'Tipo de cultivo',
    description: 'Cultivo a evaluar.',
    field_type: {
      type: 'category',
      options: [
        { value: 'arroz', label: 'Arroz' },
        { value: 'soja', label: 'Soja' },
      ],
    },
  },
  {
    id: 'sowing_date',
    name: 'Fecha de siembra',
    field_type: { type: 'date', format: 'YYYY-MM-DD', default: null },
  },
  {
    id: 'date',
    name: 'Fecha',
    field_type: { type: 'date', format: 'YYYY-MM-DD', default: '2026-09-17' },
  },
];

/** Productivo's hero filters as the live API shapes them: the crop and a year picked from numbers. */
export const PRODUCTIVO_FILTERS = [
  HERO_FILTERS[0],
  // As the API lists them: years ahead only, so the hero takes the first, next year.
  {
    id: 'year',
    name: 'Año',
    field_type: { type: 'number', options: [NEXT_YEAR, NEXT_YEAR + 1, NEXT_YEAR + 2] },
  },
];

/**
 * The indicator lists `GET /api/parcels/indicators?riesgo={sanitario|productivo}` answers, with the ids the
 * analysis stub has columns for. Ids and names are what the specs look for.
 */
/** The parcel area, answered as one more column: a context fact, summed under Todas, never a card. */
const AREA_INDICATOR = {
  id: 'area',
  name: 'Área',
  unit: 'ha',
  indicator_type: { type: 'numeric' },
};

/** West 10.2 ha + east 7.3 ha: 17.5 ha under Todas. */
export const PARCEL_AREAS: Record<string, number> = { D07D21P00000002: 10.2, D07D23P00000008: 7.3 };

/** Base soy production per parcel (t/ha), for the productivo values widget: west, then east. */
export const PARCEL_PRODUCTION: Record<string, number> = {
  D07D21P00000002: 3.55,
  D07D23P00000008: 3.81,
};

export const SANITARIO_INDICATORS = [
  // The backend echoes the crop filter into the list as is — a filter, not an indicator.
  HERO_FILTERS[0],
  AREA_INDICATOR,
  {
    id: 'asian_rust',
    name: 'Phakopsora pachyrhizi',
    // A filter reference as the live API writes it: shown as the filter's current value.
    description:
      "Enfermedad favorecida por humedad elevada y altas temperaturas en las 72 horas previas a {'id': 'date'}.",
    default: true,
    indicator_type: { type: 'range', min: 1, max: 3, step: 1 },
  },
];

/** Seasons of soy detected per parcel (0–8): west, then east. */
export const PARCEL_SEASONS: Record<string, number> = { D07D21P00000002: 5, D07D23P00000008: 3 };

/** The soy seasons behind each count, as the backend lists them: west five, east three. */
export const PARCEL_ZAFRAS: Record<string, string[]> = {
  D07D21P00000002: ['2017-2018', '2018-2019', '2019-2020', '2020-2021', '2022-2023'],
  D07D23P00000008: ['2022-2023', '2023-2024', '2024-2025'],
};

/** The two parcels `filter-parcels` answers for any drawing: west half, east half. */
export const WEST_PARCEL_ID = 'D07D21P00000002';
export const EAST_PARCEL_ID = 'D07D23P00000008';

export const PRODUCTIVO_INDICATORS = [
  // The crop filter echoed into the list, as on sanitario: a fact for Información de contexto.
  HERO_FILTERS[0],
  AREA_INDICATOR,
  {
    id: 'Zafras_soja',
    name: 'Listado de Zafras de soja',
    description: 'Qué años de Zafra soja ha habido exactamente.',
    unit: null,
    default: true,
    indicator_type: { type: 'list' },
  },
  {
    id: 'Resiliencia',
    name: 'Proxy de resiliencia operativa',
    unit: null,
    default: true,
    indicator_type: { type: 'category', categories: ['Alta', 'Media', 'Baja'] },
  },
  {
    id: 'Pro_arroz',
    name: 'Producción base histórica de arroz',
    unit: 't/ha',
    default: true,
    category: 'historic',
    indicator_type: { type: 'numeric' },
  },
  {
    id: 'Pro_soja',
    name: 'Producción base histórica de soja',
    // How to read it follows "Interpretación:", as productivo's live texts write it.
    description:
      'Producción media de soja por hectárea. Interpretación: Valores altos indican una parcela productiva.',
    unit: 't/ha',
    default: true,
    category: 'historic',
    indicator_type: { type: 'numeric' },
  },
  {
    id: 'N_soja',
    name: 'Contador de zafras de soja detectadas',
    unit: null,
    default: true,
    indicator_type: { type: 'range', min: 0, max: 8, step: 1 },
  },
  // Projected production, 3 scenarios × 2 horizons: one chart, not six widgets.
  ...['LOW', 'MID', 'HIGH'].flatMap((scenario) =>
    ['H5', 'H10'].map((horizon) => ({
      id: `${scenario}_${horizon}_soja`,
      name: `Producción proyectada ${scenario} ${horizon} de soja`,
      unit: 't/ha',
      default: true,
      category: 'future',
      indicator_type: { type: 'numeric' },
    })),
  ),
];

/**
 * Projected soy production per parcel (t/ha), west then east: pessimist, central and
 * optimist at each horizon.
 */
export const PARCEL_PROJECTIONS: Record<string, Record<string, number>> = {
  D07D21P00000002: {
    LOW_H5_soja: 2.9,
    MID_H5_soja: 3.4,
    HIGH_H5_soja: 3.9,
    LOW_H10_soja: 2.5,
    MID_H10_soja: 3.2,
    HIGH_H10_soja: 4,
  },
  D07D23P00000008: {
    LOW_H5_soja: 3.1,
    MID_H5_soja: 3.7,
    HIGH_H5_soja: 4.2,
    LOW_H10_soja: 2.7,
    MID_H10_soja: 3.5,
    HIGH_H10_soja: 4.3,
  },
};

/**
 * Stubs `filter-parcels`: two selected parcels with real-shaped geometry (MultiPolygons),
 * the bounding box of the first drawn polygon, grown a little, split down the middle into
 * a west and an east half. `lastCrops` names a parcel's `last_crop_type` as the cadastre
 * writes it (`Soja`, `Arroz`); unnamed ones have none. Registered again after the other
 * stubs (`analyseOnRedesign`'s `override`), it replaces the default one.
 */
export async function stubFilterParcels(page: Page, lastCrops: Record<string, string> = {}) {
  await page.route(
    (url) => url.pathname === '/api/parcels/filter-parcels/',
    (route) => {
      // Two selected parcels with real-shaped geometry (MultiPolygons): the bounding box
      // of the first drawn polygon, grown a little, split down the middle into a west and
      // an east half. They paint where the drawing is, the camera fly to the areas keeps
      // them in frame, and the analysis page has two tabs to switch between.
      const body = route.request().postDataJSON() as {
        filtering_polygons: { features: { geometry: { coordinates: number[][][] } }[] };
      };
      const ring = body.filtering_polygons.features[0]?.geometry.coordinates[0] ?? [];
      const lngs = ring.map(([lng]) => lng);
      const lats = ring.map(([, lat]) => lat);
      const pad = 0.002;
      const west = Math.min(...lngs) - pad;
      const east = Math.max(...lngs) + pad;
      const south = Math.min(...lats) - pad;
      const north = Math.max(...lats) + pad;
      const middle = (west + east) / 2;

      const parcel = (parcelId: string, left: number, right: number) => ({
        parcel_id: parcelId,
        geometry: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'MultiPolygon',
                coordinates: [
                  [
                    [
                      [left, south],
                      [right, south],
                      [right, north],
                      [left, north],
                      [left, south],
                    ],
                  ],
                ],
              },
            },
          ],
        },
        selected: true,
        last_crop_type: lastCrops[parcelId] ?? null,
        crop_types: lastCrops[parcelId] ? [lastCrops[parcelId]] : [],
      });

      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          message: '',
          input: { features: [] },
          results: [parcel(WEST_PARCEL_ID, west, middle), parcel(EAST_PARCEL_ID, middle, east)],
        }),
      });
    },
  );
}

/**
 * Stubs the endpoints the analysis page chains (`useAnalysis`): parcel
 * filtering, the indicator list and the analysis itself — plus the filters the /analisis
 * hero lists (`GET /api/parcels/filters/`). Keeps the specs hermetic — the backend is
 * never running under Playwright — while still exercising the real client code, so a
 * body the schemas reject fails the spec.
 *
 * Matched on the exact pathname, never a glob: `**\/api/**` would also catch Vite
 * serving `/src/lib/api/analysis/client.ts` and break the app's module graph.
 */
export async function stubAnalysisApi(page: Page) {
  await page.route(
    (url) => url.pathname === '/api/parcels/filters/',
    (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(
          new URL(route.request().url()).searchParams.get('riesgo') === 'productivo'
            ? PRODUCTIVO_FILTERS
            : HERO_FILTERS,
        ),
      }),
  );

  await stubFilterParcels(page);

  // The indicator list of the riesgo asked for in the query string.
  await page.route(
    (url) => url.pathname === '/api/parcels/indicators',
    (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(
          new URL(route.request().url()).searchParams.get('riesgo') === 'productivo'
            ? PRODUCTIVO_INDICATORS
            : SANITARIO_INDICATORS,
        ),
      }),
  );

  // The AI summary answers Markdown, not JSON. Echoes the parcels, crop and year it
  // was asked about, so a spec can tell the request carried the analysed selection.
  await page.route(
    (url) => url.pathname === '/api/parcels/analysis/summary/',
    (route) => {
      const { parcels, crop_type, year } = route.request().postDataJSON() as {
        parcels: string[];
        crop_type: string;
        year?: string;
      };

      return route.fulfill({
        contentType: 'text/markdown',
        body: `## Resumen de ${parcels.length} parcelas\n\nCultivo: ${crop_type}\n\nAño: ${year}\n\n- ${parcels.join('\n- ')}`,
      });
    },
  );

  // The analysis run (`parcels` + `indicators`).
  await page.route(
    (url) =>
      url.pathname === '/api/parcels/analysis/diseases/' ||
      url.pathname === '/api/parcels/analysis/production/',
    (route) => {
      // Both parcels, answered with the columns the request asked for and nothing else,
      // the way the backend does. The west parcel's disease index sits at the top of its
      // 1–3 range (card reads "Severo"), the east one's at the bottom ("Sin riesgo"), so
      // the specs can tell which tab is open. Column casing as the backend writes it
      // (`Asian_rust`).
      const { indicators } = route.request().postDataJSON() as { indicators: string[] };
      const answer = (parcelId: string, rust: number) => {
        const columns: Record<string, string | number | string[]> = {
          crop_type: 'Soja',
          area: PARCEL_AREAS[parcelId],
          Asian_rust: rust,
          Pro_soja: PARCEL_PRODUCTION[parcelId],
          N_soja: PARCEL_SEASONS[parcelId],
          Zafras_soja: PARCEL_ZAFRAS[parcelId],
          ...PARCEL_PROJECTIONS[parcelId],
          // The selection is soy: the arroz indicator does not apply, the backend says NA.
          Pro_arroz: 'NA',
          // Both parcels Media: the resilience widget counts 2 under Media.
          Resiliencia: 'Media',
        };

        return {
          parcel_id: parcelId,
          properties: Object.fromEntries(
            Object.entries(columns).filter(([column]) =>
              indicators.some((id) => id.toLowerCase() === column.toLowerCase()),
            ),
          ),
        };
      };

      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          message: '',
          input: {},
          indicators: [answer(WEST_PARCEL_ID, 3), answer(EAST_PARCEL_ID, 1)],
        }),
      });
    },
  );
}

/** What the live API says for an area outside the cadastre, HTTP 200. */
export const OUT_OF_COVERAGE_MESSAGE = 'The submitted area is outside our current coverage.';

/**
 * Overrides the `filter-parcels` stub with the live API's answer for an area outside
 * the cadastre: `status: "empty"`, `results: {}` (an object, not a list). Registered
 * after `stubAnalysisApi`, so Playwright tries it first.
 */
export async function stubUncoveredArea(page: Page) {
  await page.route(
    (url) => url.pathname === '/api/parcels/filter-parcels/',
    (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'empty',
          message: OUT_OF_COVERAGE_MESSAGE,
          input: { features: [] },
          results: {},
        }),
      }),
  );
}
