import { pendingSuites, portedSuites } from './suites';

/**
 * Spec files this inventory was written against: 39 inherited suites plus
 * `src/TailwindTheme/ThemeProvider.spec.tsx`,
 * `src/MessageBox/MessageBox.spec.tsx`,
 * `src/Scrollbars/Scrollbars.spec.tsx`,
 * `src/Tabs/TabFrame.spec.tsx`,
 * `src/Flex/Flex.spec.tsx` and
 * `src/VisuallyHidden/VisuallyHidden.spec.tsx`. It is not derived from
 * anything: update it deliberately when a suite is added, so that a suite that
 * never reaches `test/suites.ts` cannot slip through unnoticed.
 */
const SPEC_COUNT = 45;

const inventoryPaths = (): string[] => [
  ...portedSuites,
  ...pendingSuites.map((suite) => suite.path)
];

/** Resolved lazily, so listing the specs does not import any of them. */
const diskPaths = (): string[] =>
  Object.keys(import.meta.glob('/src/**/*.spec.{ts,tsx}'))
    .map((path) => path.slice(1))
    .sort();

describe('suite inventory', () => {
  beforeAll(() => {
    const pending = pendingSuites.map(
      (suite) => `${suite.path} (${suite.owner})`
    );

    console.log(`Pending suites (${pending.length}): ${pending.join(', ')}`);
  });

  it('lists every inherited spec file on disk as ported or pending', () => {
    expect(inventoryPaths().sort()).toEqual(diskPaths());
  });

  it('lists no suite twice', () => {
    const paths = inventoryPaths().sort();

    expect(paths).toEqual([...new Set(paths)]);
  });

  it(`holds ${SPEC_COUNT} spec files (39 inherited plus ThemeProvider, MessageBox, Scrollbars, TabFrame, Flex and VisuallyHidden)`, () => {
    expect(diskPaths()).toHaveLength(SPEC_COUNT);
  });
});
