import axe from 'axe-core';

/**
 * Runs axe-core against a rendered container and returns its violations.
 *
 * Only the WCAG 2.0/2.1 A and AA rule sets are run: best-practice rules such
 * as `region` or `landmark-one-main` expect a full document, while these tests
 * render a single page component without the app shell. `color-contrast` is
 * disabled because jsdom has no layout or canvas, so axe cannot compute it.
 */
export async function getAxeViolations(container: Element): Promise<axe.Result[]> {
  const results = await axe.run(container, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  return results.violations;
}

/** Formats violations so a failing assertion says which rule broke and where. */
export function describeViolations(violations: axe.Result[]): string[] {
  return violations.map(
    (violation) =>
      `${violation.id}: ${violation.help} (${violation.nodes.map((node) => node.target.join(' ')).join(', ')})`
  );
}
