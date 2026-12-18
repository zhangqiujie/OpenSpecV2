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
  getCodeReviewSkillTemplate: '4f821197bb3b1a91e837905fd0a26321ee2197a8a93584cbd9d218d875f3cdb6',
  getOpsxCodeReviewCommandTemplate: 'f066bf92eddf00218d2fbe11a640355e4515dcbe71122bc053ade93abdbdd715',
  getCodingPlanSkillTemplate: 'ac3203cc49a25d9dd9b8c38b4e4dab2eea3f126aba2f59e455b1adb08fb1171a',
  getOpsxCodingPlanCommandTemplate: 'bf959cd38bd50a6c9a590ec8f35bf9633b18945fe80ceb099c60f3f3afd99bb1',
  getExploreSkillTemplate: 'f42441440f43d54ef0550bed3cf45ee20f5c87e57c8d9833e0b9f7113d8076d9',
  getNewChangeSkillTemplate: '8883c8223caf625d57f2ac213964c0b97217c906152a72c8f504829e8f457668',
  getContinueChangeSkillTemplate: 'f7dde3dbe2de2cafd57fe097f1cb9951f06607e0809fad3feebe40c3acd25937',
  getApplyChangeSkillTemplate: '29c19a2991c6a5fa0e28b2cd66c4717323ea324f4aeeedc76ff4d6a3e7bc9d6b',
  getFfChangeSkillTemplate: 'e1ed0a14f69e64db9618efb1470904ebf8e6838f01aafe056d4af9a2d65865cc',
  getSyncSpecsSkillTemplate: '5f5c57caf534800a852f82c43d72678d608eccecb06424e62a56e4e4f2ff5795',
  getOnboardSkillTemplate: '4e56133b1008a798e275ece84fcdb07b04279707a2c6310d1abb904cb3886605',
  getOpsxExploreCommandTemplate: 'f4307d1527f3d169c0983ef4a6e6d64a45d2bc2346baedf5bb8a1a0d52a40491',
  getOpsxNewCommandTemplate: '4460d0218eb68c3c850e09fcb22567d995f2e081517c10d845b1f49b44b25b0a',
  getOpsxContinueCommandTemplate: '18164aec799b4586d090c8ad9a91bb1f89ee70eefaaea1dc5df0a73c67169a6f',
  getOpsxApplyCommandTemplate: 'f45d5b146068d9fba09c2e942aaabc5fb119305d9e98e82f05946fa141414cea',
  getOpsxFfCommandTemplate: '360eba7c6e6e5378693dd4a239a9b095b3c93ba67967ea95575ff842497e88f1',
  getArchiveChangeSkillTemplate: 'aa24009865791b26d87f25dc4bec69b2132494a2f195c5db7d7bade7a314e343',
  getBulkArchiveChangeSkillTemplate: 'b9d2a36596f13f36c671eed0b6515ad77f04d8d6db61c7143205bc49469c0a2f',
  getOpsxSyncCommandTemplate: 'd0da3912d1e7faa729091d5c79cc3328ec80c12d91d5314318f7b9948744ed2f',
  getVerifyChangeSkillTemplate: 'a35db47e726fefb097b7d05a55cf2c26ea3b39b06889e20d2b27676d6c780b37',
  getOpsxArchiveCommandTemplate: '8c6e33fd35ea78f2fe5c00759bedaf7fd7f081c07c816b3b864c572bf4384378',
  getOpsxOnboardCommandTemplate: '97ee4a102b31b4b6210b8a93d7c0092adafbe1d0d6562e17289f8dad9b6ddf20',
  getOpsxBulkArchiveCommandTemplate: '11e640357f5a555ad5ef8c294d55a60fe8d760a296d87d33a67eb3434b569ec4',
  getOpsxVerifyCommandTemplate: '69ba15395824b3e3f5215377f3640f4934f1a4145d359bea19e843809d7f81b5',
  getOpsxProposeSkillTemplate: '95117751ad511dbe64b54538a4400ddc8c23a9a73a2b061b7258d1a813eb2d55',
  getOpsxProposeCommandTemplate: 'cd3f3acc6dd9600eac29c1e46d64d4177cab51a2019a605a0ef7c077e2800376',
  getFeedbackSkillTemplate: 'dabeb5e825b9349abc8156c3e7b8608f27987912a6d9bf47ef29addde6138133',
  getUpdateChangeSkillTemplate: 'fac778259cb6a0e2f2501083c210700cefd7dda4c78b192120f509a4b22cbc74',
  getOpsxUpdateCommandTemplate: '382398b3d59c42bac1b6060e4e82244343196a0d36299092e3dd2c4c91945ac5',
};

const EXPECTED_GENERATED_SKILL_CONTENT_HASHES: Record<string, string> = {
  'openspec-code-review': '91eb6ede4e90daf68c9ce76d10a7a0a1c7a6184deee39d560bd928528aea4708',
  'openspec-coding-plan': '7fa2e98aace1c16d8061bf27b1719dd5c5b38d06c57d95dbd0269010278ab790',
  'openspec-explore': '98e6acd1f6a6f121aa7383c30f8f8722307af4c5f23ce2bbe894b07a3fc83436',
  'openspec-new-change': '74de37b41e4e45bc8f9a6256763c23311de0fdf03393ec89c05aca004d1b7d18',
  'openspec-continue-change': 'a260a7bfcabd91f91a79a091c131972689a845262328cc5a9815fc27f05cdfc9',
  'openspec-apply-change': 'dd205bd940842ed7b663bc7519a967c3fb728050bd5af669e4809356c2ceb282',
  'openspec-ff-change': '7e2f8c6972975b3aed1083b142278d0c62bca87af6268707c36a8727f0113717',
  'openspec-sync-specs': '205534cd1f5fe39424ba0328d9c570a537e3091c0c994b9d60eebd4417a5f12d',
  'openspec-archive-change': 'a4a1e253470e9f4caab973cf2d55fbfe35ab6fc9760ae74be8936b6541c969bb',
  'openspec-bulk-archive-change': '037787d0baf868b58e2aa22f930cfc94efe3b3a7a122720dd45c7457a993c3e5',
  'openspec-verify-change': 'd85d05dccd11615eb6026ea1666150104d28a45bc7ea775894388f27fa22445c',
  'openspec-onboard': '38d3d49b1f7447edec89d009b7f22904569ec7d66c9a887b9e8e8db095ea7bfc',
  'openspec-propose': '6ac78250ed4d78617cd9d16dae9c01a86f6b7227aafb824adca03d2fcac2fc46',
  'openspec-update-change': 'fd3e3adc02d672d59d672370214a051014d5e4385349efdef566824deb6c6d64',
  'openspec': '4f983200d5ea1a34107d817b7c996cd3e4001ec7acdde3da5019baacdd080102',
};

// Intentionally excludes getFeedbackSkillTemplate: this list only models templates
// deployed via generateSkillContent, while feedback is covered in function payload parity.
const GENERATED_SKILL_FACTORIES: Array<[string, () => SkillTemplate]> = [
  ['openspec-coding-plan', getCodingPlanSkillTemplate],
  ['openspec-code-review', getCodeReviewSkillTemplate],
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
