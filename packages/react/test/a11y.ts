import axe, { type Result } from 'axe-core';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Page-level rules that make no sense for one component on an empty page. */
const PAGE_RULES = ['region', 'page-has-heading-one', 'landmark-one-main', 'document-title', 'html-has-lang'];

/** Waits for enter and exit transitions. Endless animations are left running. */
export async function settled(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const finite = document
    .getAnimations()
    .filter(
      // A scroll-driven animation only ends when someone scrolls to the end of it.
      (animation) => animation.timeline instanceof DocumentTimeline && animation.effect?.getComputedTiming().endTime !== Infinity,
    );
  await Promise.all(finite.map((animation) => animation.finished.catch(() => undefined)));
}

function describeViolation({ id, help, nodes }: Result): string {
  const where = nodes
    .slice(0, 3)
    .map((node) => `    ${node.target.join(' ')}\n      ${node.failureSummary?.split('\n').slice(1).join('; ')}`)
    .join('\n');
  return `  ${id}: ${help}\n${where}`;
}

/** Runs axe over the page and returns readable problems, empty when it is clean. */
export async function findViolations(root: Element | Document = document): Promise<string[]> {
  await settled();
  // Base UI's focus guards are focusable and hidden on purpose, which axe reports.
  const context = { include: root, exclude: '[data-base-ui-focus-guard]' };
  const { violations } = await axe.run(context, {
    runOnly: { type: 'tag', values: TAGS },
    rules: Object.fromEntries(PAGE_RULES.map((rule) => [rule, { enabled: false }])),
    resultTypes: ['violations'],
  });
  return violations.map(describeViolation);
}
