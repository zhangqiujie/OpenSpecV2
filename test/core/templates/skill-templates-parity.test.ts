import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  type SkillTemplate,
  getApplyChangeSkillTemplate,
  getCodingPlanSkillTemplate,
  getOpsxCodingPlanCommandTemplate,
  getCodeReviewSkillTemplate,
  getCommitSkillTemplate,
  getOpsxCodeReviewCommandTemplate,
  getArchiveChangeSkillTemplate,
  getBulkArchiveChangeSkillTemplate,
  getContinueChangeSkillTemplate,
  getExploreSkillTemplate,
  getFeedbackSkillTemplate,
  getFfChangeSkillTemplate,
  getNewChangeSkillTemplate,
  getOnboardSkillTemplate,
  getOpsxApplyCommandTemplate,
  getOpsxArchiveCommandTemplate,
  getOpsxBulkArchiveCommandTemplate,
  getOpsxContinueCommandTemplate,
  getOpsxExploreCommandTemplate,
  getOpsxFfCommandTemplate,
  getOpsxNewCommandTemplate,
  getOpsxOnboardCommandTemplate,
  getOpsxSyncCommandTemplate,
  getOpsxProposeCommandTemplate,
  getOpsxProposeSkillTemplate,
  getOpsxUpdateCommandTemplate,
  getRouterSkillTemplate,
  getOpsxVerifyCommandTemplate,
  getSyncSpecsSkillTemplate,
  getUpdateChangeSkillTemplate,
  getVerifyChangeSkillTemplate,
} from '../../../src/core/templates/skill-templates.js';
import {
  generateSkillContent,
  generateSkillFiles,
  getSkillTemplates,
} from '../../../src/core/shared/skill-generation.js';
import { STORE_SELECTION_GUIDANCE } from '../../../src/core/templates/workflows/store-selection.js';
import { parseSchema } from '../../../src/core/artifact-graph/schema.js';

/**
 * The title `spec-driven` gives each artifact, read from the packaged templates
 * so guidance and template cannot drift apart.
 */
function specDrivenTitles(): Record<string, string> {
  const schemaDir = path.join(__dirname, '..', '..', '..', 'schemas', 'spec-driven');
  const schema = parseSchema(fs.readFileSync(path.join(schemaDir, 'schema.yaml'), 'utf-8'));

  return Object.fromEntries(
    schema.artifacts.map((artifact) => [
      artifact.id,
      fs
        .readFileSync(path.join(schemaDir, 'templates', artifact.template), 'utf-8')
        .replace(/\r\n?/g, '\n')
        .split('\n')[0],
    ])
  );
}

const EXPECTED_FUNCTION_HASHES: Record<string, string> = {
  getCommitSkillTemplate: '82e41b6a254572847c064763a83bff9eff62349ddc3fe50ac43440d71a5ef0a8',
  getCodeReviewSkillTemplate: '6d57ea892ecffe8aa51088b7a15efdddfb44482479e57658875e1d71515cb42c',
  getOpsxCodeReviewCommandTemplate: '9c2e7249b1f32beffd12425ee9a2dac2e99aa14b80269f0f9e0e30fbca5295f9',
  getCodingPlanSkillTemplate: 'fd86870993b5fe1ecc45314fb172753e69d4e5f200f794f0f6fd0230ff25b6e7',
  getOpsxCodingPlanCommandTemplate: '2fbc422dac34e79ed4bf103c370dfe4ec62a915852592fe4aaa1d651fae84867',
  getExploreSkillTemplate: 'd94c1317e5781e9b70277024ac1f9cd157c0fe8f306dfdb070a60cb13387c1eb',
  getNewChangeSkillTemplate: '973814f4081fe86f567bbf7e07aa60364280d07337a19a240308506f94bbaba9',
  getContinueChangeSkillTemplate: '5c29fe70ab22d3d35a1c2daa6d06ee113c243ad1a7cfaa6b341f18527f97e6cf',
  getApplyChangeSkillTemplate: '83ef0b02019e0f203949825d8f8500e3816f16a3de5aa2dd5d06d69660b579ed',
  getFfChangeSkillTemplate: 'b261b94ee7ca6f1e234f9b4f7deb2b0413a618f83cad6d67b2c99be57226567a',
  getSyncSpecsSkillTemplate: 'f18c1d673fa3c574bb843dd53759fb4d5a9d135eebcf1dccbe20c2a12980752f',
  getOnboardSkillTemplate: 'c4f69a89689e61f9ca536c447ff75613cf99ec56fa9ef498c5ee8595a6ab926a',
  getOpsxExploreCommandTemplate: '83a468c05eb037f3687c629e3e4f6e4a4c1f9eac2f5b7ff6a6f416bf14d00f31',
  getOpsxNewCommandTemplate: 'f92712a8fc679febaef3d112a00e353f36071488ba09230a04658c79960ea781',
  getOpsxContinueCommandTemplate: '2b7ea76ed74b641001388134a30de9561afcdf4ea11adee7022f90ea104aa5d2',
  getOpsxApplyCommandTemplate: '0c697e444f7971f5469a5d69127d95939af3ddd00d4ec8ec5e83030fc6843ec4',
  getOpsxFfCommandTemplate: '2febdc52e5692662a601bb53edd850cb30dc60c8bb9207a44771e98c1c3692a7',
  getArchiveChangeSkillTemplate: '6dd6a9e5d2735e576c0949286e21aede93610fc9456d911fe3286b42a26dc517',
  getBulkArchiveChangeSkillTemplate: '36809be93399ec2c5d6f4687e1551a201215b49af16189c0f134b5418dea47ee',
  getOpsxSyncCommandTemplate: '1f925f87cf56505a5a62a58ccff1f65f5d6bc545ce253040ed92c3c2d078b85c',
  getVerifyChangeSkillTemplate: '62b6fa6b6725788b4d0f5e2ac39d718a94eadb0d3f0a72c3d0da2b29e735a902',
  getOpsxArchiveCommandTemplate: '905721cf5ba1ea65655d77275a4e941c786c27acfa737f014c55907280d7fc35',
  getOpsxOnboardCommandTemplate: '9e23e12949815d18465be43a93f0311090f7d4968a9630b9e933d26742c88d36',
  getOpsxBulkArchiveCommandTemplate: 'acce46cf910881fe7b7da3ce6afd4bab36bc8b38ad08b534ec6ec873dfed3a23',
  getOpsxVerifyCommandTemplate: '7fd8cacf5e17c106223e3f4ba4cfa018aacb41d13e9ca98a25ffd4634539e758',
  getOpsxProposeSkillTemplate: '127c12f0eef30ed8fcc9aa946b71479e8065d01db99fe240e3840bfb80727071',
  getOpsxProposeCommandTemplate: '5a22aa5bbdfb051541cf6ed983e7e251a98dc3468e6e6c91717d8136d560f9d3',
  getFeedbackSkillTemplate: 'dabeb5e825b9349abc8156c3e7b8608f27987912a6d9bf47ef29addde6138133',
  getUpdateChangeSkillTemplate: 'd97c9eda49b39b79d4a19cfa6ee797fe16f0121e446d15d118683d3e6287484c',
  getOpsxUpdateCommandTemplate: '406c3e49c22c6b38906177f072715d0f78d2215d6bb49e2a23bc2df6528d39a4',
};

const EXPECTED_GENERATED_SKILL_CONTENT_HASHES: Record<string, string> = {
  'openspec-commit': 'f246761c3af59cb0e48b7adbc0c3c10d8d941af56f5b6e659274f1979a933680',
  'openspec-code-review': 'c122695a155657316a4cde0d7ee686c912116e9b22f5b415e1983ba41cfadf4b',
  'openspec-coding-plan': '1ef6aa194a00a1a17bd9071732bca283062b5993dd21eddc483292e57be5c1fb',
  'openspec-explore': 'f5d20351c41edac96f9cbae8393bc90cabf39ca6a92aa9feafb9b3476feca151',
  'openspec-new-change': 'a36dfe3d47b91823a88c73ddb7e22c6ff217c089f1faf98b53d5a23e0cfbdcc8',
  'openspec-continue-change': '9e537ee85999762d5148f8130dc3216437dc631701f2c629dd60d4908c15c44f',
  'openspec-apply-change': '97feeef56b7fd4dc345337743e7ecd5d3b4c00401b95ed926b89db8d04b99b72',
  'openspec-ff-change': 'cbdb88b341731db4fddabeb3814310d326c6bc7024022427fce9c8d558216a2f',
  'openspec-sync-specs': '3082ef8afeb466a40b2484e3415d88b1a31a991bef2d8fac1a8760a816587cf6',
  'openspec-archive-change': '0fe70057f9b7267641e720e309d40da8423a2f90be2a0d90719f787b36fae9e1',
  'openspec-bulk-archive-change': 'b1ac7181ec69cd930f5a584a584380f59e25109494647b5ba2bbd5c4425fcdbe',
  'openspec-verify-change': '7c1206f2d266ff9a4aa72492f8ddd885900ff1df4e4f3ba417ceef4b739547d9',
  'openspec-onboard': '39abfc4a29c7a78b8060f64f751de5612be66582be67b0a59798595c313633c0',
  'openspec-propose': 'f2e0ad43839e677ed63811d02df389c8b81f51f29548a54be81896d5e33d0449',
  'openspec-update-change': 'b7a8d89c6ab6095e865b69a2a0b086336cf9877e1304df0febeb57f5cc2dca40',
  'openspec': 'c33f27ca4be9dc88d94db4afa7d05a72ec84aeb8174c7acc4e273bc41634fe48',
};

// Intentionally excludes getFeedbackSkillTemplate: this list only models templates
// deployed via generateSkillContent, while feedback is covered in function payload parity.
const GENERATED_SKILL_FACTORIES: Array<[string, () => SkillTemplate]> = [
  ['openspec-coding-plan', getCodingPlanSkillTemplate],
  ['openspec-code-review', getCodeReviewSkillTemplate],
  ['openspec-commit', getCommitSkillTemplate],
  ['openspec-explore', getExploreSkillTemplate],
  ['openspec-new-change', getNewChangeSkillTemplate],
  ['openspec-continue-change', getContinueChangeSkillTemplate],
  ['openspec-apply-change', getApplyChangeSkillTemplate],
  ['openspec-ff-change', getFfChangeSkillTemplate],
  ['openspec-sync-specs', getSyncSpecsSkillTemplate],
  ['openspec-archive-change', getArchiveChangeSkillTemplate],
  ['openspec-bulk-archive-change', getBulkArchiveChangeSkillTemplate],
  ['openspec-verify-change', getVerifyChangeSkillTemplate],
  ['openspec-onboard', getOnboardSkillTemplate],
  ['openspec-propose', getOpsxProposeSkillTemplate],
  ['openspec-update-change', getUpdateChangeSkillTemplate],
  ['openspec', getRouterSkillTemplate],
];

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`);

    return `{${entries.join(',')}}`;
  }

  return JSON.stringify(value);
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

describe('update-change implementation task reconciliation', () => {
  it.each([
    ['skill', getUpdateChangeSkillTemplate().instructions],
    ['command', getOpsxUpdateCommandTemplate().content],
  ])('teaches the %s to trace, revise, and reopen affected tasks', (_surface, text) => {
    const [reconciliation, handoff] = text.split('5. **Confirm and apply, one artifact at a time**');

    expect(reconciliation).toContain('inspect the affected code entry points in the implementation checkout and the tests that exercise them');
    expect(reconciliation).toContain('State the concrete code or test change each task calls for');
    expect(reconciliation).toContain('Add a new unchecked task to an existing tracking file when no task covers the work');
    expect(reconciliation).toContain('reopen it by changing `- [x]` to `- [ ]` in the same revision');
    expect(reconciliation).toContain('for unrelated tasks and wording-only edits');
    expect(handoff).toContain('Clear a completed task\'s checkbox only with the confirmed edit to that task');
    expect(handoff).toContain('rerun the apply instructions to check that added or reopened tasks are pending');
  });
});

it('hands off planning versions across the four workflow skills', () => {
  expect(getOpsxProposeSkillTemplate().instructions).toContain('openspec change-version spec');
  expect(getUpdateChangeSkillTemplate().instructions).toContain('openspec change-version spec');
  expect(getCodingPlanSkillTemplate().instructions).toContain('openspec change-version plan');
  const apply = getApplyChangeSkillTemplate().instructions;
  expect(apply.indexOf('If `blockedByPlan` is true')).toBeGreaterThan(0);
  expect(apply.indexOf('If `blockedByPlan` is true')).toBeLessThan(apply.indexOf('**Read context files**'));
  expect(apply).toContain('returned `sourcePath` and `line`');
});

it.each([
  ['skill', getCodingPlanSkillTemplate().instructions, getApplyChangeSkillTemplate().instructions],
  ['command', getOpsxCodingPlanCommandTemplate().content, getOpsxApplyCommandTemplate().content],
])('keeps Plan Items and tracked tasks separate in the Apply %s', (_surface, plan, apply) => {
  expect(plan).toContain('`plans/implementation-plan.md`');
  const layout = plan.split('## Plan Document Layout\n')[1];
  expect(layout).toContain('**Spec version:**');
  expect(layout).toContain('## Architecture Decisions');
  expect(layout).toContain('## Global Constraints');
  expect(layout).toContain('## Review Focus');
  expect(layout).toContain('### Plan Item P1:');
  expect(layout).toContain('**Tracked tasks:**');
  expect(layout).toContain('**Execution:** <Main agent or Subagent>');
  expect(layout).toContain('**Depends on:**');
  expect(layout).toContain('**Responsibilities and cohesion:**');
  expect(layout).toContain('**Key types:**');
  expect(layout).toContain('**Interfaces:**');
  expect(layout).toContain('**Done when:**');
  expect(layout).toContain('**Step 1:');
  expect(apply).toContain('Follow Plan Item dependencies');
  expect(apply).toContain('Dispatch ready `Subagent` items concurrently when their resolved write paths are disjoint');
  expect(apply).toContain('planned responsibility boundaries and key types when specified');
  expect(apply).toContain('Once all mapped Plan Items are integrated and their required checks pass');
  expect(apply).toContain('The Main agent marks the tracked task complete');
});

it('routes code review to the Plan Item workflow with read-only reviewers', () => {
  const review = getCodeReviewSkillTemplate().instructions;
  expect(getOpsxCodeReviewCommandTemplate().content).toBe(review);
  expect(getRouterSkillTemplate().instructions).toContain('`/opsx:code-review`');
  expect(getApplyChangeSkillTemplate().instructions).toContain('`/opsx:code-review <name>`');
  expect(review).toContain('`plans/implementation-plan.md`');
  expect(review).toContain('one fresh, read-only review Subagent per Plan Item');
  expect(review).toContain('**Spec completion.**');
  expect(review).toContain('**Code quality.**');
  expect(review).toContain('**Performance, concurrency, and resources.**');
  expect(review).toContain('Review unassigned changes');
  expect(review).toContain('Create `<changeRoot>/code-review.md`');
  expect(review).toContain('one finding per root cause');
});

describe('skill templates split parity', () => {
  it('preserves all template function payloads exactly', () => {
    const functionFactories: Record<string, () => unknown> = {
      getCodingPlanSkillTemplate,
      getOpsxCodingPlanCommandTemplate,
      getCodeReviewSkillTemplate,
      getCommitSkillTemplate,
      getOpsxCodeReviewCommandTemplate,
      getExploreSkillTemplate,
      getNewChangeSkillTemplate,
      getContinueChangeSkillTemplate,
      getApplyChangeSkillTemplate,
      getFfChangeSkillTemplate,
      getSyncSpecsSkillTemplate,
      getOnboardSkillTemplate,
      getOpsxExploreCommandTemplate,
      getOpsxNewCommandTemplate,
      getOpsxContinueCommandTemplate,
      getOpsxApplyCommandTemplate,
      getOpsxFfCommandTemplate,
      getArchiveChangeSkillTemplate,
      getBulkArchiveChangeSkillTemplate,
      getOpsxSyncCommandTemplate,
      getVerifyChangeSkillTemplate,
      getOpsxArchiveCommandTemplate,
      getOpsxOnboardCommandTemplate,
      getOpsxBulkArchiveCommandTemplate,
      getOpsxVerifyCommandTemplate,
      getOpsxProposeSkillTemplate,
      getOpsxProposeCommandTemplate,
      getFeedbackSkillTemplate,
      getUpdateChangeSkillTemplate,
      getOpsxUpdateCommandTemplate,
    };

    const actualHashes = Object.fromEntries(
      Object.entries(functionFactories).map(([name, fn]) => [name, hash(stableStringify(fn()))])
    );

    expect(actualHashes).toEqual(EXPECTED_FUNCTION_HASHES);
  });

  it('preserves generated skill file content exactly', () => {
    const actualHashes = Object.fromEntries(
      GENERATED_SKILL_FACTORIES.map(([dirName, createTemplate]) => [
        dirName,
        // SKILL.md records a digest of the skill's references, so this covers them too.
        hash(generateSkillFiles(createTemplate(), 'PARITY-BASELINE').get('SKILL.md')!),
      ])
    );

    expect(actualHashes).toEqual(EXPECTED_GENERATED_SKILL_CONTENT_HASHES);
  });

  // The assertion above only compares the skills this file already lists, so a
  // workflow added to getSkillTemplates() but never pinned here would ship with
  // no golden hash and nothing would fail. Pin the registry itself.
  it('pins every skill the production registry deploys', () => {
    const pinned = GENERATED_SKILL_FACTORIES.map(([dirName]) => dirName).sort();
    const deployed = getSkillTemplates().map(({ dirName }) => dirName).sort();

    expect(pinned, 'add the new skill to GENERATED_SKILL_FACTORIES and EXPECTED_GENERATED_SKILL_CONTENT_HASHES').toEqual(deployed);
  });

  // Iterating the production registries (not a local list) means a newly
  // added workflow is covered automatically; the full-constant containment
  // check fails if any template's interpolation drifts.
  it('teaches store selection in every deployed skill template', () => {
    // The router only reads, and names `--store` on the commands it runs.
    for (const { template, dirName } of getSkillTemplates().filter(({ workflowId }) => workflowId !== 'router')) {
      const content = generateSkillContent(template, 'PARITY-BASELINE');
      expect(content, dirName).toContain(STORE_SELECTION_GUIDANCE);
    }
  });

  // Auto-approve the OpenSpec CLI: every generated skill carries
  // `allowed-tools: Bash(openspec:*)` so agents that honor it stop prompting
  // on each `openspec` call. Iterating the registry covers new skills too.
  it('pre-approves the openspec CLI via allowed-tools in every deployed skill', () => {
    for (const { template, dirName } of getSkillTemplates()) {
      const content = generateSkillContent(template, 'PARITY-BASELINE');
      expect(content, dirName).toContain('allowed-tools: Bash(openspec:*)');
    }
  });

  // Guidance that tells an agent to run `openspec archive` has to pass
  // --yes: the agent cannot answer the confirmation prompts from a tool
  // call, so the bare command aborts (#1479). A golden hash proves the
  // generated file matches its source, never that the source is right, so
  // pin the flag itself.
  it('passes --yes wherever it tells an agent to run openspec archive (#1479)', () => {
    // Sweep the whole corpus, not just the one template that has such an
    // invocation today: the point is to catch the next one.
    const corpus: Array<[string, string]> = getSkillTemplates().map(
      ({ dirName, template }) => [dirName, template.instructions] as [string, string]
    );

    // Only runnable invocations count: prose that merely names the command
    // ("same rule as `openspec archive`") has nothing to confirm, and it is
    // always mid-sentence, so requiring the command to open the line
    // separates the two. Everything a runnable line may legitimately carry in
    // front of the command is allowed, because each of these hid an
    // invocation from an earlier, stricter version of this check: indentation,
    // a list marker, a shell prompt, and a global flag between `openspec` and
    // `archive`. Tokenised rather than pattern-matched - the regex this
    // replaces needed nested quantifiers to accept the flags, which is a ReDoS
    // shape even in a test.
    function archiveInvocations(text: string): string[] {
      return text.split('\n').filter((line) => {
        const bare = line
          .trimStart()
          .replace(/^(?:[-*+]|\d+\.)[ \t]+/, '')
          .replace(/^\$[ \t]+/, '');
        const tokens = bare.split(/\s+/).filter(Boolean);
        if (tokens[0] !== 'openspec') return false;
        const archiveAt = tokens.indexOf('archive');
        if (archiveAt < 1) return false;
        // Anything between `openspec` and `archive` has to be a global flag or
        // one's value, or this is a different subcommand that merely mentions
        // the word (`openspec list archive`).
        return tokens
          .slice(1, archiveAt)
          .every((token, i, before) => token.startsWith('-') || !!before[i - 1]?.startsWith('-'));
      });
    }

    let total = 0;
    for (const [id, text] of corpus) {
      const invocations = archiveInvocations(text);
      total += invocations.length;
      for (const invocation of invocations) {
        expect(invocation.trim(), id).toContain('--yes');
      }
    }

    // No template runs `openspec archive`: skills archive through the archive
    // workflow. Check the sweep on a sample so it can't pass vacuously.
    expect(total).toBe(0);
    expect(archiveInvocations('  - $ openspec --no-color archive "x"')).toHaveLength(1);
  });
});

describe('workflow guidance matches the packaged templates (#1138)', () => {
  // Onboard drafts each artifact in the conversation and then saves what it
  // drafted, so a preview missing the template's title writes an untitled file
  // no matter what the template says.
  it('shows every artifact title in the onboarding walkthrough', () => {
    const titles = specDrivenTitles();
    const text = getOnboardSkillTemplate().instructions;

    for (const artifactId of ['proposal', 'specs', 'design', 'tasks']) {
      expect(text, artifactId).toContain(`\n${titles[artifactId]}\n`);
    }
  });
});
