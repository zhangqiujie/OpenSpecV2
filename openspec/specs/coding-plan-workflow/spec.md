# Coding Plan Workflow

## Purpose

Keep the implementation design and execution plan aligned with the current revision of an OpenSpec change before code is written.

## Requirements

### Requirement: Record the version of the change and its coding plan

Propose and Update Change SHALL record completed planning revisions in the active change's `.openspec.yaml` as `spec-version`. Coding Plan SHALL write a code-grounded design and execution plan under `plans/` and record the spec revision they cover as `plan-version`.

#### Scenario: Complete a proposal

- **WHEN** Propose finishes writing the required artifacts for a new change
- **THEN** it records `spec-version: 1` and `plan-version: 0`

#### Scenario: Update the planning artifacts

- **WHEN** Update Change finishes writing one or more confirmed planning revisions
- **THEN** it increments `spec-version` once and preserves `plan-version`
- **AND** an update with no confirmed edits leaves both versions as they are

#### Scenario: Complete a current coding plan

- **WHEN** Coding Plan has written `plans/implementation-design.md` and `plans/coding-plan.md` for the spec revision it read
- **THEN** it sets `plan-version` to that `spec-version`
- **AND** if the revision changed while planning, recording fails and the old plan version remains in effect

### Requirement: Apply uses a current plan and retains schema task tracking

Apply SHALL report a blocked state for versioned changes with a mismatched version or a missing required plan document. Its context SHALL include documents under the selected change's `plans/` directory. Task progress SHALL continue to come from the schema's `apply.tracks` files.

#### Scenario: Block stale implementation work

- **WHEN** `spec-version` and `plan-version` differ
- **THEN** Apply reports the versions and recommends running the Coding Plan skill before retrying
- **AND** Apply stops before performing lifecycle actions, code changes, or task updates

#### Scenario: Use plan documents as implementation context

- **WHEN** Apply reads a change that has plan documents
- **THEN** it returns all concrete files under `plans/` in `contextFiles.plans` alongside schema artifact files
- **AND** Apply reads the plan documents before it changes code
- **AND** it uses the source file and line reported for each tracked task to update its checkbox when implemented

#### Scenario: Continue applying a legacy change

- **WHEN** the change has neither version key
- **THEN** Apply continues using the schema's existing readiness and task tracking rules
