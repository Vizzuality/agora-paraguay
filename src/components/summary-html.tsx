import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import Markdown from 'react-markdown';

/** A summary as the card shows it: its HTML, and the text a reader sees in it. */
export type SummaryHtml = { html: string; text: string };

/**
 * The AI summary's Markdown as HTML, for the card to show and edit outside React
 * (`WidgetAI`). Rendered into a detached node, as React advises for HTML in the browser.
 * `react-markdown` escapes any HTML in the Markdown, so the result is safe to inject.
 * Loaded with the first summary, not with the page.
 */
export function summaryHtml(markdown: string): SummaryHtml {
  const node = document.createElement('div');
  const root = createRoot(node);
  flushSync(() => root.render(<Markdown>{markdown}</Markdown>));
  dropLayoutWhitespace(node);
  const result = { html: node.innerHTML, text: node.textContent ?? '' };
  root.unmount();

  return result;
}

/**
 * Drops the line breaks `react-markdown` puts between blocks (`</li>\n<li>`): editable text
 * keeps its whitespace, so each would print as an empty line, and the caret would land
 * after the last block instead of at the end of its text.
 */
function dropLayoutWhitespace(node: HTMLElement) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const blank: Node[] = [];
  while (walker.nextNode()) {
    if (/^\s*\n\s*$/.test(walker.currentNode.textContent ?? '')) blank.push(walker.currentNode);
  }
  for (const text of blank) text.parentNode?.removeChild(text);
}
