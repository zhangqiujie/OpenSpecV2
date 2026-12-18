---
name: openspec-commit
description: Create a local Git commit for an OpenSpec change from the staged diff, with a Jira prefix when a valid key is available. Use when the user asks to commit an OpenSpec change locally.
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Requires openspec CLI.
metadata:
  author: openspec
  version: "1.0"
---

Create a local Git commit only when the user requests one.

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

1. **Resolve the change and checkout.** Run `git status --short` in the intended Git checkout. Use the change named by the user, confirmed in the conversation, or uniquely identified by the diff. Ask when the change or checkout is ambiguous. For an active change, run `openspec status --change "<name>" --json` and use the returned `changeRoot`. For an archived change, use the confirmed archive path from the archive result or resolve it in the selected planning home's archive. The planning home may be outside the Git checkout. Run Git writes only in the intended checkout.

2. **Resolve the optional Jira key.** Read the top-level `x-jiraKey` from the change's `.openspec.yaml`. The whole value must match `^[A-Z]{1,5}-[1-9]{1,9}$`. If it is missing or invalid, reuse a valid key the user has already identified for this change. Ask if an explicitly supplied key conflicts with a valid saved key. Save a newly confirmed key before staging or committing, preserving the other YAML fields and comments. If a legacy change needs a metadata file to store that key, initialize it with its verified workflow `schema` and `x-jiraKey`. If neither source supplies a valid key, continue without asking for one or writing Jira metadata.

3. **Check the commit scope.** Inspect `git diff`, `git diff --cached`, and relevant untracked files. Honor the user's requested scope and partial staging. If the index already holds the intended changes, use it as-is. Otherwise, stage only the intended paths or hunks. If unrelated changes are staged or ownership is ambiguous, preserve the index and ask for the intended scope. Check the final `git diff --cached --stat` and `git diff --cached`. Stop if the staged diff is empty.

4. **Commit locally.** Summarize the staged changes with a short, imperative subject in the project's commit language, defaulting to English. With a valid Jira key, use `git commit -m '<JIRA key> <summary>'`. With no valid key, use `git commit -m '<summary>'`. Pass the complete subject as one safely quoted argument. Run the normal commit hooks. Keep the operation local. Verify the hash and subject with `git log -1 --format='%h %s'` and report them. On failure, report the Git error and preserve the user's work.
