import { AnalysisActions } from '@/components/analysis-actions';
import { AnalysisPanel } from '@/components/analysis-panel';
import { AnalysisStatus } from '@/components/analysis-status';
import { AnalysisWidgetCard } from '@/components/analysis-widget-card';
import { GeneralInfoCard } from '@/components/general-info-card';
import { ReportAnnex } from '@/components/report-annex';
import { ReportFooter } from '@/components/report-footer';
import { RiskInterpretation } from '@/components/risk-interpretation';
import { WidgetGrid } from '@/components/widget-grid';
import { generalInfo } from '@/lib/analysis/indicator-cards';
import { showsDisease } from '@/lib/analysis/risk-interpretation';
import { useRiesgoWidgets } from '@/lib/analysis/use-riesgo-widgets';

/**
 * Riesgo fitosanitario's analysis: the open tab's text facts in Información de contexto (always on),
 * then the widgets (`useRiesgoWidgets`); under Todas the facts read the parcels combined.
 * Shared by `/analisis/fitosanitario` and the redesign. Reads atoms: render inside `<ClientOnly>`.
 */
export function SanitarioWidgets() {
  const { analysis, indicators, indicatorsError, parcel, shown, widgets, describe } =
    useRiesgoWidgets('sanitario');

  const info = generalInfo(parcel, indicators, 'sanitario').map((row) => ({
    ...row,
    description: describe(row.description),
  }));

  return (
    // Fills the content column, so the first-run frame can take the height left.
    <div className="flex flex-1 flex-col gap-4">
      <AnalysisStatus analysis={analysis} indicatorsError={indicatorsError} />
      {/* Nothing to show before the first answer: no empty panel (and gap) under the frame. */}
      {analysis.data && (
        <AnalysisPanel busy={analysis.isPlaceholderData}>
          {info.length > 0 && <GeneralInfoCard items={info} />}
          {/* What Sin riesgo, Moderado and Severo mean, once for all the disease cards. */}
          {showsDisease(widgets, shown) && <RiskInterpretation />}
          <WidgetGrid>
            {widgets.map((widget) => (
              <AnalysisWidgetCard key={widget.id} widget={widget} />
            ))}
          </WidgetGrid>
        </AnalysisPanel>
      )}
      {/* The report's footer and annex, then the actions again, once there is something to act on. */}
      {analysis.data && <ReportFooter />}
      {analysis.data && <ReportAnnex indicators={shown} describe={describe} />}
      {analysis.data && <AnalysisActions riesgo="sanitario" />}
    </div>
  );
}
