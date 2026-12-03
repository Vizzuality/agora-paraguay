import { useId } from 'react';

import { InfoTip } from '@/components/info-tip';
import { RISK_INTERPRETATION } from '@/lib/platform-metadata';

/**
 * How to read Riesgo fitosanitario's disease classes, once over the disease cards rather
 * than in each disease's info text. On screen a titled line whose info button holds the
 * paragraphs; on paper the paragraphs themselves, each opening with its lead in bold.
 */
export function RiskInterpretation() {
  const { title, paragraphs } = RISK_INTERPRETATION;
  const titleId = useId();
  const body = paragraphs.map(({ lead, text }) => (
    <p key={lead}>
      <strong className="font-semibold">{lead}</strong> {text}
    </p>
  ));

  return (
    <section aria-labelledby={titleId} className="flex break-inside-avoid flex-col gap-2">
      <div className="flex items-center gap-2">
        <h3 id={titleId} className="text-sm text-muted-foreground print:text-foreground">
          {title}
        </h3>
        <InfoTip subject={title} className="text-accent-foreground">
          {body}
        </InfoTip>
      </div>
      <div className="hidden flex-col gap-1 text-sm text-muted-foreground print:flex [&_strong]:text-foreground">
        {body}
      </div>
    </section>
  );
}
