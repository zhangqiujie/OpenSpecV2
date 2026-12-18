import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseConfigYaml } from './project-config.js';
import {
  DEFAULT_FEATURES_DIRECTORY,
  DEFAULT_SPECS_DIRECTORY,
  findGitRoot,
  resolveConfigFilePath,
  unconfiguredArtifactLayout,
  type ArtifactLayout,
} from './project-dir.js';
import { FileSystemUtils } from '../utils/file-system.js';

export { legacyArtifactLayout, type ArtifactLayout } from './project-dir.js';

export class ArtifactLayoutError extends Error {}

function readPaths(root: string): Record<string, unknown> | undefined {
  const configFile = resolveConfigFilePath(root);
  if (!configFile) return undefined;
  let raw: unknown;
  try {
    raw = parseConfigYaml(readFileSync(configFile, 'utf8'));
  } catch {
    // The existing config parser owns diagnostics for unreadable or invalid YAML.
    return undefined;
  }
  if (!raw || typeof raw !== 'object' || !('paths' in raw)) return undefined;
  const paths = raw.paths;
  if (!paths || typeof paths !== 'object' || Array.isArray(paths)) {
    throw new ArtifactLayoutError(`The paths setting in ${configFile} must be a mapping.`);
  }
  return paths as Record<string, unknown>;
}

function resolveDirectory(sessionDir: string, key: string, value: unknown): string {
  if (
    typeof value !== 'string' || !value.trim() ||
    path.posix.isAbsolute(value) || path.win32.isAbsolute(value) ||
    /^[a-z]:/i.test(value) || value.split(/[/\\]/).includes('..')
  ) {
    throw new ArtifactLayoutError(`paths.${key} must be a relative directory inside the session directory.`);
  }
  const directory = path.resolve(sessionDir, value.replace(/\\/g, '/'));
  try {
    if (directory === sessionDir) throw new Error('Expected a subdirectory');
    FileSystemUtils.assertProjectArtifactPath(sessionDir, directory);
  } catch {
    throw new ArtifactLayoutError(`paths.${key} must resolve to a subdirectory of ${sessionDir}.`);
  }
  return directory;
}

function containsDirectory(parent: string, directory: string): boolean {
  const relative = path.relative(parent, directory);
  return !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`);
}

/** Project configuration supplies relative paths; the session supplies their base. */
export function resolveArtifactLayout(start: string): ArtifactLayout {
  const sessionDir = path.resolve(start);
  const gitRoot = findGitRoot(sessionDir);
  const paths = {
    ...(gitRoot && gitRoot !== sessionDir ? readPaths(gitRoot) : undefined),
    ...readPaths(sessionDir),
  };
  const defaults = unconfiguredArtifactLayout(sessionDir);
  if (paths.features === undefined && paths.specs === undefined &&
      defaults.changesDir !== path.join(sessionDir, DEFAULT_FEATURES_DIRECTORY)) return defaults;

  const changesDir = resolveDirectory(sessionDir, 'features', paths.features === undefined ? DEFAULT_FEATURES_DIRECTORY : paths.features);
  const specsDir = resolveDirectory(sessionDir, 'specs', paths.specs === undefined ? DEFAULT_SPECS_DIRECTORY : paths.specs);
  const realChanges = FileSystemUtils.canonicalizePotentialPath(changesDir);
  const realSpecs = FileSystemUtils.canonicalizePotentialPath(specsDir);
  if (containsDirectory(realChanges, realSpecs) || containsDirectory(realSpecs, realChanges)) {
    throw new ArtifactLayoutError('paths.features and paths.specs must use separate, non-overlapping directories.');
  }
  return { changesDir, specsDir, archiveDir: path.join(changesDir, 'archive') };
}
