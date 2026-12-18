import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getGlobalDataDir, registerStore } from '../../src/core/index.js';
import { createOpenSpecRoot } from '../helpers/openspec-fixtures.js';
import { runCLI } from '../helpers/run-cli.js';

describe('coding plan version handoff', () => {
  let root: string;
  let changeRoot: string;
  let env: NodeJS.ProcessEnv;
  const change = 'revise-filter';

  const cli = (...args: string[]) => runCLI([...args, '--change', change, '--json'], { cwd: root, env });
  const apply = async () => {
    const result = await cli('instructions', 'apply');
    expect(result.exitCode, result.stderr).toBe(0);
    return JSON.parse(result.stdout);
  };
  const record = (kind: 'spec' | 'plan', version: number) =>
    cli('change-version', kind, '--expected-spec-version', String(version));

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'openspec-coding-plan-'));
    env = { XDG_CONFIG_HOME: path.join(root, 'config'), XDG_DATA_HOME: path.join(root, 'data') };
    createOpenSpecRoot(root);
    await fs.appendFile(path.join(root, 'openspec', 'config.yaml'), `lifecycle:
  actions:
    review:
      instructions: Review the change before implementation.
  triggers:
    - on: change.apply.before
      action: review
      mode: suggest
`);
    changeRoot = path.join(root, 'openspec', 'changes', change);
    await fs.mkdir(changeRoot, { recursive: true });
    await fs.writeFile(path.join(changeRoot, '.openspec.yaml'), '# Change metadata\nschema: spec-driven\nskip_specs: true\nx-jiraKey: DEMO-123\n');
    await fs.writeFile(path.join(changeRoot, 'proposal.md'), '# Proposal\n');
    await fs.writeFile(path.join(changeRoot, 'design.md'), '# Design\n');
    await fs.writeFile(path.join(changeRoot, 'tasks.md'), '- [x] Keep default results\n- [ ] Revise filtered results\n');
  });

  afterEach(async () => {
    await fs.rm(root, { force: true, recursive: true });
  });

  async function writePlan() {
    const plans = path.join(changeRoot, 'plans');
    await fs.mkdir(path.join(plans, 'notes'), { recursive: true });
    await fs.writeFile(path.join(plans, 'implementation-plan.md'), '# Implementation plan\n- [ ] An execution step, outside tracked progress\n');
    await fs.writeFile(path.join(plans, 'notes', 'interfaces.md'), '# Shared interfaces\n');
  }

  it('blocks stale plans, returns all plan documents, and retains tracked task progress', async () => {
    const legacy = await apply();
    expect(legacy.state).toBe('ready');
    expect(legacy.planningVersions).toBeUndefined();

    const spec = await record('spec', 0);
    expect(spec.exitCode, spec.stderr).toBe(0);
    const blocked = await apply();
    expect(blocked).toMatchObject({
      state: 'blocked', blockedByPlan: true, planningVersions: { specVersion: 1, planVersion: 0 },
      progress: { total: 2, complete: 1, remaining: 1 },
      instruction: expect.stringContaining('openspec-coding-plan'),
    });
    expect(blocked.lifecycle).toBeUndefined();
    expect((await record('plan', 1)).exitCode).toBe(1);

    await writePlan();
    const plan = await record('plan', 1);
    expect(plan.exitCode, plan.stderr).toBe(0);
    const ready = await apply();
    expect(ready).toMatchObject({
      state: 'ready', planningVersions: { specVersion: 1, planVersion: 1 },
      lifecycle: { before: [expect.objectContaining({ id: 'review' })] },
      progress: { total: 2, complete: 1, remaining: 1 },
      tasks: [expect.objectContaining({ done: true, line: 1 }), expect.objectContaining({ done: false, line: 2 })],
    });
    const plans = await fs.realpath(path.join(changeRoot, 'plans'));
    expect(ready.contextFiles.plans.map((file: string) => path.relative(plans, file))).toEqual([
      'implementation-plan.md', path.join('notes', 'interfaces.md'),
    ]);
    expect(ready.tasks.every((task: { sourcePath: string }) => task.sourcePath === ready.contextFiles.tasks[0])).toBe(true);

    const tasksFile = path.join(changeRoot, 'tasks.md');
    const completedTasks = '- [x] Keep default results\n- [x] Revise filtered results\n';
    await fs.writeFile(tasksFile, completedTasks);
    expect((await apply()).state).toBe('all_done');
    expect((await record('spec', 1)).exitCode).toBe(0);
    expect((await record('plan', 1)).exitCode).toBe(1);
    expect(await apply()).toMatchObject({
      state: 'blocked', planningVersions: { specVersion: 2, planVersion: 1 },
      progress: { total: 2, complete: 2, remaining: 0 },
    });
    expect((await record('plan', 2)).exitCode).toBe(0);
    expect(await fs.readFile(tasksFile, 'utf-8')).toBe(completedTasks);
    expect(await apply()).toMatchObject({ state: 'all_done', planningVersions: { specVersion: 2, planVersion: 2 } });
    expect(JSON.parse((await cli('status')).stdout).planningVersions).toEqual({ specVersion: 2, planVersion: 2 });
    const metadata = await fs.readFile(path.join(changeRoot, '.openspec.yaml'), 'utf-8');
    expect(metadata).toContain('# Change metadata');
    expect(metadata).toContain('x-jiraKey: DEMO-123');
  });

  it('can version an unversioned change and blocks if its implementation plan is removed', async () => {
    await writePlan();
    expect((await record('plan', 0)).exitCode).toBe(0);
    await fs.rm(path.join(changeRoot, 'plans', 'implementation-plan.md'));
    expect(await apply()).toMatchObject({
      state: 'blocked', blockedByPlan: true, planningVersions: { specVersion: 1, planVersion: 1 },
      instruction: expect.stringContaining('plans/implementation-plan.md'),
    });
  });

  it('requires the unified plan for a previously recorded two-file plan', async () => {
    await fs.appendFile(path.join(changeRoot, '.openspec.yaml'), 'spec-version: 1\nplan-version: 1\n');
    const plans = path.join(changeRoot, 'plans');
    await fs.mkdir(plans);
    await fs.writeFile(path.join(plans, 'implementation-design.md'), '# Implementation design\n');
    await fs.writeFile(path.join(plans, 'coding-plan.md'), '# Coding plan\n');

    const blocked = await apply();
    expect(blocked).toMatchObject({
      state: 'blocked',
      blockedByPlan: true,
      instruction: expect.stringContaining('plans/implementation-plan.md'),
    });
    expect(blocked.lifecycle).toBeUndefined();
    expect((await record('plan', 1)).exitCode).toBe(1);

    await writePlan();
    expect((await record('plan', 1)).exitCode).toBe(0);
    const ready = await apply();
    expect(ready.state).toBe('ready');
    const planDir = await fs.realpath(plans);
    expect(ready.contextFiles.plans.map((file: string) => path.relative(planDir, file))).toEqual([
      'coding-plan.md', 'implementation-design.md', 'implementation-plan.md', path.join('notes', 'interfaces.md'),
    ]);
  });

  it('records versions and reads plan documents in the explicitly selected store', async () => {
    const store = path.join(root, 'planning-store');
    createOpenSpecRoot(store);
    await writePlan();
    await fs.cp(changeRoot, path.join(store, 'openspec', 'changes', change), { recursive: true });
    await registerStore({ id: 'team-plans', localPath: store, globalDataDir: getGlobalDataDir({ env }) });

    const result = await cli('change-version', 'plan', '--expected-spec-version', '0', '--store', 'team-plans');
    expect(result.exitCode, result.stderr).toBe(0);
    expect(await apply()).not.toHaveProperty('planningVersions');
    const fromStore = await cli('instructions', 'apply', '--store', 'team-plans');
    expect(fromStore.exitCode, fromStore.stderr).toBe(0);
    const instructions = JSON.parse(fromStore.stdout);
    expect(instructions).toMatchObject({ state: 'ready', planningVersions: { specVersion: 1, planVersion: 1 } });
    expect(instructions.contextFiles.plans).toContain(await fs.realpath(
      path.join(store, 'openspec', 'changes', change, 'plans', 'implementation-plan.md')
    ));
  });
});
