export const ATTACH_CODE_QUALITY_SCRIPT = String.raw`import { accessSync, constants, statSync } from 'node:fs';
import { text } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';

const referenceNames = new Map([
  ['java', 'java.md'],
  ['python', 'python.md'],
  ['py', 'python.md'],
  ['typescript', 'typescript-javascript.md'],
  ['ts', 'typescript-javascript.md'],
  ['tsx', 'typescript-javascript.md'],
  ['javascript', 'typescript-javascript.md'],
  ['js', 'typescript-javascript.md'],
  ['jsx', 'typescript-javascript.md'],
]);

function attachCodeQuality(instructions, languages) {
  if (instructions.state !== 'ready' || instructions.blockedByPlan) return instructions;

  const matchedFiles = new Set();
  const unsupportedLanguages = new Set();
  for (const input of languages) {
    const language = input.trim().toLowerCase();
    const filename = referenceNames.get(language);
    if (filename) matchedFiles.add(filename);
    else unsupportedLanguages.add(language);
  }

  const guidePaths = [];
  for (const filename of matchedFiles) {
    const path = fileURLToPath(new URL('../references/' + filename, import.meta.url));
    if (!statSync(path).isFile()) throw new Error('Expected an Apply guide file at ' + path);
    accessSync(path, constants.R_OK);
    guidePaths.push(path);
  }

  const contextFiles = { ...instructions.contextFiles };
  if (guidePaths.length) {
    contextFiles.codeQuality = [...new Set([...(contextFiles.codeQuality ?? []), ...guidePaths])];
  }
  return {
    ...instructions,
    contextFiles,
    ...(unsupportedLanguages.size ? { unsupportedCodeQualityLanguages: [...unsupportedLanguages] } : {}),
  };
}

try {
  if (process.stdin.isTTY) throw new Error('Pipe openspec instructions apply --json into this script.');
  const instructions = JSON.parse(await text(process.stdin));
  if (!instructions || !['ready', 'blocked', 'all_done'].includes(instructions.state) ||
      !instructions.contextFiles || typeof instructions.contextFiles !== 'object' ||
      Array.isArray(instructions.contextFiles)) {
    throw new Error('Expected the JSON response from openspec instructions apply --json.');
  }
  const output = attachCodeQuality(instructions, process.argv.slice(2));
  process.stdout.write(JSON.stringify(output, null, 2) + '\n');
} catch (error) {
  console.error('Unable to attach Apply code quality guides: ' + error.message);
  process.exitCode = 1;
}
`;
