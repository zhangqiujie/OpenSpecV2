# opsx-update-skill Specification

## Purpose
Provides the `/opsx:update` workflow for revising a change's planning artifacts, keeping them consistent with each other and applying edits only with user confirmation.

## Requirements

### Requirement: Update Workflow Command

The system SHALL provide a `/opsx:update` workflow skill that revises a change's existing planning artifacts in place. It SHALL NOT advance the build frontier (it does not create a not-yet-started artifact) and SHALL edit planning artifacts only, never implementation code.

#### Scenario: Select the change to update

- **WHEN** the user invokes `/opsx:update` without a change name
- **THEN** the skill infers the change from conversation context if possible, or auto-selects the change when only one active change exists
- **AND** if it is still ambiguous, it lists available changes (most-recently-modified first) via `openspec list --json` and asks the user to choose
- **AND** it announces which change was selected and how to override

#### Scenario: Revise without advancing the frontier

- **WHEN** the user asks `/opsx:update` to revise an existing artifact
- **THEN** the skill updates that artifact and reconciles the change's other existing artifacts with it
- **AND** it does NOT create any artifact that does not yet exist (that remains the job of `/opsx:continue`/`/opsx:propose`)

#### Scenario: Missing artifacts are deferred to continue

- **WHEN** keeping the change coherent would require an artifact with no existing output files and status `ready` or `blocked`
- **THEN** the skill revises only the artifacts that currently exist
- **AND** it notes the not-yet-created artifacts and points the user to `/opsx:continue` to create them

#### Scenario: Update stays within the plan

- **WHEN** revising artifacts would imply changes to implementation code
- **THEN** the skill updates the planning artifacts only
- **AND** it directs the user to `/opsx:apply` to carry the revised plan into code, rather than editing code itself

### Requirement: Schema-Driven Artifact Resolution

The `/opsx:update` skill SHALL learn which artifacts exist and where they live by reading the change's status from the CLI, and SHALL NOT rely on hardcoded artifact names or assumed path separators. This makes the skill correct for custom schemas and on every platform, not only the default `spec-driven` schema.

#### Scenario: Reads the artifact set from status

- **WHEN** the skill needs to know which artifacts a change has and where they are
- **THEN** it runs `openspec status --change <id> --json` and uses the reported artifact ids, statuses, and the `artifactPaths` map (`existingOutputPaths` for the files to edit)
- **AND** it does not assume the artifact ids or output paths

#### Scenario: Does not branch on hardcoded artifact names

- **WHEN** the skill decides which artifacts to read and revise
- **THEN** its control flow uses the ids reported by the CLI
- **AND** it does not branch on literal `proposal`/`specs`/`design`/`tasks` names

#### Scenario: Works for a custom schema

- **WHEN** the active change uses a custom schema whose artifact ids are not `proposal`/`specs`/`design`/`tasks`
- **THEN** the skill uses the artifact ids and paths reported by the CLI
- **AND** it works without any change to the skill

#### Scenario: Resolve artifact paths cross-platform

- **WHEN** the skill reads or revises an existing artifact file on macOS, Linux, or Windows
- **THEN** it uses the `existingOutputPaths` provided by the CLI status output
- **AND** it does not assume forward-slash separators

#### Scenario: Edit the concrete files of a glob artifact

- **WHEN** an artifact's declared output path is a glob (for example `specs/**/*.md`)
- **THEN** the skill edits the concrete files reported in that artifact's `existingOutputPaths`
- **AND** it does not write to `resolvedOutputPath`, which for a glob artifact remains the glob pattern rather than a real file

#### Scenario: A missing companion file under a populated glob artifact

- **WHEN** reconciliation identifies a missing companion file for a glob artifact with non-empty `existingOutputPaths`
- **THEN** the skill MAY propose creating that file using the artifact's instructions, template, project context, rules, and current dependency files
- **AND** it selects an unused concrete path matching the artifact's `outputPath` inside `changeRoot`, including after resolving linked parent directories
- **AND** it creates the file only after user confirmation, refreshing status, instructions, and path checks immediately before creation
- **AND** creation SHALL fail rather than overwrite a file that appeared in the meantime
- **AND** it SHALL NOT start another artifact, write main specs, or edit implementation code

#### Scenario: Required inputs are no longer available

- **WHEN** a populated glob artifact remains `done` but a required non-skipped dependency is missing
- **THEN** the skill SHALL stop new companion creation and ask the user to restore the dependency first

#### Scenario: Schema delegates companion creation

- **WHEN** the artifact instruction delegates creation to another skill or command
- **THEN** the skill SHALL invoke it only if it can honor the confirmed concrete path and the update guardrails
- **AND** otherwise it SHALL stop rather than invoke broader generation

#### Scenario: Intentionally skipped artifact

- **WHEN** status or instructions mark an artifact as skipped
- **THEN** the skill SHALL leave it untouched and SHALL NOT treat its empty outputs as missing or send it to continue

### Requirement: Bidirectional Coherence Review

The `/opsx:update` skill SHALL keep a change's existing planning artifacts coherent with one another after a revision, reviewing affected artifacts in any direction rather than assuming a fixed downstream flow.

#### Scenario: Reconcile related artifacts after an edit

- **WHEN** the user revises one artifact
- **THEN** the skill reviews the change's other existing artifacts against the revision
- **AND** it proposes follow-on edits to any artifact that is now inconsistent, whether that artifact is upstream or downstream of the edited one

#### Scenario: Upstream artifact may be revised

- **WHEN** an edit to a later artifact (for example design) contradicts an earlier one (for example the proposal)
- **THEN** the skill may propose revising the earlier artifact to restore coherence
- **AND** it does not treat propagation as downstream-only

#### Scenario: Coherence review with no specific edit

- **WHEN** the user invokes `/opsx:update` without a specific revision in mind ("make this change coherent")
- **THEN** the skill reads the change's existing artifacts and reviews them against each other for contradictions, gaps, and duplication
- **AND** it presents any findings for the user to confirm before editing

#### Scenario: Coherent change yields no changes

- **WHEN** the skill finds the change's artifacts already coherent
- **THEN** it reports the change as coherent and makes no edits

### Requirement: Keep implementation tasks aligned with revised behavior

When a revision changes expected behavior, the update skill SHALL inspect affected implementation entry points and tests before proposing concrete implementation tasks. It SHALL use the schema's existing tracked artifacts and present related spec and task revisions for confirmation.

#### Scenario: Turn a changed scenario into concrete work

- **WHEN** the requested revision changes a requirement or scenario's expected behavior
- **THEN** the skill compares the old and revised behavior and inspects the affected code entry points and tests in the implementation checkout
- **AND** each proposed task names the concrete work, the related requirement or scenario, and a test or observable result that verifies completion
- **AND** the skill revises an existing matching task or adds an unchecked task to an existing tracking file when none covers the work
- **AND** it reuses any existing task that already covers the revised work

#### Scenario: Reopen a completed task when its work changes

- **WHEN** the user confirms a revision that changes the implementation work or verification criteria of a completed task
- **THEN** the skill writes the revised task and resets its checkbox to `- [ ]` in the same edit
- **AND** it rereads the apply instructions, checks that the task is pending, and recommends Apply for the revised work

#### Scenario: Keep completion status for unchanged work

- **WHEN** a revision only changes wording or leaves a task's implementation work and verification criteria unchanged
- **THEN** the skill preserves that task's checkbox state

#### Scenario: Report an unresolved task revision

- **WHEN** the affected implementation cannot be identified, the schema has no tracking file, or the target tracking artifact is missing, unreadable, or ambiguous
- **THEN** the skill reports what is unresolved and leaves that task revision unwritten
- **AND** it defers missing tracking artifacts to the normal artifact creation guidance

### Requirement: Next-Step Guidance

After applying confirmed revisions (or finding none needed), the `/opsx:update` skill SHALL report where the change stands and recommend the next command, without acting on the recommendation itself.

#### Scenario: Updating an already-implemented change

- **WHEN** the user updates a change whose implementation already happened (for example tasks are checked off or `/opsx:apply` was already run)
- **THEN** the skill still revises planning artifacts only
- **AND** it notes that the implementation may no longer match the revised plan and recommends `/opsx:apply` to carry the delta into code
- **AND** it does not implement anything itself

#### Scenario: Next step when artifacts are incomplete

- **WHEN** the update finishes and the change still has artifacts with no outputs and status `ready` or `blocked`
- **THEN** the skill recommends `/opsx:continue` to create them

#### Scenario: Next step when the change is fully done

- **WHEN** the update finishes and the change's artifacts are complete and already implemented
- **THEN** the skill recommends reviewing the completed work before archiving, without prescribing a specific command or performing the archive itself.

### Requirement: User-Confirmed Incremental Application

The `/opsx:update` skill SHALL propose each artifact revision and apply it only after user confirmation.

#### Scenario: Confirm before writing

- **WHEN** the skill has a proposed revision for an artifact
- **THEN** it shows the user what it intends to change and why before writing
- **AND** it writes only after the user confirms

#### Scenario: Rejected revision is not written

- **WHEN** the user rejects a proposed revision for an artifact
- **THEN** the skill does not write that revision
- **AND** the artifact is left unchanged

#### Scenario: Intent change is redirected to a new change

- **WHEN** the requested revision changes the intent of the change rather than refining it (per the "Update vs. Start Fresh" heuristic)
- **THEN** the skill recommends starting a new change (`/opsx:new`) instead of mutating the existing proposal into different work
