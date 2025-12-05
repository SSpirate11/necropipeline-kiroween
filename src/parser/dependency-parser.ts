/**
 * Dependency Error Parser
 * Extracts dependency-specific information from logs
 * Requirements: 2.4
 */

/**
 * Parsed dependency error information
 */
export interface DependencyErrorInfo {
  packageName: string;
  versionRequirement?: string;
  errorType: 'missing' | 'version_conflict' | 'unknown';
  packageManager: 'npm' | 'pip' | 'maven' | 'cargo' | 'unknown';
}

/**
 * Parse dependency error information from logs
 * Supports: npm, pip, maven, cargo, and other common package managers
 * Requirements: 2.4
 */
export function parseDependencyError(logs: string): DependencyErrorInfo | null {
  // Try different package manager parsers
  const parsers = [
    parseNpmError,
    parsePipError,
    parseMavenError,
    parseCargoError,
    parseGenericDependencyError,
  ];

  for (const parser of parsers) {
    const result = parser(logs);
    if (result) {
      return result;
    }
  }

  return null;
}

/**
 * Parse npm dependency errors
 * Patterns:
 * - npm ERR! 404 Not Found - GET https://registry.npmjs.org/package-name
 * - npm ERR! Could not resolve dependency: package-name@version
 * - Module not found: Error: Can't resolve 'package-name'
 */
function parseNpmError(logs: string): DependencyErrorInfo | null {
  // npm 404 error
  const notFoundPattern = /npm ERR! 404.*?\/([a-z0-9@\-_\/]+)/i;
  const notFoundMatch = notFoundPattern.exec(logs);

  if (notFoundMatch) {
    return {
      packageName: notFoundMatch[1],
      errorType: 'missing',
      packageManager: 'npm',
    };
  }

  // npm dependency resolution error
  const resolvePattern = /Could not resolve dependency:\s*([a-z0-9@\-_\/]+)@?([~^<>=\d.]+)?/i;
  const resolveMatch = resolvePattern.exec(logs);

  if (resolveMatch) {
    return {
      packageName: resolveMatch[1],
      versionRequirement: resolveMatch[2],
      errorType: resolveMatch[2] ? 'version_conflict' : 'missing',
      packageManager: 'npm',
    };
  }

  // Module not found error (webpack/bundler)
  const modulePattern = /Module not found:.*?Can't resolve\s+['"]([a-z0-9@\-_\/]+)['"]/i;
  const moduleMatch = modulePattern.exec(logs);

  if (moduleMatch) {
    return {
      packageName: moduleMatch[1],
      errorType: 'missing',
      packageManager: 'npm',
    };
  }

  // Cannot find module error (Node.js)
  const cannotFindPattern = /Cannot find module\s+['"]([a-z0-9@\-_\/]+)['"]/i;
  const cannotFindMatch = cannotFindPattern.exec(logs);

  if (cannotFindMatch) {
    return {
      packageName: cannotFindMatch[1],
      errorType: 'missing',
      packageManager: 'npm',
    };
  }

  return null;
}

/**
 * Parse pip dependency errors
 * Patterns:
 * - ERROR: Could not find a version that satisfies the requirement package-name
 * - ERROR: No matching distribution found for package-name
 * - ModuleNotFoundError: No module named 'package_name'
 */
function parsePipError(logs: string): DependencyErrorInfo | null {
  // pip version requirement error
  const versionPattern = /ERROR:.*?satisfies the requirement\s+([a-z0-9\-_]+)([~=<>!]+[\d.]+)?/i;
  const versionMatch = versionPattern.exec(logs);

  if (versionMatch) {
    return {
      packageName: versionMatch[1],
      versionRequirement: versionMatch[2],
      errorType: versionMatch[2] ? 'version_conflict' : 'missing',
      packageManager: 'pip',
    };
  }

  // pip no distribution found
  const distPattern = /ERROR:.*?No matching distribution found for\s+([a-z0-9\-_]+)/i;
  const distMatch = distPattern.exec(logs);

  if (distMatch) {
    return {
      packageName: distMatch[1],
      errorType: 'missing',
      packageManager: 'pip',
    };
  }

  // Python ModuleNotFoundError
  const modulePattern = /ModuleNotFoundError:.*?No module named\s+['"]([a-z0-9\-_]+)['"]/i;
  const moduleMatch = modulePattern.exec(logs);

  if (moduleMatch) {
    return {
      packageName: moduleMatch[1],
      errorType: 'missing',
      packageManager: 'pip',
    };
  }

  return null;
}

/**
 * Parse Maven dependency errors
 * Patterns:
 * - Could not resolve dependencies for project: Could not find artifact group:artifact:version
 * - Failed to collect dependencies: Could not find artifact
 */
function parseMavenError(logs: string): DependencyErrorInfo | null {
  // Maven artifact not found
  const artifactPattern = /Could not find artifact\s+([a-z0-9.\-_]+):([a-z0-9.\-_]+):([a-z0-9.\-_]+)?/i;
  const artifactMatch = artifactPattern.exec(logs);

  if (artifactMatch) {
    const packageName = `${artifactMatch[1]}:${artifactMatch[2]}`;
    return {
      packageName,
      versionRequirement: artifactMatch[3],
      errorType: artifactMatch[3] ? 'version_conflict' : 'missing',
      packageManager: 'maven',
    };
  }

  // Maven dependency resolution failure
  const resolvePattern = /Failed to collect dependencies.*?for\s+([a-z0-9.\-_:]+)/i;
  const resolveMatch = resolvePattern.exec(logs);

  if (resolveMatch) {
    return {
      packageName: resolveMatch[1],
      errorType: 'unknown',
      packageManager: 'maven',
    };
  }

  return null;
}

/**
 * Parse Cargo dependency errors
 * Patterns:
 * - error: no matching package named `package-name` found
 * - error: failed to select a version for the requirement `package-name = "version"`
 */
function parseCargoError(logs: string): DependencyErrorInfo | null {
  // Cargo package not found
  const notFoundPattern = /error:.*?no matching package named\s+`([a-z0-9\-_]+)`/i;
  const notFoundMatch = notFoundPattern.exec(logs);

  if (notFoundMatch) {
    return {
      packageName: notFoundMatch[1],
      errorType: 'missing',
      packageManager: 'cargo',
    };
  }

  // Cargo version selection failure
  const versionPattern = /error:.*?failed to select a version.*?`([a-z0-9\-_]+)\s*=\s*"([^"]+)"`/i;
  const versionMatch = versionPattern.exec(logs);

  if (versionMatch) {
    return {
      packageName: versionMatch[1],
      versionRequirement: versionMatch[2],
      errorType: 'version_conflict',
      packageManager: 'cargo',
    };
  }

  return null;
}

/**
 * Parse generic dependency errors
 * Fallback parser for unknown package managers
 */
function parseGenericDependencyError(logs: string): DependencyErrorInfo | null {
  // Generic patterns
  const patterns = [
    /Package\s+['"]?([a-z0-9@\-_\/]+)['"]?\s+not found/i,
    /Unresolved dependency:\s+['"]?([a-z0-9@\-_\/]+)['"]?/i,
    /Failed to resolve\s+['"]?([a-z0-9@\-_\/]+)['"]?/i,
    /Missing.*?package\s+['"]?([a-z0-9@\-_\/]+)['"]?/i,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(logs);
    if (match) {
      return {
        packageName: match[1],
        errorType: 'missing',
        packageManager: 'unknown',
      };
    }
  }

  return null;
}

/**
 * Determine if error is a missing dependency vs version conflict
 * Requirements: 2.4
 */
export function classifyDependencyError(
  logs: string
): 'missing' | 'version_conflict' | 'unknown' {
  const versionConflictPatterns = [
    /version conflict/i,
    /conflicting dependencies/i,
    /incompatible version/i,
    /version.*?mismatch/i,
    /requires.*?version/i,
  ];

  const missingPatterns = [
    /not found/i,
    /cannot find/i,
    /no matching/i,
    /does not exist/i,
    /404/i,
  ];

  if (versionConflictPatterns.some((p) => p.test(logs))) {
    return 'version_conflict';
  }

  if (missingPatterns.some((p) => p.test(logs))) {
    return 'missing';
  }

  return 'unknown';
}
