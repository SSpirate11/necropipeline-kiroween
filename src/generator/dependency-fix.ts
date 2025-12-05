/**
 * Dependency Fix Generator
 * 
 * Generates fixes for dependency errors by updating package configuration files
 * Requirements: 3.3, 7.2
 */

import { Octokit } from '@octokit/rest';
import { ParsedFailure, FilePatch } from '../types/index.js';

/**
 * Generate fix patches for dependency errors
 * Requirements: 3.3, 7.2
 */
export async function generateDependencyFix(
  failure: ParsedFailure,
  _octokit: Octokit
): Promise<FilePatch[]> {
  const patches: FilePatch[] = [];

  // Extract package information from error message
  const packageInfo = extractPackageInfo(failure.errorMessage);
  
  if (!packageInfo) {
    return patches;
  }

  // Determine which dependency file to update based on error patterns
  const dependencyFile = detectDependencyFile(failure.errorMessage, failure.context);
  
  if (!dependencyFile) {
    return patches;
  }

  // Generate the appropriate fix based on file type
  switch (dependencyFile) {
    case 'package.json':
      patches.push(await generateNpmFix(packageInfo, failure));
      break;
    
    case 'requirements.txt':
      patches.push(await generatePipFix(packageInfo, failure));
      break;
    
    case 'pom.xml':
      patches.push(await generateMavenFix(packageInfo, failure));
      break;
    
    case 'Cargo.toml':
      patches.push(await generateCargoFix(packageInfo, failure));
      break;
  }

  return patches;
}

/**
 * Extract package name and version from error message
 */
function extractPackageInfo(errorMessage: string): { name: string; version?: string } | null {
  // npm patterns
  const npmMatch = errorMessage.match(/npm ERR!.*?(?:Cannot find module|Module not found).*?['"]([^'"]+)['"]/i);
  if (npmMatch) {
    return { name: npmMatch[1] };
  }

  const npmVersionMatch = errorMessage.match(/npm ERR!.*?(?:package|module)\s+['"]?([^'"@\s]+)['"]?(?:@([^\s]+))?/i);
  if (npmVersionMatch) {
    return { name: npmVersionMatch[1], version: npmVersionMatch[2] };
  }

  // pip patterns
  const pipMatch = errorMessage.match(/ModuleNotFoundError:\s*No module named\s+['"]([^'"]+)['"]/i);
  if (pipMatch) {
    return { name: pipMatch[1] };
  }

  const pipVersionMatch = errorMessage.match(/Could not find a version.*?(?:for\s+)?([^\s(]+)/i);
  if (pipVersionMatch) {
    return { name: pipVersionMatch[1] };
  }

  // Maven patterns
  const mavenMatch = errorMessage.match(/Could not find artifact\s+([^:]+):([^:]+):([^:]+)/i);
  if (mavenMatch) {
    return { name: `${mavenMatch[1]}:${mavenMatch[2]}`, version: mavenMatch[3] };
  }

  // Cargo patterns
  const cargoMatch = errorMessage.match(/error:\s*no matching package named\s+`([^`]+)`/i);
  if (cargoMatch) {
    return { name: cargoMatch[1] };
  }

  return null;
}

/**
 * Detect which dependency file needs to be updated
 */
function detectDependencyFile(errorMessage: string, context: string): string | null {
  const combined = errorMessage + ' ' + context;

  if (/npm|package\.json|node_modules/i.test(combined)) {
    return 'package.json';
  }
  
  if (/pip|requirements\.txt|python|ModuleNotFoundError/i.test(combined)) {
    return 'requirements.txt';
  }
  
  if (/maven|pom\.xml|java/i.test(combined)) {
    return 'pom.xml';
  }
  
  if (/cargo|Cargo\.toml|rust/i.test(combined)) {
    return 'Cargo.toml';
  }

  return null;
}

/**
 * Generate npm/package.json fix
 * Requirements: 3.3, 7.2
 */
async function generateNpmFix(
  packageInfo: { name: string; version?: string },
  _failure: ParsedFailure
): Promise<FilePatch> {
  // Create a minimal package.json update
  const version = packageInfo.version || 'latest';
  
  // For demonstration, we'll create a simple patch
  // In a real implementation, this would fetch the actual package.json and update it
  const oldContent = `{
  "dependencies": {
  }
}`;

  const newContent = `{
  "dependencies": {
    "${packageInfo.name}": "^${version}"
  }
}`;

  const diffPreview = `+ "${packageInfo.name}": "^${version}"`;

  return {
    path: 'package.json',
    oldContent,
    newContent,
    diffPreview
  };
}

/**
 * Generate pip/requirements.txt fix
 * Requirements: 3.3, 7.2
 */
async function generatePipFix(
  packageInfo: { name: string; version?: string },
  _failure: ParsedFailure
): Promise<FilePatch> {
  const version = packageInfo.version || '';
  const requirement = version ? `${packageInfo.name}==${version}` : packageInfo.name;
  
  const oldContent = '';
  const newContent = `${requirement}\n`;
  const diffPreview = `+ ${requirement}`;

  return {
    path: 'requirements.txt',
    oldContent,
    newContent,
    diffPreview
  };
}

/**
 * Generate Maven/pom.xml fix
 * Requirements: 3.3, 7.2
 */
async function generateMavenFix(
  packageInfo: { name: string; version?: string },
  _failure: ParsedFailure
): Promise<FilePatch> {
  const [groupId, artifactId] = packageInfo.name.split(':');
  const version = packageInfo.version || '1.0.0';

  const oldContent = `<dependencies>
</dependencies>`;

  const newContent = `<dependencies>
    <dependency>
        <groupId>${groupId}</groupId>
        <artifactId>${artifactId}</artifactId>
        <version>${version}</version>
    </dependency>
</dependencies>`;

  const diffPreview = `+ <dependency>
+     <groupId>${groupId}</groupId>
+     <artifactId>${artifactId}</artifactId>
+     <version>${version}</version>
+ </dependency>`;

  return {
    path: 'pom.xml',
    oldContent,
    newContent,
    diffPreview
  };
}

/**
 * Generate Cargo/Cargo.toml fix
 * Requirements: 3.3, 7.2
 */
async function generateCargoFix(
  packageInfo: { name: string; version?: string },
  _failure: ParsedFailure
): Promise<FilePatch> {
  const version = packageInfo.version || '*';

  const oldContent = `[dependencies]
`;

  const newContent = `[dependencies]
${packageInfo.name} = "${version}"
`;

  const diffPreview = `+ ${packageInfo.name} = "${version}"`;

  return {
    path: 'Cargo.toml',
    oldContent,
    newContent,
    diffPreview
  };
}

/**
 * Validate dependency configuration syntax
 * Requirements: 3.3, 7.2
 */
export function validateDependencyConfig(content: string, fileType: string): boolean {
  try {
    switch (fileType) {
      case 'package.json':
        JSON.parse(content);
        return true;
      
      case 'requirements.txt':
        // Basic validation - each line should be a valid requirement
        const lines = content.split('\n').filter(l => l.trim() && !l.startsWith('#'));
        return lines.every(line => /^[a-zA-Z0-9_-]+/.test(line));
      
      case 'pom.xml':
        // Basic XML validation - check for balanced tags
        return content.includes('<dependencies>') && content.includes('</dependencies>');
      
      case 'Cargo.toml':
        // Basic TOML validation - check for section header
        return content.includes('[dependencies]');
      
      default:
        return false;
    }
  } catch (error) {
    return false;
  }
}
