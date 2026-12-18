---
name: openspec-coding-plan
description: Analyze the implementation checkout and write an OpenSpec implementation design and coding plan for an active change. Use before applying a new or revised specification.
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Requires openspec CLI.
metadata:
  author: openspec
  version: "1.0"
---

Turn an existing change into a code-grounded implementation plan. Write planning documents in the selected change. Leave implementation and task completion to Apply.

**Store selection:** If the user names a store (a store is a standalone OpenSpec repo registered on this machine) or the work lives in one, run `openspec store list --json` to discover registered store ids, then pass `--store <id>` on the commands that read or write specs and changes (`new change`, `change-version`, `status`, `instructions`, `lifecycle actions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`, `schemas`, `view`). Once selected, treat `--store <id>` as sticky for the rest of the workflow. Every unscoped example of those commands below is shorthand: before running it, append the flag. For example, run `openspec status --change "<name>" --json --store "<id>"`, not the unscoped form shown below. Other commands do not take the flag. Hints printed by commands already carry the flag; keep it on follow-ups. Without a store, commands act on the nearest local `openspec/` root.

**Project check:** These steps expect a project that already uses OpenSpec. Before the first step that writes anything (`new change`, `archive`, `sync specs`, or authoring an artifact file), confirm the project has a root: run `openspec list --json` (with `--store <id>` when a store is selected). Read the JSON even if the command exits non-zero.

If an OpenSpec JSON error has `recovery: agent`, follow its `fix`, tell the user what you did, and retry the failed command. If recovery fails or requires permissions you don't have, stop and report the error. If `recovery: user`, stop and show the user the error and its fix.

If `root` is an object, continue. If `"root": null`, check the status before assuming the project is uninitialized. Commands such as `openspec new change` can create a root as a side effect.

If `"root": null` and a `status` error message starts with `Declared in` or `Invalid store declaration in` and names this project's `openspec/config.yaml` (or `config.yml`), the project uses OpenSpec but its declared store cannot be resolved. Stop before writing and show the user that error's `message` and `fix`. Do not follow the branches below.

Otherwise, with no root, what happens next depends on how this workflow was reached:

- **Auto-selected**: you chose this workflow yourself, without the user naming OpenSpec, naming this skill, or invoking this skill by name. Stop using OpenSpec and answer the request normally, as you would with no OpenSpec installed. Do not ask them to set anything up and do not mention OpenSpec setup.
- **Explicit OpenSpec request**: the user named OpenSpec, named this skill, or invoked this skill by name. Stop before writing and ask how to proceed: set this project up (`openspec init`), target a store they already have (`--store <id>`), or continue without OpenSpec for this request. Wait for their answer.

In both branches, never create the root as a side effect: do not run `openspec init` until the user asks for it, do not hand-create `openspec/` files, and do not let a command create it.

1. **Resolve the change and the implementation checkout.** Use the named active change, or select one from `openspec list --json` if ambiguous. Run `openspec status --change "<name>" --json`. Use its `changeRoot` and `actionContext` for document and code paths. Resolve the implementation checkout before researching code. Save `planningVersions.specVersion` from this read, or `0` for an unversioned change.
2. **Read the planning inputs.** Read the existing artifacts from status, relevant main specs, and `openspec instructions apply --change "<name>" --json` for tracked tasks and their source paths. An out-of-date coding plan is expected at this step. Finish missing required planning artifacts before writing the plan, respecting schema rules about conditional artifacts. Read repository instructions, affected code paths, tests, and verification configuration in the implementation checkout. Return unresolved behavior or design decisions to planning.
3. **Write `plans/implementation-design.md` under `changeRoot`.** Trace the current call and data flow through concrete source files and symbols. Map each changed rule to its owner, model, layer, and interfaces. Record reuse, dependency direction, compatibility, and relevant state, failure, and transaction boundaries. Cite the repository rules and existing patterns that constrain the design. Scale the detail to the affected boundaries.
4. **Write `plans/coding-plan.md`.** Include the exact change, captured spec version, code baseline, and a link to the implementation design. For each ordered coding task, record linked OpenSpec task IDs and Requirement/Scenario names, write scope, concrete edits, dependencies, interfaces, and verification commands with expected outcomes. Include end-to-end checks for affected boundaries. Keep `tasks.md` or the schema's tracked files as the progress record and preserve their checkbox state.
5. **Check both documents.** Confirm requirement and scenario coverage, dependency order, file ownership, and testability. Write both files inside the resolved change root and preserve unrelated user edits. If the planning inputs change during this work, reconcile the affected parts before recording a version.
6. **Record the plan version only after both files are complete.** Run `openspec change-version plan --change "<name>" --expected-spec-version <captured-version> --json`, carrying the selected store. Use the version captured in step 1. If the command reports a different spec version, refresh the plan against the current artifacts before retrying. Report the two documents, the recorded versions, and any remaining questions. Hand off to `openspec-apply-change <name>` when the plan is ready.
