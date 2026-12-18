import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactElement } from 'react';
import { IntlProvider } from 'react-intl';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  AiModelImpulse,
  BrickDetailModel,
} from '../../../../ai-model/AiModel.type';
import BrickDetail from '../../../BrickDetail';
import { BrickDetailLogic } from '../../../BrickDetail.type';
import { AiModelsTable, AiModelsTableProps } from './AiModelsTable';
import { AiModelsTableTab } from './AiModelsTableTab';
import { AiModelTableName } from './AiModelTableName';

vi.hoisted(() => {
  globalThis.Worker = class {
    addEventListener = vi.fn();
    postMessage = vi.fn();
    terminate = vi.fn();
  } as unknown as typeof Worker;
});

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
});
afterAll(() => vi.unstubAllGlobals());

const model = (
  overrides: Partial<BrickDetailModel> = {},
): BrickDetailModel => ({
  id: 'first',
  name: 'Object detection',
  description: 'Detect objects in images',
  isBuiltIn: false,
  isInstalled: true,
  metadata: { 'source-model-url': 'https://example.com/model' },
  ...overrides,
});

const makeProps = (): AiModelsTableProps => ({
  models: [model(), model({ id: 'second', name: 'Face detection' })],
  onModelSelect: vi.fn(),
  modelActions: {
    diskUsageWarning: vi.fn(),
    downloadEIModel: vi.fn().mockResolvedValue(undefined),
    downloadGenericModel: vi.fn().mockResolvedValue(undefined),
    cancelModelDownload: vi.fn(),
    getDownloadInfo: vi.fn(),
    removeModel: vi.fn().mockResolvedValue(undefined),
    openModelPage: vi.fn(),
    isModelUninstalling: vi.fn().mockReturnValue(false),
    isModelInstalledInApp: vi.fn().mockReturnValue(false),
  },
});

const table = (props: AiModelsTableProps): ReactElement => (
  <IntlProvider locale="en">
    <AiModelsTable {...props} />
  </IntlProvider>
);

describe('AiModelsTable', () => {
  it('keeps cards by default and uses the table only when requested', async () => {
    const props = makeProps();
    const updateModelInUse = vi.fn().mockResolvedValue(undefined);
    const brickDetailLogic: BrickDetailLogic = () => ({
      ...props.modelActions,
      models: props.models,
      brick: {
        id: 'object-detection',
        name: 'Object detection',
        author: 'Arduino',
        compatible_models: props.models.map(({ id, name }) => ({ id, name })),
      },
      isBrickLoading: false,
      isCustomBrick: false,
      readOnly: false,
      isReadOnlyApp: false,
      trainNewModelEnabled: false,
      addHuggingFaceModelEnabled: false,
      onTrainNewModelClick: vi.fn(),
      openExternalLink: vi.fn(),
      updateModelInUse,
    });
    const user = userEvent.setup();
    const detail = (aiModelsView?: 'cards' | 'table'): ReactElement => (
      <IntlProvider locale="en">
        <BrickDetail
          aiModelsView={aiModelsView}
          brickId="object-detection"
          brickDetailLogic={brickDetailLogic}
          selectedTab="aiModels"
        />
      </IntlProvider>
    );
    const { rerender } = render(detail());
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    expect(screen.getByText('Suggested models')).toBeInTheDocument();
    await user.click(screen.getByText('Face detection'));
    expect(updateModelInUse).toHaveBeenCalledExactlyOnceWith('second');
    rerender(detail('table'));
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.queryByText('Suggested models')).not.toBeInTheDocument();
  });

  it('updates the active model when a different installed impulse is chosen', async () => {
    const props = {
      ...makeProps(),
      inUseModelId: 'installed-1',
      models: [
        model({
          id: 'project',
          edgeImpulseProps: {
            projectId: 'project',
            impulses: [
              {
                id: '1',
                name: 'Impulse 1',
                isInstalled: true,
                installedModelId: 'installed-1',
              },
              {
                id: '2',
                name: 'Impulse 2',
                isInstalled: true,
                installedModelId: 'installed-2',
              },
            ],
          },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: /Impulse for Object detection/ }),
    );
    await user.click(screen.getByRole('option', { name: 'Impulse 2' }));
    expect(props.onModelSelect).toHaveBeenCalledExactlyOnceWith('installed-2');
  });

  it('defaults to the first installed impulse when no model is configured', async () => {
    const props = {
      ...makeProps(),
      readOnly: true,
      models: [
        model({
          id: 'project',
          edgeImpulseProps: {
            projectId: 'project',
            impulses: [
              {
                id: '1',
                name: 'Impulse 1',
                isInstalled: true,
                installedModelId: 'installed-model',
                isOutdated: true,
              },
              {
                id: '2',
                name: 'Impulse 2',
                isInstalled: false,
                installedModelId: undefined,
              },
            ],
          },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /Impulse for Object detection/ }),
      ).toHaveTextContent('Impulse 1'),
    );
    expect(
      screen.getByRole('button', { name: 'Update Object detection' }),
    ).toBeEnabled();
    await user.click(
      screen.getByRole('button', { name: 'Options for Object detection' }),
    );
    expect(screen.getByRole('menuitem', { name: 'Uninstall' })).toBeEnabled();
  });

  it('opens model information by keyboard and returns to the table on Escape', async () => {
    const props = {
      ...makeProps(),
      models: [
        model({
          source: 'qualcomm-ai-hub',
          metadata: { 'image-resolution': '416x416' },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));
    const trigger = screen.getByRole('button', {
      name: 'Model card: Object detection',
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    await user.tab();
    await user.tab();
    expect(trigger).toHaveFocus();
    await user.keyboard('{Enter}');
    const information = screen.getByRole('dialog', {
      name: 'Model card: Object detection',
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).not.toHaveFocus();
    expect(
      within(information).getByText('Qualcomm AI Hub'),
    ).toBeInTheDocument();
    expect(within(information).getByText('416x416')).toBeInTheDocument();
    expect(props.modelActions.openModelPage).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() =>
      expect(trigger.closest('tr')?.contains(document.activeElement)).toBe(
        true,
      ),
    );
  });

  it('opens the model card beside the information button', async () => {
    const user = userEvent.setup();
    render(table({ ...makeProps(), models: [model()] }));
    await user.click(
      screen.getByRole('button', { name: 'Model card: Object detection' }),
    );

    expect(screen.getByRole('dialog')).toHaveAttribute(
      'data-placement',
      'right',
    );
  });

  it('shows the Model card tooltip on hover and hides it while the card is open', async () => {
    const user = userEvent.setup();
    render(table({ ...makeProps(), models: [model()] }));
    const trigger = screen.getByRole('button', {
      name: 'Model card: Object detection',
    });

    await user.hover(trigger);
    expect(
      await screen.findByRole('tooltip', { name: 'Model card' }),
    ).toHaveTextContent(/^Model card$/);
    await user.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByRole('tooltip', { name: 'Model card' })).toBeNull();
  });

  it.each([
    {
      source: 'edgeimpulse',
      edgeImpulseProps: { projectId: '123', impulses: [] },
      label: 'Open in Edge Impulse',
      href: 'https://studio.edgeimpulse.com/studio/123',
    },
    {
      source: 'huggingface',
      url: 'https://huggingface.co/arduino/model/resolve/main/model.gguf',
      label: 'Open on Hugging Face',
      href: 'https://huggingface.co/arduino/model',
    },
    {
      source: 'qualcomm-ai-hub',
      url: 'https://aihub.qualcomm.com/models/yolox',
      label: 'Open on Qualcomm AI Hub',
      href: 'https://aihub.qualcomm.com/models/yolox',
    },
    {
      url: 'https://github.com/arduino/models/blob/main/README.md',
      label: 'Open README on GitHub',
      href: 'https://github.com/arduino/models/blob/main/README.md',
    },
    {
      url: 'https://github.com/arduino/models',
      label: 'Open on GitHub',
      href: 'https://github.com/arduino/models',
    },
    {
      url: 'https://example.com/model',
      label: 'Model card',
      href: 'https://example.com/model',
    },
    {
      url: 'https://constructor/model',
      label: 'Model card',
      href: 'https://constructor/model',
    },
  ])(
    'labels the external destination $href as $label and delegates opening to the app',
    async ({ label, href, ...overrides }) => {
      const props = { ...makeProps(), models: [model(overrides)] };
      const user = userEvent.setup();
      render(table(props));
      await user.click(
        screen.getByRole('button', { name: 'Model card: Object detection' }),
      );
      const link = within(screen.getByRole('dialog')).getByRole('link', {
        name: label,
      });

      expect(link).toHaveAttribute('href', href);
      await user.click(link);

      expect(props.modelActions.openModelPage).toHaveBeenCalledOnce();
      expect(props.onModelSelect).not.toHaveBeenCalled();
    },
  );

  it.each([
    {
      modelOverrides: { isInstalled: true },
      inUseModelId: 'first',
      isReadOnlyApp: false,
      status: 'In use',
    },
    {
      modelOverrides: { isBuiltIn: true, isInstalled: false },
      inUseModelId: 'first',
      isReadOnlyApp: false,
      status: 'In use',
    },
    {
      modelOverrides: { isInstalled: false },
      inUseModelId: 'first',
      isReadOnlyApp: true,
      status: 'In use',
    },
  ])(
    'shows $status above the model name in the information header',
    async ({ modelOverrides, inUseModelId, isReadOnlyApp, status }) => {
      const props = makeProps();
      const user = userEvent.setup();
      render(
        table({
          ...props,
          models: [model(modelOverrides)],
          inUseModelId,
          isReadOnlyApp,
        }),
      );
      await user.click(
        screen.getByRole('button', { name: 'Model card: Object detection' }),
      );
      const header = screen.getByRole('dialog').querySelector('header')!;

      expect(within(header).getByText(status)).toBeVisible();
    },
  );

  it.each([
    {
      context: 'an installed model not in use',
      readOnly: false,
      inUseModelId: 'second',
    },
    {
      context: 'an app without a configured model',
      readOnly: false,
      inUseModelId: undefined,
    },
    { context: 'Bricks Manager', readOnly: true, inUseModelId: undefined },
  ])('omits header tags for $context', async ({ readOnly, inUseModelId }) => {
    const user = userEvent.setup();
    render(
      table({ ...makeProps(), models: [model()], readOnly, inUseModelId }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Model card: Object detection' }),
    );
    const header = screen.getByRole('dialog').querySelector('header')!;

    expect(within(header).queryByText(/^(In use|Not in use)$/)).toBeNull();
  });

  it('recognizes the model in use through its installed Edge Impulse impulse', async () => {
    const props = makeProps();
    const user = userEvent.setup();
    render(
      table({
        ...props,
        inUseModelId: 'installed-model',
        models: [
          model({
            isInstalled: true,
            edgeImpulseProps: {
              projectId: '123',
              impulses: [
                {
                  id: 'first',
                  name: 'Not installed',
                  isInstalled: false,
                  installedModelId: undefined,
                },
                {
                  id: 'second',
                  name: 'Installed',
                  isInstalled: true,
                  installedModelId: 'installed-model',
                },
              ],
            },
          }),
        ],
      }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Model card: Object detection' }),
    );
    const header = screen.getByRole('dialog').querySelector('header')!;

    expect(within(header).getByText('In use')).toBeVisible();
  });

  it('shows all supported information without exposing internal metadata', async () => {
    const props = {
      ...makeProps(),
      models: [
        model({
          source: 'huggingface',
          size: 3 * 1024 ** 3,
          metadata: {
            runtime: 'llama.cpp',
            publisher: 'Arduino',
            'image-resolution': '416x416',
            'source-model-url': 'https://example.com/model',
            'ei-project-id': 'private-project-id',
          },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: 'Model card: Object detection' }),
    );
    const information = screen.getByRole('dialog', {
      name: 'Model card: Object detection',
    });

    expect(within(information).getByRole('heading')).toHaveTextContent(
      'Object detection',
    );
    for (const value of [
      'Hugging Face',
      'llama.cpp',
      'Arduino',
      '416x416',
      '3 GB',
    ]) {
      expect(within(information).getByText(value)).toBeInTheDocument();
    }
    expect(within(information).queryByText('private-project-id')).toBeNull();
  });

  it('shows the impulse selected in the table and the new one after a change', async () => {
    const impulse = (id: string): AiModelImpulse => ({
      id,
      name: `Impulse ${id}`,
      isInstalled: true,
      installedModelId: `installed-${id}`,
    });
    const props = {
      ...makeProps(),
      inUseModelId: 'installed-1',
      models: [
        model({
          source: 'edgeimpulse',
          edgeImpulseProps: {
            projectId: 'project',
            impulses: [impulse('1'), impulse('2')],
          },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));
    const openCard = (): Promise<void> =>
      user.click(
        screen.getByRole('button', { name: 'Model card: Object detection' }),
      );
    const field = (): HTMLElement | null =>
      within(screen.getByRole('dialog', { name: /Model card/ }))
        .getByText('Impulse')
        .closest('div');

    await openCard();
    expect(field()).toHaveTextContent('Impulse 1');
    await user.click(
      screen.getByRole('button', { name: /Impulse for Object detection/ }),
    );
    await user.click(screen.getByRole('option', { name: 'Impulse 2' }));
    await openCard();
    expect(field()).toHaveTextContent('Impulse 2');
  });

  it.each([
    { backend: 'qnn', shown: 'NPU' },
    { backend: 'gpu', shown: 'gpu' },
  ])(
    'shows the $backend acceleration backend as $shown',
    async ({ backend, shown }) => {
      const props = {
        ...makeProps(),
        models: [model({ metadata: { hw_acceleration_backend: backend } })],
      };
      const user = userEvent.setup();
      render(table(props));
      await user.click(
        screen.getByRole('button', { name: 'Model card: Object detection' }),
      );
      const field = within(screen.getByRole('dialog'))
        .getByText('Acceleration')
        .closest('div');

      expect(field).toHaveTextContent(`Acceleration${shown}`);
    },
  );

  it.each([
    { context: 'a built-in Edge Impulse model', edgeImpulseProps: undefined },
    {
      context: 'a personal Edge Impulse project',
      edgeImpulseProps: { projectId: 'project', impulses: [] },
    },
  ])('omits Size for $context', async ({ edgeImpulseProps }) => {
    const props = {
      ...makeProps(),
      models: [
        model({ source: 'edgeimpulse', size: 3 * 1024 ** 3, edgeImpulseProps }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: 'Model card: Object detection' }),
    );
    const information = screen.getByRole('dialog');

    expect(within(information).getByText('Edge Impulse')).toBeInTheDocument();
    expect(within(information).queryByText('Size')).toBeNull();
    expect(within(information).queryByText('3 GB')).toBeNull();
  });

  it('omits the impulse field for a model with a single impulse', async () => {
    const props = {
      ...makeProps(),
      models: [
        model({
          source: 'edgeimpulse',
          edgeImpulseProps: {
            projectId: 'project',
            impulses: [
              {
                id: '1',
                name: 'Only impulse',
                isInstalled: true,
                installedModelId: 'installed-1',
              },
            ],
          },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: 'Model card: Object detection' }),
    );
    const information = screen.getByRole('dialog');

    expect(within(information).queryByText('Impulse')).toBeNull();
    expect(within(information).queryByText('Only impulse')).toBeNull();
  });

  it('omits unavailable information and model links when no URL is provided', async () => {
    const props = {
      ...makeProps(),
      models: [model({ description: '', metadata: {} })],
    };
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: 'Model card: Object detection' }),
    );
    const information = screen.getByRole('dialog');

    expect(within(information).queryByText('Description')).toBeNull();
    expect(information.querySelector('dl')).toBeNull();
    expect(
      within(information).queryByRole('link', { name: 'Model card' }),
    ).toBeNull();
  });

  it('opens a second model information panel with one click, keeps the first open and keeps row selection unchanged', async () => {
    const props = makeProps();
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: 'Model card: Object detection' }),
    );
    await user.click(
      screen.getByRole('button', {
        name: 'Model card: Face detection',
        hidden: true,
      }),
    );

    expect(screen.getAllByRole('dialog')).toHaveLength(2);
    expect(
      screen.getByRole('dialog', { name: 'Model card: Object detection' }),
    ).toBeVisible();
    expect(
      screen.getByRole('dialog', { name: 'Model card: Face detection' }),
    ).toBeVisible();
    expect(props.onModelSelect).not.toHaveBeenCalled();
  });

  it.each([
    { scrollWidth: 180, isTruncated: false },
    { scrollWidth: 400, isTruncated: true },
  ])(
    'shows the full name tooltip only when truncated: $isTruncated',
    async ({ scrollWidth, isTruncated }) => {
      const name = 'General purpose object detection - YoloX';
      const scrollWidthMock = vi
        .spyOn(HTMLElement.prototype, 'scrollWidth', 'get')
        .mockReturnValue(scrollWidth);
      const clientWidthMock = vi
        .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
        .mockReturnValue(200);
      try {
        const user = userEvent.setup();
        render(
          <IntlProvider locale="en">
            <AiModelTableName
              name={name}
              fullName={name}
              isInUse={false}
              isInstalled
            />
          </IntlProvider>,
        );
        const label = screen.getByText(name);
        expect(label).not.toHaveAttribute('title');
        await act(async () => {
          await user.hover(label);
          await new Promise((resolve) => setTimeout(resolve, 350));
        });

        if (isTruncated) {
          await waitFor(() => {
            expect(screen.getByRole('tooltip', { name })).toBeVisible();
          });
          await user.unhover(label);
          await waitFor(() => {
            expect(
              screen.queryByRole('tooltip', { name }),
            ).not.toBeInTheDocument();
          });
          return;
        }

        expect(screen.queryByRole('tooltip', { name })).not.toBeInTheDocument();
      } finally {
        scrollWidthMock.mockRestore();
        clientWidthMock.mockRestore();
      }
    },
  );

  it('reuses 200 unchanged rows when the parent rerenders', () => {
    const props = {
      ...makeProps(),
      models: Array.from({ length: 200 }, (_, index) =>
        model({ id: String(index), name: `Model ${index}` }),
      ),
    };
    const { rerender } = render(table(props));
    vi.mocked(props.modelActions.isModelUninstalling).mockClear();
    rerender(table(props));
    expect(props.modelActions.isModelUninstalling).not.toHaveBeenCalled();
  }, 15000); // The root suite mounts these controls in jsdom alongside the other workspaces.

  it('keeps the configured example impulse fixed when its ID arrives after the models', () => {
    const props = {
      ...makeProps(),
      isReadOnlyApp: true,
      models: [
        model({
          id: 'project',
          edgeImpulseProps: {
            projectId: 'project',
            impulses: [
              {
                id: '1',
                name: 'Impulse 1',
                isInstalled: true,
                installedModelId: 'installed-1',
              },
              {
                id: '2',
                name: 'Impulse 2',
                isInstalled: true,
                installedModelId: 'installed-2',
              },
            ],
          },
        }),
      ],
    };
    const { rerender } = render(table(props));
    rerender(table({ ...props, inUseModelId: 'installed-2' }));
    const trigger = screen.getByRole('button', {
      name: /Impulse for Object detection/,
    });
    expect(trigger).toHaveTextContent('Impulse 2');
    expect(trigger).toBeDisabled();
  });

  it('chooses an available impulse when refresh removes the previous choice', async () => {
    const props = {
      ...makeProps(),
      models: [
        model({
          id: 'project',
          edgeImpulseProps: {
            projectId: 'project',
            impulses: [
              {
                id: '1',
                name: 'Impulse 1',
                isInstalled: false,
                installedModelId: undefined,
              },
            ],
          },
        }),
      ],
    };
    const user = userEvent.setup();
    const { rerender } = render(table(props));
    rerender(
      table({
        ...props,
        models: [
          model({
            id: 'project',
            edgeImpulseProps: {
              projectId: 'project',
              impulses: [
                {
                  id: '2',
                  name: 'Impulse 2',
                  isInstalled: false,
                  installedModelId: undefined,
                },
              ],
            },
          }),
        ],
      }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Download Object detection' }),
    );
    expect(props.modelActions.downloadEIModel).toHaveBeenCalledWith(
      'project',
      '2',
    );
  });

  it('renders model columns, missing values and an accessible actions heading', () => {
    render(table(makeProps()));
    expect(
      screen.getAllByRole('columnheader').map((node) => node.textContent),
    ).toEqual(['Model', 'Source', 'Runtime', 'Publisher', 'Size', 'Actions']);
    const row = screen
      .getByRole('radio', { name: 'Object detection' })
      .closest('tr')!;
    expect(within(row).getAllByText('—')).toHaveLength(4);
  });

  it.each([
    { modelColumnMinWidth: undefined, expectedMinWidth: '240' },
    { modelColumnMinWidth: 320, expectedMinWidth: '320' },
  ])(
    'sizes the columns as the design: Model fills from $expectedMinWidth, the others are fixed',
    ({ modelColumnMinWidth, expectedMinWidth }) => {
      render(table({ ...makeProps(), modelColumnMinWidth }));
      const [modelHeader, ...otherHeaders] =
        screen.getAllByRole('columnheader');
      expect(modelHeader).toHaveAttribute(
        'data-table-column-min-width',
        expectedMinWidth,
      );
      expect(modelHeader).not.toHaveAttribute('data-table-column-fixed');
      otherHeaders.forEach((header) =>
        expect(header).toHaveAttribute('data-table-column-fixed'),
      );
    },
  );

  it.each([
    {
      source: 'qualcomm-ai-hub',
      sourceLabel: 'Qualcomm AI Hub',
      publisher: 'Acme',
      size: '3 GB',
    },
    {
      source: 'huggingface',
      sourceLabel: 'Hugging Face',
      publisher: 'Acme',
      size: '3 GB',
    },
    {
      source: 'edgeimpulse',
      sourceLabel: 'Edge Impulse',
      publisher: 'Acme',
      size: '3 GB',
    },
  ])(
    'renders separate Source and Runtime columns with the publisher and size for $sourceLabel',
    ({ source, sourceLabel, publisher, size }) => {
      const sourceModel = model({
        source,
        metadata: { runtime: 'Model runtime', publisher: 'Acme' },
        size: 3 * 1024 ** 3,
      });
      if (source === 'edgeimpulse') {
        sourceModel.edgeImpulseProps = {
          projectId: 'project',
          impulses: [
            {
              id: 'impulse',
              name: 'Impulse',
              isInstalled: true,
              installedModelId: 'first',
            },
          ],
        };
      }
      render(table({ ...makeProps(), models: [sourceModel] }));
      const row = screen
        .getByRole('radio', { name: 'Object detection' })
        .closest('tr')!;
      const cells = within(row).getAllByRole('gridcell');

      expect(cells.slice(0, 4).map((cell) => cell.textContent)).toEqual([
        sourceLabel,
        'Model runtime',
        publisher,
        size,
      ]);
      if (source !== 'edgeimpulse') {
        expect(
          within(row).getByRole('button', {
            name: 'Model card: Object detection',
          }),
        ).toBeInTheDocument();
      }
    },
  );

  it.each([
    {
      context: 'a built-in model in an example',
      isReadOnlyApp: true,
      modelOverrides: { isBuiltIn: true, isInstalled: false },
    },
    {
      context: 'a model without a downloadable source',
      isReadOnlyApp: false,
      modelOverrides: { metadata: {} },
    },
  ])(
    'leaves action cells empty for $context',
    ({ isReadOnlyApp, modelOverrides }) => {
      render(
        table({
          ...makeProps(),
          inUseModelId: 'first',
          isReadOnlyApp,
          models: [model(modelOverrides)],
        }),
      );
      const row = screen
        .getByRole('radio', { name: 'Object detection' })
        .closest('tr')!;
      const actionCell = within(row).getAllByRole('gridcell').at(-1);

      expect(actionCell).toBeEmptyDOMElement();
      expect(within(row).getAllByText('—')).toHaveLength(4);
    },
  );

  it('selects an installed model without selecting when its information button is pressed', async () => {
    const props = makeProps();
    const user = userEvent.setup();
    render(table(props));
    await user.click(screen.getByRole('radio', { name: 'Face detection' }));
    expect(props.onModelSelect).toHaveBeenCalledExactlyOnceWith('second');
    vi.mocked(props.onModelSelect!).mockClear();
    await user.click(
      screen.getByRole('button', { name: 'Model card: Face detection' }),
    );
    expect(props.modelActions.openModelPage).not.toHaveBeenCalled();
    await user.click(
      within(screen.getByRole('dialog')).getByRole('link', {
        name: 'Model card',
      }),
    );
    expect(props.modelActions.openModelPage).toHaveBeenCalledWith('second');
    expect(props.onModelSelect).not.toHaveBeenCalled();
  });

  it('keeps a built-in model selectable when uninstall activity is not allowed', async () => {
    const props = { ...makeProps(), models: [model({ isBuiltIn: true })] };
    vi.mocked(props.modelActions.isModelUninstalling).mockReturnValue(true);
    const user = userEvent.setup();
    render(table(props));

    const radio = screen.getByRole('radio', { name: 'Object detection' });
    expect(radio).toBeEnabled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    await user.click(radio);
    expect(props.onModelSelect).toHaveBeenCalledExactlyOnceWith('first');
  });

  it('hides selection in Bricks Manager and keeps download actions available', async () => {
    const props = {
      ...makeProps(),
      readOnly: true,
      models: [model({ isInstalled: false })],
    };
    const user = userEvent.setup();
    render(table(props));
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Download Object detection' }),
    );
    expect(props.modelActions.downloadGenericModel).toHaveBeenCalledWith(
      'first',
    );
    expect(props.onModelSelect).not.toHaveBeenCalled();
  });

  it('dims only the name of a not-installed model in a user app', () => {
    const props = {
      ...makeProps(),
      models: [model({ isInstalled: false })],
    };
    render(table(props));
    const radio = screen.getByRole('radio', { name: 'Object detection' });
    const row = radio.closest('tr')!;

    expect(row).not.toHaveAttribute('data-disabled');
    expect(row).not.toHaveAttribute('aria-disabled', 'true');
    expect(
      within(row).getByText('Object detection', { selector: 'span' }),
    ).toHaveAttribute('data-not-installed');
    expect(radio).toBeDisabled();
  });

  it('warns about an Edge Impulse model with no impulse and blocks its download', async () => {
    const props = {
      ...makeProps(),
      models: [
        model({
          id: 'project',
          isInstalled: false,
          edgeImpulseProps: { projectId: 'project', impulses: [] },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));

    expect(
      screen.getByRole('radio', { name: 'Object detection' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Download Object detection' }),
    ).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: 'Options for Object detection' }),
    ).not.toBeInTheDocument();
    const warning = screen.getByRole('button', { name: 'Missing impulse' });
    await user.hover(warning);
    expect(
      await screen.findByRole('tooltip', { name: 'Missing impulse' }),
    ).toHaveTextContent('Missing impulse');
  });

  it('asks to download a not-installed model before selecting it', async () => {
    const props = {
      ...makeProps(),
      models: [model({ isInstalled: false })],
    };
    const user = userEvent.setup();
    render(table(props));

    await user.hover(screen.getByRole('radio', { name: 'Object detection' }));
    expect(
      await screen.findByRole('tooltip', { name: 'Download model to select.' }),
    ).toHaveTextContent('Download model to select.');
  });

  it('keeps an example model fixed and enables installation only for that model', () => {
    const props = {
      ...makeProps(),
      isReadOnlyApp: true,
      inUseModelId: 'first',
      models: [
        model({ isInstalled: false }),
        model({ id: 'second', name: 'Face detection', isInstalled: false }),
      ],
    };
    render(table(props));
    expect(
      screen.getByRole('radio', { name: 'Object detection' }),
    ).toBeChecked();
    expect(
      screen
        .getAllByRole('radio')
        .every((radio) => radio.hasAttribute('disabled')),
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Download Object detection' }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: 'Download Face detection' }),
    ).not.toBeInTheDocument();
  });

  it('locks every row of an Inspirations app or release', () => {
    const props = {
      ...makeProps(),
      isReadOnlyApp: true,
      isLockedApp: true,
      inUseModelId: 'first',
      models: [
        model({ isInstalled: true }),
        model({ id: 'second', name: 'Face detection', isInstalled: true }),
      ],
    };
    render(
      <IntlProvider locale="en">
        <AiModelsTableTab
          {...props}
          addHuggingFaceModelEnabled
          trainNewModelEnabled
          onTrainNewModelClick={vi.fn()}
        />
      </IntlProvider>,
    );

    expect(screen.queryByText('Select model')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Add model' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: 'Object detection' }),
    ).toBeChecked();
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
      const row = radio.closest('tr')!;
      const isRowDisabled =
        row.hasAttribute('data-disabled') ||
        row.getAttribute('aria-disabled') === 'true';
      expect(isRowDisabled).toBe(true);
    }
    expect(
      screen.queryByRole('button', { name: /^Download / }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Options for / }),
    ).not.toBeInTheDocument();
  });

  it('keeps a missing in-use model downloadable in an Inspirations app or release', () => {
    const props = {
      ...makeProps(),
      isReadOnlyApp: true,
      isLockedApp: true,
      inUseModelId: 'first',
      models: [
        model({ isInstalled: false }),
        model({ id: 'second', name: 'Face detection', isInstalled: true }),
      ],
    };
    render(table(props));

    const isRowDisabled = (name: string): boolean => {
      const row = screen.getByRole('radio', { name }).closest('tr')!;
      return (
        row.hasAttribute('data-disabled') ||
        row.getAttribute('aria-disabled') === 'true'
      );
    };
    expect(
      screen.getByRole('radio', { name: 'Object detection' }),
    ).toBeChecked();
    expect(isRowDisabled('Object detection')).toBe(false);
    expect(isRowDisabled('Face detection')).toBe(true);
    expect(
      screen.getByRole('button', {
        name: 'Model in use is not installed. Download it again to run the example.',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Download Object detection' }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: 'Download Face detection' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Options for / }),
    ).not.toBeInTheDocument();
  });

  it.each([
    { origin: 'generic', modelOverrides: {} },
    {
      origin: 'Edge Impulse',
      modelOverrides: {
        id: 'project',
        edgeImpulseProps: {
          projectId: 'project',
          impulses: [
            {
              id: 'impulse',
              name: 'Configured impulse',
              isInstalled: false,
              installedModelId: undefined,
              downloadModelId: 'first',
            },
          ],
        },
      },
    },
  ])(
    'warns that the configured $origin example model needs downloading on hover and focus',
    async ({ modelOverrides }) => {
      const warningMessage =
        'Model in use is not installed. Download it again to run the example.';
      const props = {
        ...makeProps(),
        isReadOnlyApp: true,
        inUseModelId: 'first',
        models: [model({ isInstalled: false, ...modelOverrides })],
      };
      const user = userEvent.setup();
      render(table(props));

      expect(
        screen.getByRole('radio', { name: 'Object detection' }),
      ).toBeChecked();
      expect(
        screen.getByRole('button', { name: 'Download Object detection' }),
      ).toBeEnabled();
      const warning = screen.getByRole('button', { name: warningMessage });
      await user.hover(warning);
      expect(
        await screen.findByRole('tooltip', { name: warningMessage }),
      ).toHaveTextContent(warningMessage);
      await user.unhover(warning);
      await waitFor(() =>
        expect(
          screen.queryByRole('tooltip', { name: warningMessage }),
        ).not.toBeInTheDocument(),
      );

      act(() => warning.focus());
      expect(warning).toHaveFocus();
      expect(
        await screen.findByRole('tooltip', { name: warningMessage }),
      ).toHaveTextContent(warningMessage);
    },
  );

  it.each([
    { origin: 'generic', modelOverrides: {} },
    {
      origin: 'Edge Impulse',
      modelOverrides: {
        id: 'project',
        edgeImpulseProps: {
          projectId: 'project',
          impulses: [
            {
              id: 'impulse',
              name: 'Configured impulse',
              isInstalled: false,
              installedModelId: undefined,
              downloadModelId: 'first',
            },
          ],
        },
      },
    },
    {
      origin: 'linked Edge Impulse',
      modelOverrides: {
        id: 'project',
        edgeImpulseProps: {
          projectId: 'project',
          impulses: [
            {
              id: 'impulse',
              name: 'Configured impulse',
              isInstalled: false,
              installedModelId: undefined,
              modelId: 'first',
            },
          ],
        },
      },
    },
  ])(
    'keeps the configured $origin model selected and warns when it is not installed in a user app',
    ({ modelOverrides }) => {
      const props = {
        ...makeProps(),
        inUseModelId: 'first',
        models: [model({ isInstalled: false, ...modelOverrides })],
      };
      render(table(props));

      const radio = screen.getByRole('radio', { name: 'Object detection' });
      expect(radio).toBeChecked();
      expect(radio).toBeEnabled();
      expect(
        screen.getByRole('button', { name: 'Download Object detection' }),
      ).toBeEnabled();
      expect(
        screen.getByRole('button', {
          name: 'Model in use is not installed. Download it again or select another model to run the App.',
        }),
      ).toBeInTheDocument();
    },
  );

  it.each([
    {
      state: 'installed',
      isInstalled: true,
      isDownloading: false,
      isUninstalling: false,
      inUseModelId: 'first',
    },
    {
      state: 'downloading',
      isInstalled: false,
      isDownloading: true,
      isUninstalling: false,
      inUseModelId: 'first',
    },
    {
      state: 'uninstalling',
      isInstalled: false,
      isDownloading: false,
      isUninstalling: true,
      inUseModelId: 'first',
    },
    {
      state: 'not configured',
      isInstalled: false,
      isDownloading: false,
      isUninstalling: false,
      inUseModelId: 'other',
    },
  ])(
    'omits the missing-model warning when the example model is $state',
    ({ isInstalled, isDownloading, isUninstalling, inUseModelId }) => {
      const props = makeProps();
      vi.mocked(props.modelActions.getDownloadInfo).mockReturnValue({
        isDownloading,
        percentage: 48,
      });
      vi.mocked(props.modelActions.isModelUninstalling).mockReturnValue(
        isUninstalling,
      );
      render(
        table({
          ...props,
          isReadOnlyApp: true,
          inUseModelId,
          models: [model({ isInstalled })],
        }),
      );

      expect(
        screen.queryByRole('button', {
          name: 'Model in use is not installed. Download it again to run the example.',
        }),
      ).not.toBeInTheDocument();
    },
  );

  it('disables other example rows while keeping their model information available', async () => {
    const props = {
      ...makeProps(),
      isReadOnlyApp: true,
      inUseModelId: 'first',
    };
    const user = userEvent.setup();
    render(table(props));
    const row = screen
      .getByRole('radio', { name: 'Face detection' })
      .closest('tr')!;
    const isRowDisabled =
      row.hasAttribute('data-disabled') ||
      row.getAttribute('aria-disabled') === 'true';

    expect(isRowDisabled).toBe(true);
    await user.click(
      within(row).getByRole('button', { name: 'Model card: Face detection' }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('link', {
        name: 'Model card',
      }),
    );
    expect(props.modelActions.openModelPage).toHaveBeenCalledExactlyOnceWith(
      'second',
    );
    expect(props.onModelSelect).not.toHaveBeenCalled();
  });

  it('does not warn about the configured model when another uninstalled impulse is selected in an editable app', async () => {
    const props = {
      ...makeProps(),
      inUseModelId: 'installed-1',
      models: [
        model({
          id: 'project',
          edgeImpulseProps: {
            projectId: 'project',
            impulses: [
              {
                id: '1',
                name: 'Impulse 1',
                isInstalled: true,
                installedModelId: 'installed-1',
              },
              {
                id: '2',
                name: 'Impulse 2',
                isInstalled: false,
                installedModelId: undefined,
              },
            ],
          },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: /Impulse for Object detection/ }),
    );
    await user.click(
      screen.getByRole('option', { name: 'Impulse 2 Download needed' }),
    );

    expect(
      screen.getByRole('button', { name: 'Download Object detection' }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('button', {
        name: /^Model in use is not installed/,
      }),
    ).not.toBeInTheDocument();
    expect(props.onModelSelect).not.toHaveBeenCalled();
  });

  it('shows a built-in model as selected when it is configured on the brick', () => {
    render(
      table({
        ...makeProps(),
        inUseModelId: 'first',
        models: [model({ isInstalled: false, isBuiltIn: true })],
      }),
    );
    expect(
      screen.getByRole('radio', { name: 'Object detection' }),
    ).toBeChecked();
    expect(
      screen.queryByRole('button', { name: /Download|Options/ }),
    ).not.toBeInTheDocument();
  });

  it.each([
    {
      context: 'a generic model that is not installed',
      modelOverrides: { isInstalled: false },
      informationModelId: 'first',
    },
    {
      context: 'an Edge Impulse project that is not installed',
      modelOverrides: {
        id: 'project',
        isInstalled: false,
        edgeImpulseProps: {
          projectId: 'project',
          impulses: [
            {
              id: 'impulse',
              name: 'Impulse',
              isInstalled: false,
              installedModelId: undefined,
            },
          ],
        },
      },
      informationModelId: 'project',
    },
    {
      context: 'a preinstalled Arduino model',
      modelOverrides: { source: 'arduino', isBuiltIn: true },
      informationModelId: 'first',
    },
  ])(
    'omits Options for $context and keeps Model card available',
    async ({ modelOverrides, informationModelId }) => {
      const props = { ...makeProps(), models: [model(modelOverrides)] };
      const user = userEvent.setup();
      render(table(props));

      expect(
        screen.queryByRole('button', { name: 'Options for Object detection' }),
      ).not.toBeInTheDocument();
      await user.click(
        screen.getByRole('button', { name: 'Model card: Object detection' }),
      );
      await user.click(within(screen.getByRole('dialog')).getByRole('link'));
      expect(props.modelActions.openModelPage).toHaveBeenCalled();
      expect(vi.mocked(props.modelActions.openModelPage).mock.calls[0][0]).toBe(
        informationModelId,
      );
      expect(props.onModelSelect).not.toHaveBeenCalled();
    },
  );

  it('explains low available space while keeping Download enabled', async () => {
    const props = {
      ...makeProps(),
      isReadOnlyApp: true,
      inUseModelId: 'first',
      models: [model({ isInstalled: false, size: 512 * 1024 ** 2 })],
    };
    vi.mocked(props.modelActions.diskUsageWarning).mockReturnValue({
      used: '62.60',
      total: '64.00',
      available: '0.90',
      severity: 'warning',
    });
    const user = userEvent.setup();
    render(table(props));
    const download = screen.getByRole('button', {
      name: 'Download Object detection',
    });
    expect(download).toBeEnabled();
    const label = 'Available: 0.9 GB (low space)';
    await user.click(screen.getByRole('button', { name: label }));
    expect(
      await screen.findByRole('tooltip', { name: label }),
    ).toHaveTextContent(label);
    expect(
      screen.queryByRole('button', {
        name: 'Model in use is not installed. Download it again to run the example.',
      }),
    ).not.toBeInTheDocument();
    await user.click(download);
    expect(
      props.modelActions.downloadGenericModel,
    ).toHaveBeenCalledExactlyOnceWith('first');
  });

  it.each([false, true])(
    'warns and still downloads when space is insufficient with impulse select=%s',
    async (hasImpulseSelect) => {
      const pendingModel = model({ isInstalled: false, size: 3 * 1024 ** 3 });
      if (hasImpulseSelect) {
        pendingModel.id = 'project';
        pendingModel.edgeImpulseProps = {
          projectId: 'project',
          impulses: [
            {
              id: 'first',
              name: 'Impulse 1',
              isInstalled: false,
              installedModelId: undefined,
            },
            {
              id: 'second',
              name: 'Impulse 2',
              isInstalled: false,
              installedModelId: undefined,
            },
          ],
        };
      }
      const props = { ...makeProps(), readOnly: true, models: [pendingModel] };
      vi.mocked(props.modelActions.diskUsageWarning).mockReturnValue({
        used: '62.00',
        total: '64.00',
        available: '2.00',
        severity: 'error',
      });
      const user = userEvent.setup();
      render(table(props));
      const download = screen.getByRole('button', {
        name: 'Download Object detection',
      });
      expect(download).toBeEnabled();
      if (hasImpulseSelect) {
        expect(download.querySelector('svg')).toBeInTheDocument();
        expect(
          within(download).queryByText('Download', { exact: true }),
        ).not.toBeInTheDocument();
        expect(
          screen.getByRole('button', { name: /Impulse for Object detection/ }),
        ).toBeInTheDocument();
      } else {
        expect(
          within(download).getByText('Download', { exact: true }),
        ).toBeInTheDocument();
        expect(download.querySelector('svg')).not.toBeInTheDocument();
      }
      await user.click(download);
      if (hasImpulseSelect) {
        expect(
          props.modelActions.downloadEIModel,
        ).toHaveBeenCalledExactlyOnceWith('project', 'first');
        expect(props.modelActions.downloadGenericModel).not.toHaveBeenCalled();
      } else {
        expect(
          props.modelActions.downloadGenericModel,
        ).toHaveBeenCalledExactlyOnceWith('first');
        expect(props.modelActions.downloadEIModel).not.toHaveBeenCalled();
      }
      const label = 'Available: 2 GB, not enough space';
      await user.click(screen.getByRole('button', { name: label }));
      expect(
        await screen.findByRole('tooltip', { name: label }),
      ).toHaveTextContent(label);
    },
  );

  it('hides storage alerts during a download and keeps Stop enabled', async () => {
    const props = {
      ...makeProps(),
      models: [model({ isInstalled: false, size: 3 * 1024 ** 3 })],
    };
    vi.mocked(props.modelActions.diskUsageWarning).mockReturnValue({
      used: '62.00',
      total: '64.00',
      available: '2.00',
      severity: 'error',
    });
    vi.mocked(props.modelActions.getDownloadInfo).mockReturnValue({
      isDownloading: true,
      percentage: 25,
    });
    const user = userEvent.setup();
    render(table(props));
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Downloading (25%)');
    expect(
      screen.queryByRole('button', { name: /^Available:/ }),
    ).not.toBeInTheDocument();
    const stop = screen.getByRole('button', {
      name: 'Stop downloading Object detection',
    });
    expect(stop).toBeEnabled();
    await user.click(stop);
    expect(
      props.modelActions.cancelModelDownload,
    ).toHaveBeenCalledExactlyOnceWith('first');
  });

  it('downloads the chosen impulse without selecting an uninstalled impulse', async () => {
    const props = {
      ...makeProps(),
      inUseModelId: 'installed-1',
      models: [
        model({
          id: 'project',
          edgeImpulseProps: {
            projectId: 'project',
            impulses: [
              {
                id: '1',
                name: 'Impulse 1',
                isInstalled: true,
                installedModelId: 'installed-1',
              },
              {
                id: '2',
                name: 'Impulse 2',
                isInstalled: false,
                installedModelId: undefined,
              },
            ],
          },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: /Impulse for Object detection/ }),
    );
    expect(screen.getByRole('option', { name: 'Impulse 1' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.click(
      screen.getByRole('option', { name: 'Impulse 2 Download needed' }),
    );
    await user.click(
      screen.getByRole('button', { name: /Impulse for Object detection/ }),
    );
    expect(
      screen.getByRole('option', { name: 'Impulse 2 Download needed' }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'Impulse 1' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
    await user.keyboard('{Escape}');
    expect(props.onModelSelect).not.toHaveBeenCalled();
    expect(
      screen.getByRole('radio', { name: 'Object detection' }),
    ).toBeDisabled();
    await user.click(
      screen.getByRole('button', { name: 'Download Object detection' }),
    );
    expect(props.modelActions.downloadEIModel).toHaveBeenCalledExactlyOnceWith(
      'project',
      '2',
    );
    expect(props.onModelSelect).not.toHaveBeenCalled();
  });

  it('handles the rejection of a failed Edge Impulse download', async () => {
    let thenSpy: ReturnType<typeof vi.spyOn> | undefined;
    const downloadCalls: string[][] = [];
    const props = makeProps();
    // A plain function: `vi.fn()` attaches its own handlers to a returned
    // promise to record `settledResults`, which would hide a missing catch.
    props.modelActions.downloadEIModel = (
      projectId: string,
      impulseId: string,
    ): Promise<void> => {
      downloadCalls.push([projectId, impulseId]);
      const failedDownload = Promise.reject(new Error('incomplete impulse'));
      // `catch(handler)` calls `then(undefined, handler)`, so this sees both.
      thenSpy = vi.spyOn(failedDownload, 'then');
      return failedDownload;
    };
    props.models = [
      model({
        id: 'project',
        isInstalled: false,
        edgeImpulseProps: {
          projectId: 'project',
          impulses: [
            {
              id: '1',
              name: 'Impulse 1',
              isInstalled: false,
              installedModelId: undefined,
            },
          ],
        },
      }),
    ];
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: 'Download Object detection' }),
    );

    expect(downloadCalls).toEqual([['project', '1']]);
    const hasRejectionHandler = !!thenSpy?.mock.calls.some(
      ([, onRejected]: unknown[]) => typeof onRejected === 'function',
    );
    expect(hasRejectionHandler).toBe(true);
  });

  it('uses the selected impulse for update, edit and uninstall actions', async () => {
    const props = {
      ...makeProps(),
      models: [
        model({
          id: 'model-row',
          edgeImpulseProps: {
            projectId: 'project',
            impulses: [
              {
                id: 'impulse',
                name: 'Impulse',
                isInstalled: true,
                isOutdated: true,
                installedModelId: 'installed-model',
              },
            ],
          },
        }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));

    await user.click(
      screen.getByRole('button', { name: 'Update Object detection' }),
    );
    expect(props.modelActions.downloadEIModel).toHaveBeenCalledExactlyOnceWith(
      'project',
      'impulse',
    );
    expect(props.modelActions.downloadGenericModel).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole('button', { name: 'Options for Object detection' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Edit model' }));
    expect(props.modelActions.openModelPage).toHaveBeenCalledExactlyOnceWith(
      'project',
      'impulse',
    );

    await user.click(
      screen.getByRole('button', { name: 'Options for Object detection' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Uninstall' }));
    expect(props.modelActions.removeModel).toHaveBeenCalledExactlyOnceWith(
      'installed-model',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(props.onModelSelect).not.toHaveBeenCalled();
  });

  it('offers Edit model only for a personal Edge Impulse model', async () => {
    const props = {
      ...makeProps(),
      models: [
        model({ source: 'edgeimpulse', origin: 'curated', isInstalled: true }),
      ],
    };
    const user = userEvent.setup();
    render(table(props));

    expect(
      screen.getByRole('gridcell', { name: 'Edge Impulse' }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Options for Object detection' }),
    );
    expect(
      screen.getByRole('menuitem', { name: 'Uninstall' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: 'Edit model' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    { hasImpulseSelect: true, isOutdated: false, label: 'Download' },
    { hasImpulseSelect: true, isOutdated: true, label: 'Update' },
    { hasImpulseSelect: false, isOutdated: false, label: 'Download' },
    { hasImpulseSelect: false, isOutdated: true, label: 'Update' },
  ])(
    'renders $label with hasImpulseSelect=$hasImpulseSelect',
    async ({ hasImpulseSelect, isOutdated, label }) => {
      const selectedImpulse = {
        id: '1',
        name: 'Impulse 1',
        isInstalled: isOutdated,
        isOutdated,
        installedModelId: undefined,
      };
      const otherImpulse = {
        id: '2',
        name: 'Impulse 2',
        isInstalled: false,
        installedModelId: undefined,
      };
      const impulses = hasImpulseSelect
        ? [selectedImpulse, otherImpulse]
        : [selectedImpulse];
      const props = {
        ...makeProps(),
        models: [
          model({ edgeImpulseProps: { projectId: 'project', impulses } }),
        ],
      };
      const user = userEvent.setup();
      render(table(props));
      const button = screen.getByRole('button', {
        name: `${label} Object detection`,
      });
      const visibleLabel = within(button).queryByText(label, { exact: true });

      if (hasImpulseSelect) {
        expect(visibleLabel).not.toBeInTheDocument();
        expect(button.querySelector('svg')).toBeInTheDocument();
      } else {
        expect(visibleLabel).toBeInTheDocument();
        expect(button.querySelector('svg')).not.toBeInTheDocument();
      }

      await user.click(button);
      expect(
        props.modelActions.downloadEIModel,
      ).toHaveBeenCalledExactlyOnceWith('project', '1');
    },
  );

  it('refreshes progress and action callbacks for unchanged model objects', async () => {
    const props = makeProps();
    const user = userEvent.setup();
    const { rerender } = render(table(props));
    const getDownloadInfo = vi
      .fn()
      .mockReturnValue({ isDownloading: true, percentage: 48 });
    rerender(
      table({
        ...props,
        modelActions: { ...props.modelActions, getDownloadInfo },
      }),
    );
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(
      'Downloading (48%)',
    );
    const openModelPage = vi.fn();
    rerender(
      table({
        ...props,
        modelActions: { ...props.modelActions, openModelPage },
      }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Model card: Face detection' }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('link', {
        name: 'Model card',
      }),
    );
    expect(openModelPage).toHaveBeenCalledWith('second');
    expect(props.modelActions.openModelPage).not.toHaveBeenCalled();
  });

  it.each(['board', 'Hugging Face', 'Edge Impulse', 'linked Edge Impulse'])(
    'shows cancellable %s download progress without a progress bar or other actions',
    async (origin) => {
      const base = makeProps();
      const cancelModelDownload = vi.fn();
      const downloadingModel = model({ isInstalled: false });
      const isEdgeImpulse = origin.includes('Edge Impulse');
      if (isEdgeImpulse) {
        downloadingModel.id = 'project';
        downloadingModel.edgeImpulseProps = {
          projectId: 'project',
          impulses: [
            {
              id: 'impulse',
              name: 'Impulse',
              isInstalled: false,
              installedModelId: undefined,
              downloadModelId:
                origin === 'linked Edge Impulse' ? undefined : 'board-model',
            },
          ],
        };
      }
      if (origin === 'Hugging Face') {
        downloadingModel.source = 'huggingface';
        downloadingModel.isPlaceholder = true;
      }
      const inUseModelId = isEdgeImpulse ? 'board-model' : downloadingModel.id;
      const props = {
        ...base,
        isReadOnlyApp: true,
        inUseModelId,
        models: [downloadingModel],
        modelActions: { ...base.modelActions, cancelModelDownload },
      };
      const user = userEvent.setup();
      const { rerender } = render(table(props));
      const downloadInfo = {
        isDownloading: true,
        percentage: 25,
      };
      vi.mocked(props.modelActions.getDownloadInfo).mockReturnValue(
        downloadInfo,
      );
      rerender(table({ ...props, modelActions: { ...props.modelActions } }));
      const status = screen.getByRole('status');
      expect(status).toHaveTextContent('Downloading (25%)');
      expect(status.querySelector('svg')).toBeInTheDocument();
      expect(
        status.querySelector('[class*="progress-bar"]'),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /^(Download|Options)/ }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', {
          name: 'Model in use is not installed. Download it again to run the example.',
        }),
      ).not.toBeInTheDocument();
      await user.click(
        screen.getByRole('button', {
          name: 'Stop downloading Object detection',
        }),
      );
      expect(cancelModelDownload).toHaveBeenCalledExactlyOnceWith(
        downloadingModel.id,
      );
    },
  );

  it.each([
    [56.4, 'Downloading (56%)'],
    [-3, 'Downloading (0%)'],
    [140, 'Downloading (100%)'],
  ])(
    'shows the download percentage %s in the row as "%s" with no tooltip',
    async (percentage, label) => {
      const props = {
        ...makeProps(),
        models: [model({ isInstalled: false })],
      };
      vi.mocked(props.modelActions.getDownloadInfo).mockReturnValue({
        isDownloading: true,
        percentage,
      });
      const user = userEvent.setup();
      render(table(props));
      const status = screen.getByRole('status');

      expect(status).toHaveTextContent(label);
      await user.hover(status);
      expect(
        screen.queryByRole('tooltip', { name: /^Downloading/ }),
      ).not.toBeInTheDocument();
    },
  );

  it('always offers Stop when download progress is unknown', async () => {
    const base = makeProps();
    const props = {
      ...base,
      models: [model({ isInstalled: false })],
      modelActions: { ...base.modelActions, cancelModelDownload: vi.fn() },
    };
    const user = userEvent.setup();
    vi.mocked(props.modelActions.getDownloadInfo).mockReturnValue({
      isDownloading: true,
    });
    render(table(props));
    expect(screen.getByRole('status')).toHaveTextContent('Downloading…');
    expect(screen.getByRole('status')).not.toHaveTextContent('0%');
    const stopButton = screen.getByRole('button', {
      name: 'Stop downloading Object detection',
    });
    expect(stopButton).toBeEnabled();
    await user.click(stopButton);
    expect(
      props.modelActions.cancelModelDownload,
    ).toHaveBeenCalledExactlyOnceWith('first');
  });

  it('keeps the uninstall label and never offers to stop an uninstall', () => {
    const base = makeProps();
    const props = {
      ...base,
      models: [model()],
      modelActions: { ...base.modelActions, cancelModelDownload: vi.fn() },
    };
    const previousDownload = { isDownloading: false };
    vi.mocked(props.modelActions.getDownloadInfo).mockReturnValue(
      previousDownload,
    );
    vi.mocked(props.modelActions.isModelUninstalling).mockReturnValue(true);
    render(table(props));
    expect(screen.getByRole('status')).toHaveTextContent('Uninstalling...');
    expect(
      screen.queryByRole('button', { name: /Stop downloading/ }),
    ).not.toBeInTheDocument();
  });

  it('opens confirmation before removing a model used by an app', async () => {
    const props = { ...makeProps(), inUseModelId: 'first' };
    const user = userEvent.setup();
    render(table(props));
    await user.click(
      screen.getByRole('button', { name: 'Options for Object detection' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Uninstall' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(props.modelActions.removeModel).not.toHaveBeenCalled();
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: /Uninstall/,
      }),
    );
    expect(props.modelActions.removeModel).toHaveBeenCalledWith('first', true);
    expect(props.onModelSelect).not.toHaveBeenCalled();
  });

  it('renders one table for all model origins and exposes the supported Add model actions', async () => {
    const props = makeProps();
    const onTrainNewModelClick = vi.fn();
    const user = userEvent.setup();
    render(
      <IntlProvider locale="en">
        <AiModelsTableTab
          {...props}
          trainNewModelEnabled
          onTrainNewModelClick={onTrainNewModelClick}
        />
      </IntlProvider>,
    );
    expect(screen.getAllByRole('grid')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Add model' }));
    expect(
      screen.queryByRole('menuitem', { name: /Hugging Face/ }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('menuitem', { name: 'Train new AI model' }),
    );
    expect(onTrainNewModelClick).toHaveBeenCalledOnce();
  });

  it('shows no title and no Add model in a read-only app', () => {
    render(
      <IntlProvider locale="en">
        <AiModelsTableTab
          {...makeProps()}
          isReadOnlyApp
          trainNewModelEnabled
          onTrainNewModelClick={vi.fn()}
        />
      </IntlProvider>,
    );
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.queryByText('Select model')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Add model' }),
    ).not.toBeInTheDocument();
  });
});
