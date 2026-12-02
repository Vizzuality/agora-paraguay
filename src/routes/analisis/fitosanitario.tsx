import { ClientOnly, createFileRoute } from '@tanstack/react-router';

import { AnalysisActions } from '@/components/analysis-actions';
import { SanitarioWidgets } from '@/components/sanitario-widgets';
import { RiskPageContent } from '@/components/settings/risk-page-content';
import { pageHead } from '@/lib/page-title';
import { analysisTypeMetadata } from '@/lib/platform-metadata';

/** The module's name as the platform shows it: Riesgo fitosanitario (riesgo `sanitario`). */
const TITLE = analysisTypeMetadata('sanitario').label;

/**
 * Riesgo fitosanitario in the redesign, public: the selection map, then Personalizar
 * indicadores beside Exportar informe, and the widgets.
 */
export const Route = createFileRoute('/analisis/fitosanitario')({
  head: () => pageHead(TITLE),
  component: FitosanitarioPage,
});

function FitosanitarioPage() {
  return (
    <ClientOnly fallback={<h1 className="sr-only">{TITLE}</h1>}>
      <RiskPageContent
        title={TITLE}
        analysis={
          <div className="flex flex-1 flex-col gap-4">
            <AnalysisActions riesgo="sanitario" />
            <SanitarioWidgets />
          </div>
        }
      />
    </ClientOnly>
  );
}
