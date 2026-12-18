import { relative, resolve } from 'node:path';

import { libConfig } from '@cloud-editor-mono/dev-config';
import { type Plugin, defineConfig } from 'vite';

import pkgJson from './package.json';

const pkg = pkgJson as {
  name: string;
  peerDependencies?: Record<string, string>;
};

const peers = Object.keys(pkg.peerDependencies ?? {});

// A peer has to be external under every specifier the source uses, and the
// JSX transform adds `react/jsx-runtime`, which no source file names. With the
// bare names only, React's JSX runtime is bundled and a React 19 host runs
// React 18's copy of it.
const externalDependencies = peers.map(
  (name) => new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|/)`),
);

const repoRoot = resolve(__dirname, '../..');

// Every runtime dependency is a peer, so nothing from node_modules belongs in
// the output. A package the source imports without listing it as a peer is
// bundled with no warning, and the host then runs a second copy of it.
// Stylesheets are compiled into dist/style.css on purpose. The matchCounter
// worker bundles its own dependencies; this plugin does not run on it.
const peerDriftCheck: Plugin = {
  name: 'ide-toolkit:peer-drift',
  apply: 'build',
  generateBundle() {
    const errors = new Set<string>();

    for (const id of this.getModuleIds()) {
      if (/\.(s?css)($|\?)/.test(id)) continue;
      const [, rest] = id.split('/node_modules/');
      if (rest === undefined) continue;
      const [scope, name] = rest.split('/');
      const owner = scope.startsWith('@') ? `${scope}/${name}` : scope;
      const importer = this.getModuleInfo(id)?.importers.find(
        (candidate) => !candidate.includes('/node_modules/'),
      );
      if (!importer) continue;
      errors.add(
        `${owner} is bundled: imported by ${relative(repoRoot, importer)}`,
      );
    }

    if (errors.size > 0) {
      this.error(
        `add these packages to peerDependencies:\n  ${[...errors]
          .sort()
          .join('\n  ')}`,
      );
    }
  },
};

export default defineConfig(
  libConfig({
    exportName: 'ide-toolkit',
    dtsFirst: true,
    externalDependencies,
    plugins: [peerDriftCheck],
    options: {
      css: {
        modules: {
          hashPrefix: pkg.name,
        },
      },
    },
  }),
);
