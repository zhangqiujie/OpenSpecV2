# Coding Plan Workflow

## Purpose

Keep the implementation plan aligned with the current revision of an OpenSpec change before code is written.

## Requirements

### Requirement: Record the version of the change and its coding plan

Propose and Update Change SHALL record completed planning revisions in the change's `.openspec.yaml` as `spec-version`. Coding Plan SHALL write `plans/implementation-plan.md` with implementation decisions, scoped Plan Items, and verification. It SHALL record the spec revision the plan covers as `plan-version`.

#### Scenario: Complete a proposal

- **WHEN** Propose finishes writing the required artifacts for a new change
- **THEN** it records `spec-version: 1` and `plan-version: 0`

#### Scenario: Update the planning artifacts

- **WHEN** Update Change finishes writing one or more confirmed planning revisions
- **THEN** it increments `spec-version` once and preserves `plan-version`
- **AND** an update with no confirmed edits leaves both versions as they are

#### Scenario: Complete a current coding plan

- **WHEN** Coding Plan has written `plans/implementation-plan.md` for the spec revision it read
- **THEN** it sets `plan-version` to that `spec-version`
- **AND** if the revision changed while planning, recording fails and the old plan version remains in effect

#### Scenario: Define a Plan Item

- **WHEN** Coding Plan adds a Plan Item
- **THEN** it specifies a distinct ID, an execution role (`Main agent` or `Subagent`), the write scope, prerequisites, and checks
- **AND** it links the tracked tasks or artifacts the Plan Item implements
- **AND** it names the owners of affected rules and state, the responsibilities that stay together, and any key types and their relevant invariants

### Requirement: Apply uses a current plan and retains schema task tracking

Apply SHALL report a blocked state for versioned changes with a mismatched version or a missing `plans/implementation-plan.md`. Its context SHALL include documents under the selected change's `plans/` directory. Task progress SHALL continue to come from the schema's `apply.tracks` files.

#### Scenario: Block stale implementation work

- **WHEN** `spec-version` and `plan-version` differ
- **THEN** Apply reports the versions and recommends running the Coding Plan skill before retrying
- **AND** Apply stops before performing lifecycle actions, code changes, or task updates

#### Scenario: Consolidate a previously recorded plan

- **WHEN** a versioned change has matching versions and only the earlier split plan documents
- **THEN** Apply reports that `plans/implementation-plan.md` is required and recommends running Coding Plan
- **AND** Coding Plan uses the relevant material from the earlier documents when writing `plans/implementation-plan.md`

#### Scenario: Use plan documents as implementation context

- **WHEN** Apply reads a change that has plan documents
- **THEN** it returns all concrete files under `plans/` in `contextFiles.plans` alongside schema artifact files
- **AND** Apply reads the plan documents before it changes code
- **AND** it uses the source file and line reported for each tracked task to update its checkbox when implemented

#### Scenario: Run independent Plan Items in parallel

- **WHEN** Apply has ready Subagent Plan Items with satisfied prerequisites, disjoint write scopes, and available safe delegation
- **THEN** Apply dispatches those Plan Items concurrently
- **AND** the Main agent checks that the plan is still current and integrates results one at a time

#### Scenario: Complete a tracked task mapped to multiple Plan Items

- **WHEN** the current implementation plan maps a tracked task to several Plan Items
- **THEN** the Main agent marks that tracked task complete after all mapped items are integrated and the required checks pass

#### Scenario: Continue applying a legacy change

- **WHEN** the change has neither version key
- **THEN** Apply continues using the schema's existing readiness and task tracking rules
