import { existsSync } from 'node:fs';
import path from 'node:path';

export const OPENSPEC_DIR_NAME = 'openspec';

export function resolveConfigFilePath(root: string): string | null {
  const directory = path.join(root, OPENSPEC_DIR_NAME);
  const yaml = path.join(directory, 'config.yaml');
  if (existsSync(yaml)) return yaml;
  const yml = path.join(directory, 'config.yml');
  return existsSync(yml) ? yml : null;
}

export function findGitRoot(start: string): string | undefined {
  let current = start;
  while (!existsSync(path.join(current, '.git'))) {
    const parent = path.dirname(current);
    if (parent === current) return undefined;
    current = parent;
  }
  return current;
}

export interface ArtifactLayout {
  changesDir: string;
  specsDir: string;
  archiveDir: string;
}

export const DEFAULT_FEATURES_DIRECTORY = 'docs/features';
export const DEFAULT_SPECS_DIRECTORY = 'docs/specs';

export function legacyArtifactLayout(root: string): ArtifactLayout {
  const changesDir = path.join(root, OPENSPEC_DIR_NAME, 'changes');
  return {
    changesDir,
    specsDir: path.join(root, OPENSPEC_DIR_NAME, 'specs'),
    archiveDir: path.join(changesDir, 'archive'),
  };
}

export function unconfiguredArtifactLayout(root: string): ArtifactLayout {
  const changesDir = path.join(root, DEFAULT_FEATURES_DIRECTORY);
  const specsDir = path.join(root, DEFAULT_SPECS_DIRECTORY);
  const legacy = legacyArtifactLayout(root);
  if (!existsSync(changesDir) && !existsSync(specsDir) &&
      (existsSync(legacy.changesDir) || existsSync(legacy.specsDir))) {
    return legacy;
  }
  return { changesDir, specsDir, archiveDir: path.join(changesDir, 'archive') };
}
