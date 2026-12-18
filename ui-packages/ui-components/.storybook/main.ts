import { createReadStream, existsSync } from 'node:fs';
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { StorybookConfig } from '@storybook/react-vite';
import type { Plugin } from 'vite';

const emojiAssetsDir = fileURLToPath(
  new URL('../../../standalone-apps/app-lab-desktop/internal/emoji/assets', import.meta.url),
);

const config: StorybookConfig = {
  stories: ['../lib/**/*.stories.@(js|jsx|ts|tsx)'],
  staticDirs: ['./public'],
  addons: [
    getAbsolutePath("@storybook/addon-links"),
    getAbsolutePath("@storybook/addon-docs"),
  ],
  framework: {
    name: getAbsolutePath("@storybook/react-vite"),
    options: {},
  },
  viteFinal: (config) => ({
    ...config,
    plugins: [...(config.plugins ?? []), emojiAssets()],
  }),
  managerHead: (head) => `
    ${head}
    <link rel="icon" type="image/png" href="/favicon-storybook-arduino.png" />
  `,
};

export default config;

function emojiAssets(): Plugin {
  return {
    name: 'emoji-assets',
    configureServer(server) {
      server.middlewares.use('/emoji-assets', (req, res, next) => {
        const id = (req.url ?? '').slice(1).replaceAll('-fe0f', '');
        const file = [id, id.split('-')[0]]
          .map((candidate) =>
            join(emojiAssetsDir, `emoji_u${candidate.replaceAll('-', '_')}.svg`),
          )
          .find(existsSync);
        if (!file) return next();
        res.setHeader('Content-Type', 'image/svg+xml');
        createReadStream(file).pipe(res);
      });
    },
  };
}

function getAbsolutePath(value: string): any {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
