#!/usr/bin/env node

/******************************************************************
 * Writes ui-packages/ide-toolkit/dist/package.json, the manifest
 * that `npm publish` reads when run inside dist/.
 *
 * The source package.json stays as it is: App Lab and Cloud Editor
 * import the package's source files through it, and lerna keeps its
 * version in step with the monorepo. The published manifest takes
 * its peers from it and its version from the command line.
 *
 *   ide-toolkit-write-manifest.mjs <version>
 ******************************************************************/
import * as fs from 'node:fs';
import * as path from 'node:path';
import { exit } from 'node:process';

import semver from 'semver';

const PACKAGE_DIR = path.join(process.cwd(), 'ui-packages/ide-toolkit');
const DIST_DIR = path.join(PACKAGE_DIR, 'dist');
const ENTRY = 'ide-toolkit.es.js';
const TYPES = 'ide-toolkit.d.ts';
const STYLE = 'style.css';

function run(version) {
  if (!semver.valid(version)) {
    throw new Error(`not a valid version: ${version}`);
  }

  for (const file of [ENTRY, TYPES, STYLE]) {
    if (!fs.existsSync(path.join(DIST_DIR, file))) {
      throw new Error(`dist/${file} is missing: build the package first`);
    }
  }

  const source = JSON.parse(
    fs.readFileSync(path.join(PACKAGE_DIR, 'package.json'), 'utf8'),
  );

  const manifest = {
    name: source.name,
    version,
    description: source.description,
    license: source.license,
    type: 'module',
    repository: source.repository,
    module: `./${ENTRY}`,
    types: `./${TYPES}`,
    // Only the root entry and the stylesheet: the leaf UI under lib/ is the
    // package's internal copy and is not public API (ADR-0002).
    exports: {
      '.': {
        types: `./${TYPES}`,
        import: `./${ENTRY}`,
      },
      './style.css': `./${STYLE}`,
    },
    // The root .gitignore lists dist/, and npm would apply it here.
    files: [ENTRY, TYPES, STYLE, 'assets', 'README.md'],
    peerDependencies: source.peerDependencies,
    peerDependenciesMeta: source.peerDependenciesMeta,
    publishConfig: source.publishConfig,
  };

  fs.writeFileSync(
    path.join(DIST_DIR, 'package.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  fs.copyFileSync(
    path.join(PACKAGE_DIR, 'README.md'),
    path.join(DIST_DIR, 'README.md'),
  );

  console.log(`Wrote dist/package.json for ${manifest.name}@${version}`);
}

try {
  run(process.argv[2]);
} catch (error) {
  console.error(error.message);
  exit(1);
}
