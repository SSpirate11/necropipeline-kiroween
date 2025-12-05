/**
 * Enhanced Context Builder for AI Fix Generation
 * 
 * Builds comprehensive context including:
 * - Configuration files
 * - Repository structure
 * - README documentation
 * - Workflow files
 */

import { Octokit } from '@octokit/rest';
import type { ParsedFailure } from '../types/index.js';
import { getEssentialConfigFiles } from './file-prioritizer.js';

/**
 * Enhanced context for AI
 */
export interface EnhancedContext {
  failureContext: string;
  stackTrace?: string;
  configFiles: Map<string, string>;
  repositoryStructure?: string;
  readme?: string;
  workflowFile?: string;
  affectedFileContents: Map<string, string>;
}

/**
 * Build enhanced context for AI fix generation
 */
export class ContextBuilder {
  constructor(private octokit: Octokit) {}

  /**
   * Build comprehensive context
   */
  async buildContext(
    failure: ParsedFailure,
    workflowName?: string
  ): Promise<EnhancedContext> {
    if (!failure.repository) {
      return {
        failureContext: failure.context,
        stackTrace: failure.stackTrace,
        configFiles: new Map(),
        affectedFileContents: new Map(),
      };
    }

    const [owner, repo] = failure.repository.split('/');
    if (!owner || !repo) {
      return {
        failureContext: failure.context,
        stackTrace: failure.stackTrace,
        configFiles: new Map(),
        affectedFileContents: new Map(),
      };
    }

    console.log('🔍 Building enhanced context...');

    const [configFiles, repositoryStructure, readme, workflowFile] = await Promise.all([
      this.fetchConfigFiles(owner, repo),
      this.fetchRepositoryStructure(owner, repo),
      this.fetchReadme(owner, repo),
      workflowName ? this.fetchWorkflowFile(owner, repo, workflowName) : Promise.resolve(undefined),
    ]);

    console.log(`✓ Context built: ${configFiles.size} configs, ${readme ? 'README' : 'no README'}, ${workflowFile ? 'workflow' : 'no workflow'}`);

    return {
      failureContext: failure.context,
      stackTrace: failure.stackTrace,
      configFiles,
      repositoryStructure,
      readme,
      workflowFile,
      affectedFileContents: new Map(),
    };
  }

  /**
   * Fetch essential configuration files
   */
  private async fetchConfigFiles(
    owner: string,
    repo: string
  ): Promise<Map<string, string>> {
    const configFiles = new Map<string, string>();
    const essentialFiles = getEssentialConfigFiles();

    console.log(`📦 Fetching config files...`);

    const results = await Promise.allSettled(
      essentialFiles.map(async (file) => {
        try {
          const { data } = await this.octokit.repos.getContent({
            owner,
            repo,
            path: file,
          });

          if ('content' in data && data.type === 'file') {
            const content = Buffer.from(data.content, 'base64').toString('utf-8');
            return { file, content };
          }
        } catch {
          // File doesn't exist
        }
        return null;
      })
    );

    results.forEach((result) => {
      if (result.status === 'fulfilled' && result.value) {
        configFiles.set(result.value.file, result.value.content);
      }
    });

    console.log(`  ✓ Found ${configFiles.size} config files`);
    return configFiles;
  }

  /**
   * Fetch repository structure (directory tree)
   */
  private async fetchRepositoryStructure(
    owner: string,
    repo: string
  ): Promise<string | undefined> {
    try {
      console.log(`📁 Fetching repository structure...`);

      const { data: tree } = await this.octokit.git.getTree({
        owner,
        repo,
        tree_sha: 'HEAD',
        recursive: 'true',
      });

      // Build a simplified tree structure (max 3 levels deep)
      const structure = this.buildTreeStructure(tree.tree);
      console.log(`  ✓ Repository structure fetched`);
      return structure;
    } catch (error) {
      console.log(`  ⚠️  Could not fetch repository structure`);
      return undefined;
    }
  }

  /**
   * Build a simple directory tree from git tree
   */
  private buildTreeStructure(files: any[]): string {
    const tree: any = {};

    // Build nested structure
    files.forEach((file) => {
      if (file.type === 'blob') {
        const parts = file.path.split('/');
        let current = tree;

        parts.forEach((part: string, idx: number) => {
          if (idx === parts.length - 1) {
            // File
            if (!current.__files) current.__files = [];
            current.__files.push(part);
          } else {
            // Directory
            if (!current[part]) current[part] = {};
            current = current[part];
          }
        });
      }
    });

    // Convert to string representation
    return this.treeToString(tree, '', 0, 3);
  }

  /**
   * Convert tree object to string
   */
  private treeToString(obj: any, prefix: string, depth: number, maxDepth: number): string {
    if (depth >= maxDepth) {
      return prefix + '...\n';
    }

    let result = '';
    const dirs = Object.keys(obj).filter(k => k !== '__files');
    const files = obj.__files || [];

    // Directories first
    dirs.forEach((dir) => {
      result += `${prefix}${dir}/\n`;
      result += this.treeToString(obj[dir], prefix + '  ', depth + 1, maxDepth);
    });

    // Files (limit to first 10 per directory)
    files.slice(0, 10).forEach((file: string) => {
      result += `${prefix}${file}\n`;
    });

    if (files.length > 10) {
      result += `${prefix}... (${files.length - 10} more files)\n`;
    }

    return result;
  }

  /**
   * Fetch README file
   */
  private async fetchReadme(
    owner: string,
    repo: string
  ): Promise<string | undefined> {
    try {
      console.log(`📖 Fetching README...`);

      const { data } = await this.octokit.repos.getContent({
        owner,
        repo,
        path: 'README.md',
      });

      if ('content' in data && data.type === 'file') {
        const content = Buffer.from(data.content, 'base64').toString('utf-8');
        // Limit to first 300 lines
        const lines = content.split('\n').slice(0, 300);
        console.log(`  ✓ README fetched (${lines.length} lines)`);
        return lines.join('\n');
      }
    } catch {
      console.log(`  ℹ️  No README found`);
    }
    return undefined;
  }

  /**
   * Fetch workflow file
   */
  private async fetchWorkflowFile(
    owner: string,
    repo: string,
    workflowName: string
  ): Promise<string | undefined> {
    try {
      console.log(`⚙️  Fetching workflow file for "${workflowName}"...`);

      const { data: workflows } = await this.octokit.actions.listRepoWorkflows({
        owner,
        repo,
      });

      const workflow = workflows.workflows.find(w => w.name === workflowName);
      
      if (workflow) {
        const { data } = await this.octokit.repos.getContent({
          owner,
          repo,
          path: workflow.path,
        });

        if ('content' in data && data.type === 'file') {
          const content = Buffer.from(data.content, 'base64').toString('utf-8');
          console.log(`  ✓ Workflow file fetched`);
          return content;
        }
      }
    } catch {
      console.log(`  ℹ️  Workflow file not found`);
    }
    return undefined;
  }

  /**
   * Format enhanced context as markdown for AI
   */
  formatForAI(context: EnhancedContext): string {
    const parts: string[] = [];

    // Failure context
    parts.push('## Failure Context\n' + context.failureContext);

    // Stack trace
    if (context.stackTrace) {
      parts.push('\n## Stack Trace\n```\n' + context.stackTrace + '\n```');
    }

    // Configuration files
    if (context.configFiles.size > 0) {
      parts.push('\n## Configuration Files\n');
      context.configFiles.forEach((content, filename) => {
        parts.push(`\n### ${filename}\n\`\`\`json\n${content}\n\`\`\``);
      });
    }

    // Repository structure
    if (context.repositoryStructure) {
      parts.push('\n## Repository Structure\n```\n' + context.repositoryStructure + '\n```');
    }

    // README
    if (context.readme) {
      parts.push('\n## Project README\n```markdown\n' + context.readme + '\n```');
    }

    // Workflow file
    if (context.workflowFile) {
      parts.push('\n## GitHub Actions Workflow\n```yaml\n' + context.workflowFile + '\n```');
    }

    // Affected file contents
    if (context.affectedFileContents.size > 0) {
      parts.push('\n## Affected Files\n');
      context.affectedFileContents.forEach((content, filepath) => {
        parts.push(`\n### ${filepath}\n\`\`\`\n${content}\n\`\`\``);
      });
    }

    return parts.join('\n');
  }
}
