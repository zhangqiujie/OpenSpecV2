import { promises as fs } from 'fs';
import path from 'node:path';
import { discoverSpecFiles } from './spec-discovery.js';
import { findGitRoot, resolveConfigFilePath, unconfiguredArtifactLayout } from '../core/project-dir.js';

async function discoverLayout(root: string) {
  const sessionDir = path.resolve(root);
  const gitRoot = findGitRoot(sessionDir);
  if (resolveConfigFilePath(sessionDir) || (gitRoot && resolveConfigFilePath(gitRoot))) {
    const { resolveArtifactLayout } = await import('../core/artifact-layout.js');
    return resolveArtifactLayout(sessionDir);
  }
  return unconfiguredArtifactLayout(sessionDir);
}

/**
 * Returns the ids of active changes: every directory under openspec/changes/
 * except the archive and hidden directories.
 *
 * A change is resolved by its directory alone - the same rule `list`,
 * `status`, `instructions` and `validate` use (`getAvailableChanges`).
 * Requiring proposal.md here made `openspec show` and shell completion miss
 * changes those commands resolve: `openspec new change <name>` scaffolds only
 * `.openspec.yaml`, and a custom schema need not define a proposal artifact at
 * all (#1161).
 */
export async function getActiveChangeIds(
  root: string = process.cwd(),
  changesPath?: string,
): Promise<string[]> {
  try {
    const directory = changesPath ?? (await discoverLayout(root)).changesDir;
    const entries = await fs.readdir(directory, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory() && entry.name !== 'archive' && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

export async function getSpecIds(
  root: string = process.cwd(),
  specsPath?: string,
): Promise<string[]> {
  const discovered = await discoverSpecFiles(specsPath ?? (await discoverLayout(root)).specsDir);
  return discovered.map((spec) => spec.id);
}

/**
 * Returns the ids of archived changes: every directory under
 * openspec/changes/archive/ except hidden directories.
 *
 * Resolved by directory for the same reason as `getActiveChangeIds`: a change
 * archived from a schema without a proposal artifact has no proposal.md, and
 * gating on it hid those entries from shell completion.
 */
export async function getArchivedChangeIds(root: string = process.cwd()): Promise<string[]> {
  const archivePath = (await discoverLayout(root)).archiveDir;
  try {
    const entries = await fs.readdir(archivePath, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

