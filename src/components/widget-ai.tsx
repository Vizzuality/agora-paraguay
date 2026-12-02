import { type MutationStatus, useMutation } from '@tanstack/react-query';
import { useAtomValue, useSetAtom } from 'jotai';
import { Check, ListPlus, Loader, Pencil, RefreshCw, X } from 'lucide-react';
import { type RefObject, useEffect, useId, useRef, useState } from 'react';

import type { SummaryHtml } from '@/components/summary-html';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SkeletonParagraph } from '@/components/ui/skeleton-paragraph';
import { isSameSummaryRequests, toSummaryRequests } from '@/lib/analysis/request';
import { useHeroFilters } from '@/lib/analysis/use-hero-filters';
import { analysisMutations } from '@/lib/api/analysis/queries';
import { errorReason } from '@/lib/api/http';
import { cn } from '@/lib/utils';
import { activeParcelIdAtom } from '@/store/analysis';
import { summaryEditingAtom } from '@/store/report';

type WidgetAIProps = Readonly<{
  parcels: string[];
  className?: string;
}>;

const TITLE = 'Resumen del análisis';

const BUTTON_CLASS = 'h-11 shrink-0 rounded-2xl px-8 font-normal';

/**
 * The summary on the card: the AI's text as HTML, and what the analyst made of it. `html`
 * is the text as last kept (Listo); the original stays in `original`, to tell an edit.
 */
type Summary = {
  /** Which generation it is (`submittedAt`): a new one, even with the same text, starts over. */
  generation: number;
  original: SummaryHtml;
  html: string;
  edited: boolean;
  empty: boolean;
};

/**
 * The summary's HTML for each generation, once the Markdown has been turned into it
 * (`summaryHtml`, loaded with the first summary). A new generation drops the edits.
 */
function useSummary(markdown: string | undefined, generation: number) {
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    if (markdown === undefined) return;

    let live = true;
    void import('@/components/summary-html').then(({ summaryHtml }) => {
      if (!live) return;

      const original = summaryHtml(markdown);
      setSummary({
        generation,
        original,
        html: original.html,
        edited: false,
        empty: original.text.trim() === '',
      });
    });

    return () => {
      live = false;
    };
  }, [markdown, generation]);

  return [summary?.generation === generation ? summary : null, setSummary] as const;
}

/** Puts the caret at the end of the text, where an analyst usually adds to it. */
function caretAtEnd(node: HTMLElement) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let last: Node | null = null;
  while (walker.nextNode()) last = walker.currentNode;

  const range = document.createRange();
  if (last) range.setStart(last, last.textContent?.length ?? 0);
  else range.selectNodeContents(node);
  range.collapse(true);

  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

type SummaryBodyProps = {
  status: MutationStatus;
  markdown?: string;
  summary: Summary | null;
  editing: boolean;
  editorRef: RefObject<HTMLDivElement | null>;
};

/** What sits under the title: placeholder while generating, the summary once it lands. */
function SummaryBody({
  status,
  markdown,
  summary,
  editing,
  editorRef,
}: Readonly<SummaryBodyProps>) {
  if (status === 'pending') return <SkeletonParagraph lines={6} />;

  if (status === 'success') {
    const className =
      'flex flex-col gap-2 text-sm text-muted-foreground [&_:is(h1,h2,h3,h4)]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_strong]:font-semibold [&_ul]:list-disc';

    // The Markdown as is, for the moment it takes to turn it into HTML.
    if (!summary) return <p className={className}>{markdown}</p>;

    return (
      // The HTML is React's only while not edited: React sets it from `summary.html` and
      // leaves the text alone while the analyst types, so nothing typed is overwritten.
      <div
        ref={editorRef}
        className={cn(
          className,
          editing &&
            'rounded-sm text-foreground outline-1 outline-offset-8 outline-border focus:outline-ring',
        )}
        contentEditable={editing ? 'plaintext-only' : false}
        suppressContentEditableWarning
        role={editing ? 'textbox' : undefined}
        aria-multiline={editing || undefined}
        aria-label={editing ? TITLE : undefined}
        dangerouslySetInnerHTML={{ __html: summary.html }}
      />
    );
  }

  return (
    <p className="text-sm text-muted-foreground">
      Puede añadir al informe un resumen generado con inteligencia artificial.
    </p>
  );
}

/**
 * Productivo's AI summary for the hero's crop (Todos: soy and rice, one section each): of the
 * open tab's parcel, or under Todas of every analysed one. Reads atoms, so render inside
 * `<ClientOnly>`.
 *
 * The analyst can correct it before the export: Editar makes the formatted text editable
 * in place (plain text typed and pasted, the formatting kept), Listo keeps the changes,
 * Cancelar puts back the text as it was. The report prints the card, so it prints the
 * edited text. Edits live in this card only: a new generation (Reintentar, after asking
 * when there are edits), another tab, a filter change or a reload drops them.
 */
export function WidgetAI({ parcels, className }: Readonly<WidgetAIProps>) {
  const mutation = useMutation(analysisMutations.summary());
  const activeId = useAtomValue(activeParcelIdAtom);
  const { resolvedFilters } = useHeroFilters('productivo');
  const requests = toSummaryRequests(parcels, activeId, resolvedFilters);
  const generate = () => requests && mutation.mutate(requests);
  // A summary (or its error) asked for another crop, year or parcel set no longer applies:
  // the card starts over rather than show, or print, it under the new filters.
  const stale =
    !mutation.isPending &&
    mutation.variables !== undefined &&
    !isSameSummaryRequests(mutation.variables, requests);
  const status = stale ? 'idle' : mutation.status;

  const [summary, setSummary] = useSummary(mutation.data, mutation.submittedAt);
  const editorRef = useRef<HTMLDivElement>(null);
  const [editingState, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // Only a shown summary is edited: one that goes stale or regenerates ends the edit.
  const editing = editingState && status === 'success' && summary !== null;

  // Exportar informe waits while the summary is being edited.
  const setSummaryEditing = useSetAtom(summaryEditingAtom);
  useEffect(() => {
    setSummaryEditing(editing);
  }, [editing, setSummaryEditing]);
  useEffect(() => () => setSummaryEditing(false), [setSummaryEditing]);

  useEffect(() => {
    if (!editing || !editorRef.current) return;

    editorRef.current.focus();
    caretAtEnd(editorRef.current);
  }, [editing]);

  const keepEdit = () => {
    const node = editorRef.current;
    if (node && summary) {
      const text = node.textContent ?? '';
      setSummary({
        ...summary,
        html: node.innerHTML,
        edited: text !== summary.original.text,
        empty: text.trim() === '',
      });
    }
    setEditing(false);
  };

  const cancelEdit = () => {
    // React set this HTML and has not been told of the typing, so the text goes back by hand.
    if (editorRef.current && summary) editorRef.current.innerHTML = summary.html;
    setEditing(false);
  };

  const titleId = useId();

  const retry = () => (summary?.edited ? setConfirming(true) : generate());

  return (
    // A card, as a section named by its title: the region the summary is found by.
    <section
      data-slot="card"
      aria-labelledby={titleId}
      className={cn(
        'flex min-w-50 flex-col gap-6 rounded-3xl bg-card p-6 text-card-foreground backdrop-blur-xs',
        // Printed, no fill and no frame: the summary reads as text; no summary, no card.
        'print:bg-transparent',
        (status !== 'success' || summary?.empty) && 'print:hidden',
        className,
      )}
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        {/* Three quarters leave the buttons their column; printed, the buttons are gone. */}
        <div className="flex flex-col gap-2 sm:w-3/4 print:w-full" aria-busy={mutation.isPending}>
          <div className="flex items-center gap-2">
            <h3 id={titleId} className="text-[16px] leading-[20.3px] tracking-[0.28px]">
              {TITLE}
            </h3>
            {status === 'success' && summary?.edited && (
              <Badge variant="outline" className="font-normal print:hidden">
                Editado
              </Badge>
            )}
          </div>

          {/* Mounted before the summary: a live region announces only what lands in it later.
              Off while editing, so the analyst's own typing is not read back. */}
          <div aria-live={editing ? 'off' : 'polite'}>
            <SummaryBody
              status={status}
              markdown={mutation.data}
              summary={summary}
              editing={editing}
              editorRef={editorRef}
            />
          </div>

          {status === 'error' && (
            <p role="alert" className="text-sm text-destructive-text">
              No se pudo generar el resumen: {errorReason(mutation.error)}
            </p>
          )}
        </div>

        {status === 'success' ? (
          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col print:hidden">
            {editing ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className={BUTTON_CLASS}
                  onClick={cancelEdit}
                >
                  <X aria-hidden />
                  Cancelar
                </Button>
                <Button type="button" className={BUTTON_CLASS} onClick={keepEdit}>
                  <Check aria-hidden />
                  Listo
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className={BUTTON_CLASS}
                  disabled={summary === null}
                  onClick={() => setEditing(true)}
                >
                  <Pencil aria-hidden />
                  Editar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={BUTTON_CLASS}
                  disabled={requests === null}
                  onClick={retry}
                >
                  <RefreshCw aria-hidden />
                  Reintentar
                </Button>
              </>
            )}
          </div>
        ) : (
          <Button
            type="button"
            // Disabled against a double request but stays full-strength.
            className={cn(
              BUTTON_CLASS,
              'print:hidden',
              mutation.isPending && 'disabled:opacity-100',
            )}
            disabled={mutation.isPending || requests === null}
            onClick={generate}
          >
            {mutation.isPending ? (
              <Loader aria-hidden className="size-6 animate-spin" />
            ) : (
              <ListPlus aria-hidden />
            )}
            {mutation.isPending ? 'Generando' : 'Generar resumen'}
          </Button>
        )}
      </div>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Generar un nuevo resumen?</AlertDialogTitle>
            <AlertDialogDescription>
              Se perderán los cambios realizados en el texto.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={generate}>Generar nuevo resumen</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
