#!/usr/bin/env node

/******************************************************************
 * Prints the version for the next ide-toolkit release.
 *
 * The published version is independent of the monorepo version in
 * lerna.json: it is the highest stable version on the registry,
 * bumped by --type. --version sets it explicitly. --preid adds a
 * prerelease suffix (`1.2.0-dev.42`), so a branch build does not
 * take a release number. A --version that already has a prerelease
 * part gets no suffix.
 *
 *   ide-toolkit-next-version.mjs --type patch
 *   ide-toolkit-next-version.mjs --type minor --preid dev.42
 *   ide-toolkit-next-version.mjs --version 1.0.0
 *   ide-toolkit-next-version.mjs --version 0.0.0-dev-01 --preid dev.42
 ******************************************************************/
import { spawnSync } from 'node:child_process';
import { exit } from 'node:process';
import { parseArgs } from 'node:util';

import semver from 'semver';

const PACKAGE = '@bcmi-labs/ide-toolkit';
const REGISTRY = 'https://npm.pkg.github.com/';

function publishedVersions() {
  const result = spawnSync(
    'npm',
    ['view', PACKAGE, 'versions', '--json', `--registry=${REGISTRY}`],
    { encoding: 'utf8' },
  );

  if (result.status !== 0) {
    // The first release: the package does not exist on the registry yet.
    if (/E404|404 Not Found/.test(`${result.stdout}${result.stderr}`)) {
      return [];
    }
    throw new Error(`npm view failed:\n${result.stderr}`);
  }

  const parsed = JSON.parse(result.stdout || '[]');
  // npm prints a string instead of an array when there is one version.
  return Array.isArray(parsed) ? parsed : [parsed];
}

function run() {
  const { values } = parseArgs({
    options: {
      type: { type: 'string', default: 'patch' },
      version: { type: 'string' },
      preid: { type: 'string' },
    },
  });

  const versions = publishedVersions();
  let next;

  if (values.version) {
    next = semver.valid(values.version);
    if (!next) {
      throw new Error(`not a valid version: ${values.version}`);
    }
  } else {
    if (!['patch', 'minor', 'major'].includes(values.type)) {
      throw new Error(`--type must be patch, minor or major: ${values.type}`);
    }
    const latest = semver.maxSatisfying(versions, '*') ?? '0.0.0';
    next = semver.inc(latest, values.type);
  }

  // An exact version that is already a prerelease (`0.0.0-dev-01`) is
  // published as typed.
  if (values.preid && !semver.prerelease(next)) {
    next = `${next}-${values.preid}`;
    if (!semver.valid(next)) {
      throw new Error(`not a valid prerelease version: ${next}`);
    }
  }

  if (versions.includes(next)) {
    throw new Error(`${PACKAGE}@${next} is already published`);
  }

  console.log(next);
}

try {
  run();
} catch (error) {
  console.error(error.message);
  exit(1);
}
