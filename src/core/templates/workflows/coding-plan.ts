import type { CommandTemplate, SkillTemplate } from '../types.js';
import { PROJECT_ROOT_GUARD } from './project-root.js';
import { STORE_SELECTION_GUIDANCE } from './store-selection.js';

const CODING_PLAN = `Turn an existing change into a code-grounded implementation plan. Write planning documents in the selected change. Leave implementation and task completion to Apply.

${STORE_SELECTION_GUIDANCE}

${PROJECT_ROOT_GUARD}

1. **Resolve the change and the implementation checkout.** Use the named active change, or select one from \`openspec list --json\` if ambiguous. Run \`openspec status --change "<name>" --json\`. Use its \`changeRoot\` and \`actionContext\` for document and code paths. Resolve the implementation checkout before researching code. Save \`planningVersions.specVersion\` from this read, or \`0\` for an unversioned change.
2. **Read the planning inputs.** Read the existing artifacts from status, relevant main specs, and \`openspec instructions apply --change "<name>" --json\` for tracked tasks and their source paths. An out-of-date coding plan is expected at this step. Finish missing required planning artifacts before writing the plan, respecting schema rules about conditional artifacts. Read repository instructions, affected code paths, tests, and verification configuration in the implementation checkout. Return unresolved behavior or design decisions to planning.
3. **Write \`plans/implementation-design.md\` under \`changeRoot\`.** Trace the current call and data flow through concrete source files and symbols. Map each changed rule to its owner, model, layer, and interfaces. Record reuse, dependency direction, compatibility, and relevant state, failure, and transaction boundaries. Cite the repository rules and existing patterns that constrain the design. Scale the detail to the affected boundaries.
4. **Write \`plans/coding-plan.md\`.** Include the exact change, captured spec version, code baseline, and a link to the implementation design. For each ordered coding task, record linked OpenSpec task IDs and Requirement/Scenario names, write scope, concrete edits, dependencies, interfaces, and verification commands with expected outcomes. Include end-to-end checks for affected boundaries. Keep \`tasks.md\` or the schema's tracked files as the progress record and preserve their checkbox state.
5. **Check both documents.** Confirm requirement and scenario coverage, dependency order, file ownership, and testability. Write both files inside the resolved change root and preserve unrelated user edits. If the planning inputs change during this work, reconcile the affected parts before recording a version.
6. **Record the plan version only after both files are complete.** Run \`openspec change-version plan --change "<name>" --expected-spec-version <captured-version> --json\`, carrying the selected store. Use the version captured in step 1. If the command reports a different spec version, refresh the plan against the current artifacts before retrying. Report the two documents, the recorded versions, and any remaining questions. Hand off to \`/opsx:apply <name>\` when the plan is ready.`;

export function getCodingPlanSkillTemplate(): SkillTemplate {
  return {
    name: 'openspec-coding-plan',
    description: 'Analyze the implementation checkout and write an OpenSpec implementation design and coding plan for an active change. Use before applying a new or revised specification.',
    instructions: CODING_PLAN,
  };
}

export function getOpsxCodingPlanCommandTemplate(): CommandTemplate {
  return {
    name: 'OPSX: Coding Plan',
    description: 'Write the implementation design and coding plan for an active change',
    category: 'Workflow',
    tags: ['workflow', 'artifacts', 'planning'],
    content: CODING_PLAN,
  };
}
