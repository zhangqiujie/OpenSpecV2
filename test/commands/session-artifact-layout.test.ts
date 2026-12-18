import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runCLI } from '../helpers/run-cli.js';

describe('session artifact directories', () => {
  let repo: string;
  let session: string;
  let env: NodeJS.ProcessEnv;

  beforeEach(async () => {
    repo = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'openspec-session-layout-')));
    execFileSync('git', ['init', '--quiet', repo]);
    session = path.join(repo, 'packages', 'api');
    await fs.mkdir(session, { recursive: true });
    await fs.mkdir(path.join(repo, 'openspec'));
    await fs.writeFile(path.join(repo, 'openspec', 'config.yaml'), 'schema: spec-driven\n');
    env = { XDG_CONFIG_HOME: path.join(repo, '.config'), XDG_DATA_HOME: path.join(repo, '.data') };
  });

  afterEach(async () => fs.rm(repo, { recursive: true, force: true }));

  const cli = (...args: string[]) => runCLI([...args, '--json'], { cwd: session, env });
  const json = async (...args: string[]) => {
    const result = await cli(...args);
    expect(result.exitCode, `${result.stderr}\n${result.stdout}`).toBe(0);
    return JSON.parse(result.stdout);
  };

  it('uses docs under the CLI working directory by default', async () => {
    const created = await json('new', 'change', 'add-auth');
    const features = path.join(session, 'docs', 'features');
    const specs = path.join(session, 'docs', 'specs');
    expect(created.change.path).toBe(path.join(features, 'add-auth'));
    expect(await json('status', '--change', 'add-auth')).toMatchObject({
      changeRoot: created.change.path,
      planningHome: { root: repo, changesDir: features, specsDir: specs, archiveDir: path.join(features, 'archive') },
    });
    expect((await json('list')).changes.map((change: { name: string }) => change.name)).toEqual(['add-auth']);
    await expect(fs.stat(path.join(repo, 'docs'))).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('combines session overrides with Git-root settings through Apply and archive', async () => {
    await fs.appendFile(path.join(repo, 'openspec', 'config.yaml'), 'paths:\n  features: planning/backlog\n  specs: reference/contracts\n');
    await fs.mkdir(path.join(session, 'openspec'));
    await fs.writeFile(path.join(session, 'openspec', 'config.yaml'), 'paths:\n  features: work/features\n');

    const features = path.join(session, 'work', 'features');
    const specs = path.join(session, 'reference', 'contracts');
    const changeDir = path.join(features, 'add-auth');
    expect((await json('new', 'change', 'add-auth')).change.path).toBe(changeDir);
    const proposal = await json('instructions', 'proposal', '--change', 'add-auth');
    expect(proposal.resolvedOutputPath).toBe(path.join(changeDir, 'proposal.md'));
    expect(proposal.planningHome.specsDir).toBe(specs);

    await fs.writeFile(path.join(changeDir, 'proposal.md'), '# Add auth\n');
    await fs.writeFile(path.join(changeDir, 'design.md'), '# Design\n');
    await fs.writeFile(path.join(changeDir, 'tasks.md'), '- [x] Validate credentials\n');
    const delta = path.join(changeDir, 'specs', 'auth', 'spec.md');
    await fs.mkdir(path.dirname(delta), { recursive: true });
    await fs.writeFile(delta, '## ADDED Requirements\n\n### Requirement: Validate credentials\nThe system SHALL validate credentials.\n\n#### Scenario: Invalid input\n- **WHEN** invalid credentials are submitted\n- **THEN** the request is rejected\n');
    expect(await json('instructions', 'apply', '--change', 'add-auth')).toMatchObject({
      changeDir, state: 'all_done', tasks: [expect.objectContaining({ sourcePath: path.join(changeDir, 'tasks.md') })],
    });

    const archived = await json('archive', 'add-auth', '--yes');
    expect(archived.archive.path).toEqual(path.join(features, 'archive', archived.archive.archivedAs));
    expect(await fs.readFile(path.join(specs, 'auth', 'spec.md'), 'utf8')).toContain('### Requirement: Validate credentials');
    expect((await json('list', '--specs')).specs).toEqual([expect.objectContaining({ id: 'auth' })]);
    expect(await json('show', 'auth', '--type', 'spec')).toMatchObject({ id: 'auth' });
  });

  it('fails invalid paths before a change can be written', async () => {
    await fs.appendFile(path.join(repo, 'openspec', 'config.yaml'), 'paths:\n  features: ../outside\n');
    const result = await cli('new', 'change', 'add-auth');
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stdout).status).toEqual([
      expect.objectContaining({ code: 'invalid_artifact_paths' }),
    ]);
    await expect(fs.stat(path.join(session, 'docs'))).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
