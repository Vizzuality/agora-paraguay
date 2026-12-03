import { descriptionParts } from '@/lib/analysis/description-parts';
import { reportAnnex } from '@/lib/analysis/report-annex';
import type { Indicators } from '@/lib/api/metadata/schemas';
import { REPORT_TEXT } from '@/lib/platform-metadata';

type ReportAnnexProps = {
  /** The indicators the report shows: the checklist's selection (`shown`). */
  indicators: Indicators | undefined;
  /** Resolves a description as the info button shows it (`useDescribe`); as is when left out. */
  describe?: (description: string | undefined) => string | undefined;
};

/**
 * The report's Anexo, on paper only, after the attribution: what each shown indicator
 * means, as its info button says it (`reportAnnex`), its interpretation set apart
 * (`descriptionParts`). Opens a page of its own and reads in two columns; an entry never
 * splits. Nothing prints when no shown indicator has a text.
 */
export function ReportAnnex({ indicators, describe }: Readonly<ReportAnnexProps>) {
  const sections = indicators ? reportAnnex(indicators, describe) : [];

  if (sections.length === 0) return null;

  return (
    <section
      aria-labelledby="report-annex-title"
      className="hidden break-before-page flex-col gap-6 text-foreground print:flex"
    >
      <header className="flex flex-col gap-1">
        <h2
          id="report-annex-title"
          className="text-base leading-4 font-normal tracking-[0.28px] uppercase"
        >
          {REPORT_TEXT.annexTitle}
        </h2>
        <p className="text-sm text-muted-foreground">{REPORT_TEXT.annexSubtitle}</p>
      </header>

      {sections.map(({ key, title, entries }) => (
        <section key={key} aria-label={title ?? undefined} className="flex flex-col gap-3">
          {title && (
            <h3 className="break-after-avoid text-sm tracking-[0.28px] text-muted-foreground uppercase">
              {title}
            </h3>
          )}
          <dl className="columns-2 gap-8">
            {entries.map(({ key: entryKey, names, paragraphs }) => (
              <div key={entryKey} className="mb-4 break-inside-avoid">
                {names.map((name) => (
                  // Names sharing one text stay apart, so two titles never read as one.
                  <dt key={name} className="text-sm leading-5 font-medium not-first:mt-1.5">
                    {name}
                  </dt>
                ))}
                {paragraphs.map(({ label: scenario, text }) =>
                  // A scenario's name opens its text; an interpretation, its own paragraph.
                  descriptionParts(text).map(({ label, text: part }, index) => (
                    <dd
                      key={`${scenario ?? ''}${index}`}
                      className="mt-1 text-[12px] leading-[17.4px] break-words hyphens-auto whitespace-pre-line text-muted-foreground"
                    >
                      {scenario && index === 0 && (
                        <span className="text-foreground">{scenario}: </span>
                      )}
                      {label && (
                        <strong className="font-semibold text-foreground">{label}: </strong>
                      )}
                      {part}
                    </dd>
                  )),
                )}
              </div>
            ))}
          </dl>
        </section>
      ))}
    </section>
  );
}
