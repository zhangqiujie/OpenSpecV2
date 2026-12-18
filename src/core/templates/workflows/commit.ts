import type { SkillTemplate } from '../types.js';
import { PROJECT_ROOT_GUARD } from './project-root.js';
import { STORE_SELECTION_GUIDANCE } from './store-selection.js';

export function getCommitSkillTemplate(): SkillTemplate {
  return {
    name: 'openspec-commit',
    description: 'Create a local Git commit for an OpenSpec change from the staged diff, with a Jira prefix when a valid key is available. Use when the user asks to commit an OpenSpec change locally.',
    instructions: `Create a local Git commit only when the user requests one.

${STORE_SELECTION_GUIDANCE}

${PROJECT_ROOT_GUARD}

1. **Resolve the change and checkout.** Run \`git status --short\` in the intended Git checkout. Use the change named by the user, confirmed in the conversation, or uniquely identified by the diff. Ask when the change or checkout is ambiguous. For an active change, run \`openspec status --change "<name>" --json\` and use the returned \`changeRoot\`. For an archived change, use the confirmed archive path from the archive result or resolve it in the selected planning home's archive. The planning home may be outside the Git checkout. Run Git writes only in the intended checkout.

2. **Resolve the optional Jira key.** Read the top-level \`x-jiraKey\` from the change's \`.openspec.yaml\`. The whole value must match \`^[A-Z]{1,5}-[1-9]{1,9}$\`. If it is missing or invalid, reuse a valid key the user has already identified for this change. Ask if an explicitly supplied key conflicts with a valid saved key. Save a newly confirmed key before staging or committing, preserving the other YAML fields and comments. If a legacy change needs a metadata file to store that key, initialize it with its verified workflow \`schema\` and \`x-jiraKey\`. If neither source supplies a valid key, continue without asking for one or writing Jira metadata.

3. **Check the commit scope.** Inspect \`git diff\`, \`git diff --cached\`, and relevant untracked files. Honor the user's requested scope and partial staging. If the index already holds the intended changes, use it as-is. Otherwise, stage only the intended paths or hunks. If unrelated changes are staged or ownership is ambiguous, preserve the index and ask for the intended scope. Check the final \`git diff --cached --stat\` and \`git diff --cached\`. Stop if the staged diff is empty.

4. **Commit locally.** Summarize the staged changes with a short, imperative subject in the project's commit language, defaulting to English. With a valid Jira key, use \`git commit -m '<JIRA key> <summary>'\`. With no valid key, use \`git commit -m '<summary>'\`. Pass the complete subject as one safely quoted argument. Run the normal commit hooks. Keep the operation local. Verify the hash and subject with \`git log -1 --format='%h %s'\` and report them. On failure, report the Git error and preserve the user's work.`,
  };
}
