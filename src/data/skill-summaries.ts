export interface SkillSummary {
  solves: string;
  solvesSourceHeading: string;
  whenNot: string;
  whenNotSourceHeading: string;
}

export const SKILL_SUMMARIES: Record<string, SkillSummary> = {
  'pure-flow': {
    solves:
      'Routes an unnamed software request to the right Pure Skills workflow and gate without starting implementation.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'When the task already names a specific skill or matches a direct route such as bug repair, review, security, release, or skill authoring.',
    whenNotSourceHeading: 'Step 2 — classify and route',
  },
  'pure-grill': {
    solves:
      'Turns a vague or new-project request into repository-grounded decisions, durable project docs, and an approved spec.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'When the need is only to diagnose and fix a bug (route to pure-debug), or a spec is already approved and ready for planning.',
    whenNotSourceHeading: 'Step 0 — choose the mode',
  },
  'pure-plan': {
    solves:
      'Breaks an approved spec into small, dependency-ordered vertical slices with acceptance checks and verification commands.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'Before the spec is approved on disk, or for tiny low-risk edits that qualify for pure-flow’s small-task shortcut.',
    whenNotSourceHeading: 'Preconditions',
  },
  'pure-build': {
    solves:
      'Implements one approved slice test-first, keeps the suite green, and records fresh evidence in atomic commits.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'When the plan is not approved, when the cause of a failure is still unknown (use pure-debug), or when the only task is independent verification.',
    whenNotSourceHeading: 'Preconditions',
  },
  'pure-debug': {
    solves:
      'Finds the proven root cause of a bug or failing test through a tight reproduction loop, then adds a regression test before fixing.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'When there is no specific bug, crash, failing test, or regression to reproduce; it requires a concrete symptom before changing code.',
    whenNotSourceHeading: 'Step 1 — define the symptom',
  },
  'pure-verify': {
    solves:
      'Proves work with fresh commands and recorded evidence before any completion claim.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'As a substitute for implementing or fixing a change; it runs fresh checks and records evidence, routing missing work back to pure-build or pure-debug.',
    whenNotSourceHeading: 'Procedure',
  },
  'pure-review': {
    solves:
      'Reviews a fixed change range on spec, standards, tests, and a quick security pass with severity-gated findings.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'Without a fixed base and head to review, or before there is a diff or change to inspect; it needs a review target first.',
    whenNotSourceHeading: 'Step 1 — fix the review target',
  },
  'pure-secure': {
    solves:
      'Threat-models, reviews, audits, or verifies security findings with evidence-first reasoning and explicit uncertainty.',
    solvesSourceHeading: 'Core principles',
    whenNot:
      'When there is no security question or trust boundary in scope — use pure-review for general change review or pure-ship for release readiness.',
    whenNotSourceHeading: 'Choose the mode',
  },
  'pure-ship': {
    solves:
      'Gates production releases on CI parity, CI evidence, rollback, observability, documentation, and an explicit human go/no-go.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'Before verification, review, and security evidence exists for the release commit, or without a human go/no-go decision; it gates shipping rather than building.',
    whenNotSourceHeading: 'Preconditions',
  },
  'pure-maintain': {
    solves:
      'Runs one bounded, repeatable maintenance playbook with a baseline, pass threshold, and before/after evidence.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'For unbounded cleanup or a one-off feature or bug change; maintenance needs one scoped playbook and measurable before/after evidence.',
    whenNotSourceHeading: 'Procedure',
  },
  'pure-forge': {
    solves:
      'Authors, pressure-tests, and improves skills with baseline failure tests, portable frontmatter, and attribution.',
    solvesSourceHeading: 'Core principle',
    whenNot:
      'When the task is application code or a normal delivery workflow rather than authoring or pressure-testing a skill.',
    whenNotSourceHeading: 'Workflow',
  },
};
