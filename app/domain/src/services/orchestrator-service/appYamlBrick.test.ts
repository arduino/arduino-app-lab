import { readAppYamlBrick } from './appYamlBrick';

describe('readAppYamlBrick', () => {
  const appYaml = `name: Garden
bricks:
  - arduino:web_ui
  - acme:camera:
      version: "0.3.1"
      variables:
        RESOLUTION: hd
        FPS: 30
  - acme:lora:
      model: tiny
`;

  it('reads a pin and the variables', () => {
    expect(readAppYamlBrick(appYaml, 'acme:camera')).toEqual({
      version: '0.3.1',
      variables: { RESOLUTION: 'hd', FPS: '30' },
    });
  });

  it('reads a Brick with no pin', () => {
    expect(readAppYamlBrick(appYaml, 'acme:lora')).toEqual({
      version: undefined,
      variables: undefined,
    });
    expect(
      readAppYamlBrick(appYaml, 'arduino:web_ui')?.version,
    ).toBeUndefined();
  });

  it('returns undefined for a Brick the App does not have', () => {
    expect(readAppYamlBrick(appYaml, 'acme:other')).toBeUndefined();
  });

  it('skips an empty item and still finds the next Brick', () => {
    const yaml = `bricks:
  - {}
  - acme:weather:
      version: 1.2.0
`;
    expect(readAppYamlBrick(yaml, 'acme:weather')).toEqual({
      version: '1.2.0',
      variables: undefined,
    });
  });

  it('keeps a variable with no value as an empty string, not "null"', () => {
    const yaml = `bricks:
  - acme:camera:
      variables:
        RESOLUTION:
        FPS: 30
`;
    expect(readAppYamlBrick(yaml, 'acme:camera')?.variables).toEqual({
      RESOLUTION: '',
      FPS: '30',
    });
  });

  it('reads a pin written as a version option, as CLI 0.15.0 writes it', () => {
    const yaml = `bricks:
  - acme:weather:
      version: 1.2.0
  - acme:camera:
      version: 0.3.1
      variables:
        RESOLUTION: hd
`;
    expect(readAppYamlBrick(yaml, 'acme:weather')).toEqual({
      version: '1.2.0',
      variables: undefined,
    });
    expect(readAppYamlBrick(yaml, 'acme:camera')).toEqual({
      version: '0.3.1',
      variables: { RESOLUTION: 'hd' },
    });
  });

  it('reads a version that YAML parses as a number as a string', () => {
    const yaml = `bricks:
  - acme:weather:
      version: 1.2
`;
    expect(readAppYamlBrick(yaml, 'acme:weather')?.version).toBe('1.2');
  });

  it('reads 1.10 as "1.1", as the CLI reads it', () => {
    const yaml = `bricks:
  - acme:weather:
      version: 1.10
      variables:
        THRESHOLD: 1.50
`;
    expect(readAppYamlBrick(yaml, 'acme:weather')).toEqual({
      version: '1.1',
      variables: { THRESHOLD: '1.5' },
    });
  });

  it('reads a plain id as not pinned', () => {
    const yaml = `bricks:
  - acme:weather
`;
    expect(readAppYamlBrick(yaml, 'acme:weather')).toEqual({
      version: undefined,
      variables: undefined,
    });
  });

  it('reads an empty version option as not pinned', () => {
    const yaml = `bricks:
  - acme:weather:
      version:
`;
    expect(readAppYamlBrick(yaml, 'acme:weather')?.version).toBeUndefined();
  });

  it('reads a null version and a null variable as empty, as the CLI does', () => {
    const yaml = `bricks:
  - acme:weather:
      version: null
      variables:
        X: ~
  - acme:camera:
      version: ~
`;
    expect(readAppYamlBrick(yaml, 'acme:weather')).toEqual({
      version: undefined,
      variables: { X: '' },
    });
    expect(readAppYamlBrick(yaml, 'acme:camera')?.version).toBeUndefined();
  });

  it('reads an "id (version)" key as the Brick id, not as a pin', () => {
    const yaml = `bricks:
  - acme:weather (1.2.0)
`;
    expect(readAppYamlBrick(yaml, 'acme:weather')).toBeUndefined();
    expect(readAppYamlBrick(yaml, 'acme:weather (1.2.0)')).toEqual({
      version: undefined,
      variables: undefined,
    });
  });

  it('skips an item with two Brick ids, as the CLI rejects it', () => {
    const yaml = `bricks:
  - acme:weather:
      version: 1.2.0
    acme:camera:
      version: 0.3.1
`;
    expect(readAppYamlBrick(yaml, 'acme:weather')).toBeUndefined();
    expect(readAppYamlBrick(yaml, 'acme:camera')).toBeUndefined();
  });

  it('returns undefined when the file does not parse', () => {
    expect(readAppYamlBrick('bricks: [', 'acme:weather')).toBeUndefined();
  });
});
