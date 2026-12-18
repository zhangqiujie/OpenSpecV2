---
name: openspec-coding-plan
description: Analyze the implementation checkout and write a single OpenSpec implementation plan for an active change. Use before applying a new or revised specification.
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Requires openspec CLI.
metadata:
  author: openspec
  version: "1.0"
---

Turn an existing change into a single implementation plan grounded in the current code. Leave implementation and task completion to Apply.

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

1. **Resolve the change and the implementation checkout.** Use the named active change, or select one from `openspec list --json` if ambiguous. Run `openspec status --change "<name>" --json`. Use its `changeRoot` and `actionContext` for document and code paths. Resolve the implementation checkout before researching code. Save `planningVersions.specVersion` from this read, or `0` for an unversioned change.
2. **Read the planning inputs.** Read the existing artifacts from status, relevant main specs, and `openspec instructions apply --change "<name>" --json` for tracked tasks and their source paths. An out-of-date coding plan is expected at this step. Finish missing required planning artifacts before writing the plan, respecting schema rules about conditional artifacts. Read repository instructions, affected code paths, tests, and verification configuration in the implementation checkout. Return unresolved behavior or design decisions to planning.
3. **Write `plans/implementation-plan.md` under `changeRoot`.** Use the Plan Document Layout below, including `### Plan Item P1: Title` headings and distinct `Tracked tasks` and `Scenarios` fields. Replace the placeholders with information verified in the checkout. Preserve the section labels when the body uses another language.
   - In **Architecture Decisions**, trace one affected flow through the actual entry points, callers, and data owners. Name the intended owners and interfaces, which components to reuse, and relevant compatibility, validation, retry, transaction, and failure behavior. Tie decisions to the Plan Items that implement or verify them.
   - In **Global Constraints**, record the applicable repository and change rules. In **Review Focus**, list concrete boundary and failure cases with their expected behavior and the Plan Item that verifies each case.
   - Group work into Plan Items with independent, checkable outcomes. Give each a distinct ID such as `P1` and put only Plan Item IDs in `Depends on`. Map each Plan Item to the affected tracked tasks by path and identifier or exact task text. A Plan Item can map to multiple tracked tasks, and a tracked task can map to multiple Plan Items. Cite behavioral requirements in `Scenarios`. For a schema without task tracking, link the governing artifacts.
   - Set each Plan Item's `Execution` to exactly one of `Main agent` or `Subagent`. Assign shared contracts and integration to the Main agent. Assign bounded implementation and tests with a defined contract and exact write scope to a Subagent when they can be verified independently. A small change can stay in a single Main agent Plan Item.
   - In **Responsibilities and cohesion**, name the modules or symbols that own the affected rules and state. Describe the handoff between responsibilities touched by the item, such as orchestration, domain rules, and persistence. Keep rules, state, and operations that change together with their owner. Reuse that owner where possible and justify any new boundary by the distinct responsibility it serves.
   - In **Key types**, name the relevant existing or proposed types, where they live, whether they are reused, changed, or added, and the fields or invariants that matter to this item. Use `None` when no type needs to be called out. Record contracts other items consume or produce under **Interfaces**.
   - List every write path, including tests, fixtures, and generated files the Plan Item could change. Add a dependency when items share a write path or consume a contract that another item changes. Record interfaces, concrete numbered edits and assertions, verification commands, and expected results. For regressions, separate the test, expected baseline failure, fix, and passing verification. For integrated verification, list its prerequisite Plan Items and the tracked tasks it covers.
   When refreshing an older plan, carry over relevant decisions and preserve unrelated edits. Keep completion in the schema-tracked files.
4. **Check the plan.** Confirm that each pending tracked task maps to work, each Plan Item has an execution role, and every affected scenario has a check. Resolve shared names and signatures, missing or cyclic dependencies, and overlapping write paths before handoff. Resolve conflicting requirements through OpenSpec planning and reconcile any changes made to the planning inputs while writing the plan.
5. **Record the plan version.** After the implementation plan is complete, run `openspec change-version plan --change "<name>" --expected-spec-version <captured-version> --json`, carrying the selected store. Use the version captured in step 1. If the command reports a different spec version, refresh the plan against the current artifacts before retrying. Report the plan path, the recorded versions, and any remaining questions. Hand off to `openspec-apply-change <name>` when the plan is ready.

## Plan Document Layout

```markdown
# <Feature> Implementation Plan

> Execute via `openspec-apply-change <change>`. Apply records progress in the linked tracked tasks.

**Goal:** <observable result>

**Architecture:** <summary of the implementation approach>

**Tech Stack:** <relevant languages, frameworks, and test tooling>

**OpenSpec change:** <exact change name>

**OpenSpec inputs:** <links to the resolved proposal, design, specs, and tracked tasks>

**Code baseline:** <checkout and Git revision when available>

**Spec version:** <captured version, or 1 when registering an unversioned change>

## Architecture Decisions

<Current and target flow, rule and state owners, interfaces, and trade-offs>

## Global Constraints

<Project and change rules that govern every task>

## Review Focus

<Affected failure, boundary, and compatibility cases with expected results and checks>

## Execution Plan

### Plan Item P1: <bounded implementation outcome>

**Tracked tasks:** <tracking file and exact task text or stable IDs, such as tasks.md#1.1>

**Scenarios:** <relevant requirement and scenario names>

**Execution:** <Main agent or Subagent>

**Depends on:** <Plan Item IDs such as P1, or None>

**Files:**
- Write: <exact paths to add, edit, or remove, including tests and generated files>
- Verify: <test files or other checks to run>

**Responsibilities and cohesion:** <owning modules or symbols, their boundaries, and the rules, state, and operations that belong together>

**Key types:** <reused, changed, or new types with their owning paths and relevant fields or invariants, or None>

**Done when:** <observable result and how to verify it>

**Interfaces:**
- Consumes: <existing or prerequisite contracts>
- Produces: <contract or behavior this Plan Item delivers>

1. **Step 1: <next concrete action>**
   <exact edit or assertion>
2. **Step 2: <next concrete action>**
   <command and expected result for a verification action>
```
