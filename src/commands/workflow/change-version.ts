import { loadChangeContext } from '../../core/artifact-graph/index.js';
import { recordPlanningVersion } from '../../core/coding-plan.js';
import { getChangeDir } from '../../core/planning-home.js';
import { resolveRootForCommand, toPlanningHome, toRootOutput } from '../../core/root-selection.js';
import { printJson, validateChangeExists } from './shared.js';

export interface ChangeVersionOptions {
  change: string;
  expectedSpecVersion: string;
  store?: string;
  storePath?: string;
  json?: boolean;
}

export async function changeVersionCommand(kind: string, options: ChangeVersionOptions): Promise<void> {
  if (kind !== 'spec' && kind !== 'plan') throw new Error('Choose either spec or plan.');
  const expectedSpecVersion = Number(options.expectedSpecVersion);
  if (!/^\d+$/.test(options.expectedSpecVersion) || !Number.isSafeInteger(expectedSpecVersion)) {
    throw new Error('--expected-spec-version must be a nonnegative safe integer.');
  }

  const root = await resolveRootForCommand(options, { json: options.json });
  if (!root) return;
  const changeName = await validateChangeExists(options.change, root.path, root.changesDir);
  const planningHome = toPlanningHome(root);
  const changeDir = getChangeDir(planningHome, changeName);
  const { schemaName } = loadChangeContext(root.path, changeName, undefined, { changeDir, planningHome });
  const planningVersions = await recordPlanningVersion({ changeDir, fallbackSchema: schemaName, kind, expectedSpecVersion });
  if (options.json) {
    printJson({ changeName, planningVersions, root: toRootOutput(root) });
  } else {
    console.log(`${changeName}: spec-version ${planningVersions.specVersion}, plan-version ${planningVersions.planVersion}`);
  }
}
