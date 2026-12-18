import { describe, expect, it } from 'vitest';

import { mergeAppBricks } from './bricks';

describe('mergeAppBricks', () => {
  const catalogue = [
    {
      id: 'arduino:camera',
      name: 'Camera',
      author: 'Arduino',
      description: 'Reads the camera',
      source: 'builtin' as const,
    },
    {
      id: 'acme:lora',
      name: 'LoRa gateway',
      author: 'acme',
      description: 'Sends readings over LoRa',
      source: 'index' as const,
      versions: [{ version: '1.0.0', installed: false }],
    },
  ];

  it('puts the App Bricks first', () => {
    const merged = mergeAppBricks(
      [
        {
          id: 'arduino:camera',
          name: 'Camera',
          author: 'Arduino',
          status: 'installed',
        },
      ],
      catalogue,
    );

    expect(merged.map((brick) => brick.id)).toEqual([
      'arduino:camera',
      'acme:lora',
    ]);
    expect(merged[0]).toMatchObject({ status: 'installed' });
  });

  it('keeps the name, author and description the App Brick has', () => {
    const merged = mergeAppBricks(
      [
        {
          id: 'arduino:camera',
          name: 'Camera v2',
          author: 'Arduino',
          description: 'Reads the camera, version 2',
          status: 'installed',
        },
        {
          id: 'snack:sorter',
          name: 'Sorter',
          author: 'App',
          description: 'Sorts the snacks',
          status: 'installed',
        },
      ],
      catalogue,
    );

    expect(merged[0]).toMatchObject({
      source: 'builtin',
      name: 'Camera v2',
      description: 'Reads the camera, version 2',
    });
    expect(merged[1]).toMatchObject({
      name: 'Sorter',
      author: 'App',
      description: 'Sorts the snacks',
    });
  });

  it('takes the versions from the list for a Brick the board does not have', () => {
    const [merged] = mergeAppBricks(
      [
        {
          id: 'acme:lora',
          name: 'LoRa gateway',
          author: 'acme',
          description: 'Sends readings over LoRa',
          status: 'not_installed',
          version: '1.0.0',
        },
      ],
      catalogue,
    );

    expect(merged).toMatchObject({
      author: 'acme',
      source: 'index',
      status: 'not-installed',
      versions: [{ version: '1.0.0', installed: false }],
    });
  });

  it('takes the name, author and source from the list for a Brick the CLI cannot find', () => {
    const [merged] = mergeAppBricks(
      [
        {
          id: 'arduino:camera',
          name: 'arduino:camera',
          author: '',
          description: '',
          status: 'not_found',
        },
      ],
      catalogue,
    );

    expect(merged).toMatchObject({
      name: 'Camera',
      author: 'Arduino',
      description: 'Reads the camera',
      source: 'builtin' as const,
      status: 'not_found',
    });
  });

  it('takes the description from the list when the App Brick sends none', () => {
    const [merged] = mergeAppBricks(
      [
        {
          id: 'arduino:camera',
          name: 'Camera',
          author: 'Arduino',
          status: 'installed',
        },
      ],
      catalogue,
    );

    expect(merged).toMatchObject({ description: 'Reads the camera' });
  });
});
