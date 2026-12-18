import type { CommandTemplate, SkillTemplate } from '../types.js';
import { IMPLEMENTATION_PLAN_PATH } from '../../coding-plan.js';
import { PROJECT_ROOT_GUARD } from './project-root.js';
import { STORE_SELECTION_GUIDANCE } from './store-selection.js';

const DESCRIPTION = 'Review an OpenSpec change by Plan Item for spec coverage, code quality, and performance. Write a code-review.md report for an implemented or partially implemented change.';

const CODE_REVIEW = `Review the actual implementation diff against the current OpenSpec change. Subagents work read-only. The Main agent writes only the review report under the selected change root. Report recovery steps that require any other write.

${STORE_SELECTION_GUIDANCE}

${PROJECT_ROOT_GUARD}

1. **Resolve the change and plan.** Use the named or unambiguous active change. If several changes fit, list them with \`openspec list --json\` and ask which to review. Read \`openspec status --change "<name>" --json\` and \`openspec instructions apply --change "<name>" --json\`. Use \`changeRoot\`, \`planningHome\`, and \`actionContext\` to resolve the artifacts and the implementation checkout. Ignore Apply lifecycle actions. Load \`${IMPLEMENTATION_PLAN_PATH}\`, relevant planning artifacts, and the main and delta specs. If the implementation plan is missing or \`spec-version\` and \`plan-version\` differ, report the gap and recommend \`/opsx:coding-plan <name>\` before this review. A partially implemented change can be reviewed with a current plan.

2. **Scope the actual diff.** Use the plan's Code baseline or an explicitly supplied comparison base. Record the checkout, base, HEAD, and a snapshot of the tracked and relevant untracked changes, plan, and specs. Include change-related committed, staged, unstaged, and untracked work. Exclude this change's \`code-review.md\` from the implementation diff and snapshot. Resolve an ambiguous base or checkout before making coverage claims. Map changed paths, including renames and deletions, to Plan Item IDs using each item's \`Files\`, steps, and tracked-task and scenario references. When items share a file, assign the relevant symbols or hunks. Keep unassigned change-related edits for the Main agent to review. Report unrelated edits and any uncertain attribution. Read the affected repository instructions and the matching guides from the installed Apply skill's \`references/\` when available.

3. **Review each Plan Item.** Dispatch one fresh, read-only review Subagent per Plan Item when supported, in parallel within the available agent limit. Review the integrated snapshot regardless of the item's implementation execution role or dependency order. Give each reviewer the item ID, checkout and base, assigned diff and paths, relevant scenarios, tests, planned responsibility boundaries, key types, interfaces, and code rules. Reviewers may read neighboring callers and contracts for context and return boundary issues to the Main agent. If delegation is unavailable or a reviewer fails to return evidence, the Main agent covers that item and reports the review mode.

   - **Spec completion.** Trace each assigned Requirement and Scenario through its reachable entry point to the code and relevant test assertions. Check normal and failure paths and regressions affected by the diff. Use the current delta for modified behavior and the prior spec to identify behavior a removal should eliminate. Checkboxes are progress context. Distinguish missing behavior, missing verification evidence, and specs the CLI reports as intentionally skipped or the schema omits.
   - **Code quality.** Check rule and state ownership, separation of responsibilities, cohesion, type invariants, dependency direction, readability, and robustness of affected error paths. Check the quality of the changed tests and applicable repository and language rules. Tie findings to a concrete failure or maintenance cost.
   - **Performance, concurrency, and resources.** Inspect the paths where the change can affect latency, throughput, or resource use. Check thread safety, races, deadlocks, and contention around shared state. Look for unbounded fan-out, queues, caches, batches, and memory retention that can cause out-of-memory failures. Check resource cleanup, pool exhaustion, blocking I/O, repeated queries, and retry or backpressure behavior where relevant. Tie each concern to a reachable path and a triggering workload, input size, or concurrency pattern. Distinguish observed measurements, conclusions from code inspection, and checks that need more evidence.
   - **Return evidence.** List reviewed paths and scenarios with code and test evidence, applicable checks run or unavailable, and findings with severity, file and line, consequence, and a concrete fix. An item with no diff can still have a missing behavior or code already satisfying the scenario. Verify which applies.

4. **Review the integrated change.** Review shared contracts, callers, and behavior spanning multiple Plan Items. Check end-to-end performance and shared resources such as worker limits, connection pools, and aggregate memory use where affected. Reconcile all change-related diff hunks and affected spec scenarios against the item reports. Review unassigned changes and explain gaps or deviations. Run relevant Plan Item and integration checks that can run without modifying tracked files. Use existing targeted performance and concurrency checks where applicable. For measurements, record the command, workload, result, and comparison baseline when available. Confirm actual command results and recheck the plan version and review snapshot before reporting. Re-review affected scopes if the inputs changed during review.

5. **Write the review report.** Create \`<changeRoot>/code-review.md\` after checking the review snapshot. On re-review, update the existing report for the current snapshot, preserving manual notes. Include the base, HEAD, the plan and spec versions when available, and whether the review includes uncommitted changes. Keep one Findings list ordered by severity. Give each confirmed finding an ID, file and line, affected Plan Items and relevant scenarios, consequence, evidence, and proposed fix. Record one finding per root cause across all reviewers and review areas.

   Summarize each Plan Item's spec completion, code quality, and performance, concurrency, and resources coverage. Include cross-item checks, command results, and missing evidence, distinguishing checked, unverified, and inapplicable areas. Reference finding IDs from coverage and follow-up instead of repeating the explanation. For each fix, identify the tracked task or the proposed new or reopened task. Recommend \`/opsx:apply <name>\` for fixes covered by pending work and \`/opsx:update <name>\` for requirements that need to change. Return the report path and a short verdict in chat.`;

export function getCodeReviewSkillTemplate(): SkillTemplate {
  return {
    name: 'openspec-code-review',
    description: DESCRIPTION,
    instructions: CODE_REVIEW,
  };
}

export function getOpsxCodeReviewCommandTemplate(): CommandTemplate {
  return {
    name: 'OPSX: Code Review',
    description: DESCRIPTION,
    category: 'Workflow',
    tags: ['workflow', 'review'],
    content: CODE_REVIEW,
  };
}
