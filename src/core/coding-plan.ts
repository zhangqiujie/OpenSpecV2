import * as fs from 'node:fs/promises';
import path from 'node:path';
import { parseDocument } from 'yaml';
import { FileSystemUtils } from '../utils/file-system.js';
import { METADATA_FILENAME } from '../utils/change-metadata.js';
import { resolveArtifactOutputs } from './artifact-graph/outputs.js';
import { ChangeMetadataSchema, type ChangeMetadata } from './change-metadata/index.js';
import { acquireFileLock, isNodeErrorCode, releaseFileLock, writeFileAtomically } from './file-state.js';

export interface PlanningVersions {
  specVersion: number;
  planVersion: number;
}

export function getPlanningVersions(metadata: ChangeMetadata | undefined): PlanningVersions | undefined {
  const specVersion = metadata?.['spec-version'];
  const planVersion = metadata?.['plan-version'];
  if (specVersion === undefined && planVersion === undefined) return undefined;
  return { specVersion: specVersion ?? 0, planVersion: planVersion ?? 0 };
}

const PLAN_DOCUMENTS = ['plans/implementation-design.md', 'plans/coding-plan.md'];

export function getPlanFiles(changeDir: string): string[] {
  return resolveArtifactOutputs(changeDir, 'plans/**/*');
}

export function getMissingPlanDocuments(changeDir: string): string[] {
  return PLAN_DOCUMENTS.filter((file) => resolveArtifactOutputs(changeDir, file).length === 0);
}

export async function recordPlanningVersion(input: {
  changeDir: string;
  fallbackSchema: string;
  kind: 'spec' | 'plan';
  expectedSpecVersion: number;
}): Promise<PlanningVersions> {
  const { changeDir, fallbackSchema, kind, expectedSpecVersion } = input;
  const metadataPath = FileSystemUtils.resolveProjectArtifactPath(changeDir, METADATA_FILENAME);
  const lockPath = FileSystemUtils.resolveProjectArtifactPath(changeDir, `${METADATA_FILENAME}.lock`);
  const lock = await acquireFileLock({
    lockPath,
    errorFor: (kind, { cause }) => new Error(kind === 'timeout'
      ? `Change metadata is busy. Retry after the current write finishes: ${lockPath}`
      : `Cannot lock change metadata at ${lockPath}: ${String(cause)}`),
  });

  try {
    const existing = await fs.lstat(metadataPath).catch((error: unknown) => {
      if (isNodeErrorCode(error, 'ENOENT')) return undefined;
      throw error;
    });
    if (existing && !existing.isFile()) throw new Error(`Expected a regular metadata file at ${metadataPath}.`);
    const document = parseDocument(existing
      ? await fs.readFile(metadataPath, 'utf-8')
      : `schema: ${JSON.stringify(fallbackSchema)}\n`);
    if (document.errors.length > 0) throw new Error(`Invalid YAML in ${metadataPath}: ${document.errors[0].message}`);
    const metadata = ChangeMetadataSchema.parse(document.toJS());
    const current = getPlanningVersions(metadata) ?? { specVersion: 0, planVersion: 0 };
    if (current.specVersion !== expectedSpecVersion) {
      throw new Error(`Spec version changed from ${expectedSpecVersion} to ${current.specVersion}. Reload the change before recording a version.`);
    }

    if (kind === 'plan') {
      const missing = getMissingPlanDocuments(changeDir);
      if (missing.length > 0) throw new Error(`Cannot record the coding plan. Missing documents: ${missing.join(', ')}.`);
    }

    const specVersion = kind === 'spec' ? current.specVersion + 1 : Math.max(current.specVersion, 1);
    if (!Number.isSafeInteger(specVersion)) throw new Error('Spec version cannot be incremented beyond the safe integer range.');
    const planVersion = kind === 'plan' ? specVersion : current.planVersion;
    document.set('spec-version', specVersion);
    document.set('plan-version', planVersion);
    await writeFileAtomically(metadataPath, document.toString(), {
      mode: existing ? existing.mode & 0o777 : 0o666 & ~process.umask(),
      gid: existing?.gid,
    });
    return { specVersion, planVersion };
  } finally {
    await releaseFileLock(lock, lockPath);
  }
}
