---
name: openspec-apply-change
description: Implement tasks from an OpenSpec change. Use when the user wants to start implementing, continue implementation, or work through tasks. Also use when the user says "openspec apply", "opsx apply", or "openspec implement".
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Requires openspec CLI.
metadata:
  author: openspec
  version: "1.0"
  references: "ac4d4e791ca9"
  scripts: "3ef87bb4700f"
---

Implement tasks from an OpenSpec change.

**Store selection:** If the user names a store (a store is a standalone OpenSpec repo registered on this machine) or the work lives in one, run `openspec store list --json` to discover registered store ids, then pass `--store <id>` on the commands that read or write specs and changes (`new change`, `change-version`, `status`, `instructions`, `lifecycle actions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`, `schemas`, `view`). Once selected, treat `--store <id>` as sticky for the rest of the workflow. Every unscoped example of those commands below is shorthand: before running it, append the flag. For example, run `openspec status --change "<name>" --json --store "<id>"`, not the unscoped form shown below. Other commands do not take the flag. Hints printed by commands already carry the flag; keep it on follow-ups. Without a store, commands act on the nearest local `openspec/` root.

**Project check:** These steps expect a project that already uses OpenSpec. Before the first step that writes anything (`new change`, `archive`, `sync specs`, or authoring an artifact file), confirm the project has a root: run `openspec list --json` (with `--store <id>` when a store is selected). Read the JSON even if the command exits non-zero.

Run OpenSpec commands from the original session working directory throughout the workflow. Keep that directory when Git commands or code inspection need another path. For artifacts, use the CLI's `changeRoot`, `planningHome.specsDir`, and `planningHome.archiveDir` when returned.

If an OpenSpec JSON error has `recovery: agent`, follow its `fix`, tell the user what you did, and retry the failed command. If recovery fails or requires permissions you don't have, stop and report the error. If `recovery: user`, stop and show the user the error and its fix.

If `root` is an object, continue. If `"root": null`, check the status before assuming the project is uninitialized. Commands such as `openspec new change` can create a root as a side effect.

If `"root": null` and a `status` error message starts with `Declared in` or `Invalid store declaration in` and names this project's `openspec/config.yaml` (or `config.yml`), the project uses OpenSpec but its declared store cannot be resolved. Stop before writing and show the user that error's `message` and `fix`. Do not follow the branches below.

Otherwise, with no root, what happens next depends on how this workflow was reached:

- **Auto-selected**: you chose this workflow yourself, without the user naming OpenSpec, naming this skill, or invoking this skill by name. Stop using OpenSpec and answer the request normally, as you would with no OpenSpec installed. Do not ask them to set anything up and do not mention OpenSpec setup.
- **Explicit OpenSpec request**: the user named OpenSpec, named this skill, or invoked this skill by name. Stop before writing and ask how to proceed: set this project up (`openspec init`), target a store they already have (`--store <id>`), or continue without OpenSpec for this request. Wait for their answer.

In both branches, never create the root as a side effect: do not run `openspec init` until the user asks for it, do not hand-create `openspec/` files, and do not let a command create it.

**Input**: Optionally specify a change name (e.g., `openspec-apply-change add-auth`). If omitted, check if it can be inferred from conversation context. If vague or ambiguous you MUST prompt for available changes.

**Steps**

1. **Select the change**

   If a name is provided, use it. Otherwise:
   - Infer from conversation context if the user mentioned a change
   - Auto-select if only one active change exists
   - If ambiguous, run `openspec list --json` to get available changes and ask the user to select one

   Always announce: "Using change: <name>" and how to override (e.g., `openspec-apply-change <other>`).

2. **Check status to understand the schema**
   ```bash
   openspec status --change "<name>" --json
   ```
   Parse the JSON to understand:
   - `schemaName`: The workflow being used (e.g., "spec-driven")
   - `planningHome`, `changeRoot`, and `actionContext`: planning scope and edit constraints
   - Which artifact contains the tasks (typically "tasks" for spec-driven, check status for others)

3. **Get apply instructions**

   ```bash
   openspec instructions apply --change "<name>" --json
   ```

   This returns:
   - `contextFiles`: concrete schema artifact paths, plus all available plan documents under `contextFiles.plans`
   - `planningVersions` and `blockedByPlan` when the change uses versioned planning
   - Progress (total, complete, remaining)
   - Task list with status, source path, and source line
   - Dynamic instruction based on current state
   - Optional `context`: current required project instruction input from the selected root
   - Optional `operationGuidance`: current advisory guidance for apply
   - `missingArtifacts` (when present): required artifact ids with no output
   - Optional `lifecycle` (`before`, `completed`, `handling`) or `lifecycleError`: project lifecycle actions for this run. Older CLIs omit both. When both are absent, skip every lifecycle step below.

   **Handle states:**
   - If `blockedByPlan` is true: report the CLI reason, recommend `openspec-coding-plan <name>`, and stop before reading implementation tasks as work to execute. Skip lifecycle actions and edits.
   - If `state: "blocked"`: show the message and pause implementation. Skip lifecycle actions.
     - If `missingArtifacts` is non-empty: show the missing artifacts and the recovery step from the CLI’s `instruction` field. Keep the selected store on any follow-up command.
     - Otherwise, follow the CLI instruction to create or repair the schema-configured tracking file from existing planning artifacts. Do not assume another artifact is ready or start implementation while blocked.
   - If `state: "all_done"`: report that all tracked tasks are complete. With a current implementation plan, suggest `openspec-code-review <name>` if available. Otherwise, suggest reviewing the completed work before archiving. Skip `lifecycle.before`. If `lifecycle.completed` is present, read every `contextFiles` path first, then handle it following `lifecycle.handling`. If `lifecycleError` is present, report it and finish.
   - Otherwise: proceed to implementation

   Treat `context` as a required prompt-level input. Read and consider it, and
   apply relevant project facts, conventions, and constraints while implementing.
   Treat `operationGuidance` as optional additive advice. Read and consider every
   entry, and follow entries that are applicable and compatible with the built-in
   workflow.

   Keep both fields separate from CLI-returned state, missing artifacts, tasks,
   progress, `contextFiles`, and the built-in `instruction`. They are not
   evidence of task completion, do not replace the built-in instruction, and do
   not permit bypassing a blocked state. If context conflicts with the built-in
   instruction, an explicit user choice, or a CLI-controlled value, report the
   conflict and preserve the controlling value. If guidance is inapplicable or
   conflicts with those controlling inputs, do not follow it and explain why.
   These are prompt-level behavior contracts, not enforceable checks.

4. **Read context files**

   Read every file path listed under `contextFiles` from the apply instructions output.
   The files depend on the schema being used:
   - **spec-driven**: proposal, specs, design, tasks, and the documents listed under `plans`
   - Other schemas: follow the contextFiles from CLI output

   Use `plans/implementation-plan.md` as the implementation plan for the current revision when present. Treat prior versions as background. Match each Plan Item ID (such as `P1`) to the schema-tracked task references in its `Tracked tasks` field and to the requirements in `Scenarios`. Confirm that every pending tracked task is mapped and every Plan Item dependency resolves. If the plan and tracked work disagree, report the gap and hand off to `openspec-coding-plan <name>`. For a schema without task tracking, confirm scope against the mapped artifacts. For an earlier plan using task or step headings, use its IDs and task mappings, and execute items without an explicit Subagent role as Main agent work.

   Do not copy `context` or `operationGuidance` verbatim into implementation
   files or planning artifacts unless the user separately asks for that content.

   When ready to implement, once per start or resume and before any edits:
   - If `lifecycleError` is present: report its `issues` and `fix`, and stop before editing anything.
   - Identify the languages you will edit from the user's instruction, the plan, and the affected source or test files. Use the bundled [language guide loader](scripts/attach-code-quality.mjs) to add only those guides to the apply response. It accepts one argument per language, such as `java`, `python`, `typescript`, or `javascript`.

     ```bash
     openspec instructions apply --change "<name>" --json | node "<absolute skill directory>/scripts/attach-code-quality.mjs" java typescript
     ```

     Use the directory containing the active `SKILL.md`, and substitute the languages for this change. Carry over the selected store and any schema override. If the latest response is blocked or all done, handle that state as in Step 3. Use the lifecycle actions from Step 3 only.

     Read every path in the enriched `contextFiles.codeQuality` before editing code and use those rules alongside the project rules and the change's implementation design. Use the project rules for any `unsupportedCodeQualityLanguages`. If the loader reports an unreadable guide, surface the error before editing that language. If a later task introduces another language, load and read its guide before editing it.
   - If `lifecycle.before` is present: handle it following `lifecycle.handling`.

5. **Show current progress**

   Display:
   - Schema being used
   - Progress: "N/M tracked tasks complete"
   - Ready Plan Items and their mapped tracked tasks
   - Dynamic instruction from CLI

6. **Execute Plan Items and update tracked tasks**

   **Select work.** Act as the Main agent for scheduling and integration. Follow Plan Item dependencies and execute each item's numbered steps in order. A prerequisite is satisfied after its changes are integrated and its checks pass. This can happen while a linked tracked task is still open. On resume, inspect the current code and rerun the relevant checks to identify verified work. If no remaining item is ready, report the unmet prerequisites. When there is no implementation plan, follow the CLI's pending tasks or the schema's apply instruction and verify each task's required behavior before checking it off.

   **Run independent work in parallel.** Refresh the CLI state before dispatch. The Main agent executes items marked `Main agent`. Dispatch ready `Subagent` items concurrently when their resolved write paths are disjoint from each other and from other active work, including tests, fixtures, and generated files. Shared contracts must already be agreed and available in the workers' baseline. Give each worker an isolated checkout or equivalent write isolation. Serialize items whose paths or contracts overlap or are uncertain. If delegation or safe isolation is unavailable, the Main agent executes those items sequentially.

   **Assign and verify each item.** Report the Plan Item ID and its mapped tracked task references separately. Give a Subagent the item ID, its write scope, agreed interfaces, planned responsibility boundaries and key types when specified, relevant spec scenarios and language rules, and verification commands. A Subagent implements and verifies its assigned item and reports the actual files changed, check results, and blockers. The Main agent owns shared contracts, lifecycle actions, integration, and any writes to planning files, version metadata, or tracked task checkboxes. If a change would exceed the agreed scope, pause the affected item and reconcile it before integrating.

   **Integrate and record progress.** Rerun the apply instructions before launching or integrating work and reconcile the current tracked task mappings. Follow the state checks in Step 3. If Apply is blocked, stop scheduling and integrating work and report the CLI reason. Review actual diffs against the write scope and any planned responsibility boundaries and type invariants. Preserve existing user changes and integrate one result at a time. Run the item's verification in the implementation checkout and any integrated checks it triggers.

   Once all mapped Plan Items are integrated and their required checks pass, refresh the apply instructions. If Apply is blocked, defer the checkbox update. Confirm the current task description at its returned `sourcePath` and `line`. The Main agent marks the tracked task complete there: `- [ ]` → `- [x]`. A tracked task stays open while any linked item or required check is pending. After updating a checkbox, confirm with the CLI that the task is done and progress changed.

   Ignore `lifecycle` and `lifecycleError` on these reruns. Lifecycle actions come only from the Step 3 read.

   **Pause if:**
   - Task is unclear → ask for clarification
   - Implementation reveals a design issue → suggest updating artifacts
   - A task needs work beyond what the spec and tasks describe, or you are tempted to drop, narrow, defer, or accept exceptions to specified behavior to make it fit → surface the added scope and ask; do not absorb it silently
   - Error or blocker encountered → report and wait for guidance
   - User interrupts

7. **On completion or pause, show status**

   Display:
   - Plan Items verified this session and tracked tasks completed
   - Overall progress: "N/M tracked tasks complete"
   - If all done (the latest apply response has `state: "all_done"` on tracked schemas, or implementation finished without pausing on schemas without task tracking): report completion. With a current implementation plan, suggest `openspec-code-review <name>` if available. Otherwise, suggest reviewing the completed work before archiving. Then, if `lifecycle.completed` from Step 3 is present, handle it once following `lifecycle.handling`. If `lifecycleError` is present, report it and finish.
   - If paused: explain why and wait for guidance. Do not handle `lifecycle.completed`.

**Output During Implementation**

```
## Implementing: <change-name> (schema: <schema-name>)

Plan Item P1 · Subagent · Tracked task tasks.md#1.1
Plan Item P2 · Subagent · Tracked task tasks.md#1.1
✓ P1 verified and integrated
✓ P2 verified and integrated
✓ Tracked task tasks.md#1.1 complete
```

**Output On Completion**

```
## Implementation Complete

**Change:** <change-name>
**Schema:** <schema-name>
**Progress:** 7/7 tracked tasks complete ✓

### Completed This Session
- [x] Task 1
- [x] Task 2
...

All tracked tasks are complete. Review with `openspec-code-review <name>` before archiving.
```

**Output On Pause (Issue Encountered)**

```
## Implementation Paused

**Change:** <change-name>
**Schema:** <schema-name>
**Progress:** 4/7 tracked tasks complete

### Issue Encountered
<description of the issue>

**Options:**
1. <option 1>
2. <option 2>
3. Other approach

What would you like to do?
```

**Guardrails**
- Keep going through tasks until done or blocked
- Always read context files before starting (from the apply instructions output)
- If task is ambiguous, pause and ask before implementing
- If implementation reveals issues, pause and suggest artifact updates
- Keep code changes minimal and scoped to each task
- Record completion in the schema-tracked task checkboxes after the linked work and verification pass
- Pause on errors, blockers, or unclear requirements - don't guess
- When a task needs work beyond what the spec describes, surface the added scope and pause - never silently narrow, defer, or simplify away specified behavior
- Only mark a task `- [x]` when its specified behavior is fully implemented, not when it is partially done or deferred
- Read the paths supplied by the CLI and identify the current implementation plan within that context
- Use each task's sourcePath and line to update its exact checkbox
- Do not use context or operation guidance as proof that a task is complete
- Apply relevant project context; report conflicts with controlling workflow inputs
- Consider every guidance entry; explain any inapplicable or conflicting advice
- Do not copy runtime context or operation guidance into implementation files or planning artifacts
- Preserve CLI-controlled blocked/ready/all-done behavior and completion criteria
- Take lifecycle actions only from the Step 3 read, never from `openspec lifecycle actions`
- Handle `lifecycle.before` once before edits and `lifecycle.completed` once when Apply finishes implementing (`state: "all_done"` on tracked schemas, or after finishing without pausing on schemas without task tracking), never when blocked or paused
- What an action does, including pausing for input, comes from its own `instructions`

**Fluid Workflow Integration**

This skill supports the "actions on a change" model:

- **Can be invoked anytime**: Before all artifacts are done (if tasks exist), after partial implementation, interleaved with other actions
- **Allows artifact updates**: If implementation reveals design issues, suggest updating artifacts - not phase-locked, work fluidly
