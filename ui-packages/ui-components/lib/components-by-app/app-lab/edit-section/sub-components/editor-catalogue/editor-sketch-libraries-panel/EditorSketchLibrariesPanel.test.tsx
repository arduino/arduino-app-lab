import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactElement } from 'react';
import { IntlProvider } from 'react-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  EditorSketchLibrariesPanel,
  EditorSketchLibrariesPanelLogic,
} from './EditorSketchLibrariesPanel';

// jsdom does not implement scrollIntoView.
const scrollIntoView = vi.fn();
beforeEach(() => {
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
});

const createState = (
  overrides: Partial<ReturnType<EditorSketchLibrariesPanelLogic>> = {},
): ReturnType<EditorSketchLibrariesPanelLogic> => ({
  searchBarProps: { placeholder: 'Search', onSearch: vi.fn(), showSort: false },
  query: '',
  installed: [],
  core: [],
  coreLibraryIds: new Set(),
  isPending: false,
  appLibrariesById: {},
  addSketchLibrary: vi.fn(),
  deleteSketchLibrary: vi.fn(),
  openExternalLink: vi.fn(),
  available: [
    {
      id: 'Servo',
      name: 'Servo',
      author: 'Arduino',
      sentence: 'Move motors',
      releases: [{ id: 'servo-1', version: '1.3.0' }],
    },
  ],
  ...overrides,
});

const confirmRemove = async (): Promise<HTMLElement> => {
  const dialog = screen.getByRole('dialog', { name: 'Remove library' });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
  return dialog;
};

const renderPanel = (
  state = createState(),
): ReturnType<EditorSketchLibrariesPanelLogic> => {
  render(
    <IntlProvider locale="en">
      <EditorSketchLibrariesPanel
        logic={(): ReturnType<EditorSketchLibrariesPanelLogic> => state}
      />
    </IntlProvider>,
  );
  return state;
};

describe('EditorSketchLibrariesPanel', () => {
  it('shows loading without rendering stale library actions', () => {
    renderPanel(createState({ isPending: true }));

    expect(
      screen.getByRole('status', { name: 'Loading sketch libraries' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Install Servo' })).toBeNull();
  });

  it('shows five library-shaped skeleton rows while loading', () => {
    renderPanel(createState({ isPending: true }));

    const rows = screen.getByRole('status', {
      name: 'Loading sketch libraries',
    }).firstElementChild;
    expect(rows).toHaveAttribute('aria-hidden', 'true');
    expect(rows?.children).toHaveLength(5);
    for (const row of Array.from(rows?.children ?? [])) {
      expect(row.children).toHaveLength(3);
    }
  });

  it('uses the applied query in the empty state', () => {
    renderPanel(createState({ available: [], query: 'missing' }));

    expect(screen.getByRole('status')).toHaveTextContent(
      /^No libraries match “missing”\.$/,
    );
    expect(screen.queryByRole('heading', { name: 'Available' })).toBeNull();
  });

  it('uses the injected search and exposes no unsupported filters or sort', async () => {
    const state = renderPanel();
    expect(screen.queryByRole('button', { name: /Sort|Filter/ })).toBeNull();

    await userEvent.type(screen.getByRole('searchbox'), 'servo');
    await waitFor(() =>
      expect(state.searchBarProps.onSearch).toHaveBeenLastCalledWith('servo'),
    );
  });

  it('keeps the existing library installation action', async () => {
    const state = renderPanel();
    await userEvent.click(
      screen.getByRole('button', { name: 'Install Servo' }),
    );
    expect(state.addSketchLibrary).toHaveBeenCalledWith('Servo', undefined);
  });

  it('turns Remove into Switch when another version of an installed library is picked', async () => {
    const state = renderPanel(
      createState({
        appLibrariesById: { Servo: '1.3.0' },
        available: [],
        installed: [
          {
            id: 'Servo',
            name: 'Servo',
            releases: [{ version: '1.3.0' }, { version: '1.2.0' }],
          },
        ],
      }),
    );
    expect(screen.getByRole('button', { name: 'Remove Servo' })).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: /Version of Servo/ }),
    );
    expect(screen.getByText('Version')).toBeVisible();
    expect(screen.getByRole('option', { name: '1.3.0' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.click(screen.getByRole('option', { name: '1.2.0' }));
    expect(screen.queryByRole('button', { name: 'Remove Servo' })).toBeNull();
    const switchButton = screen.getByRole('button', {
      name: 'Switch Servo to 1.2.0',
    });
    expect(switchButton).toHaveTextContent('Switch');
    await userEvent.click(switchButton);
    expect(state.addSketchLibrary).toHaveBeenCalledWith('Servo', '1.2.0');
    expect(state.deleteSketchLibrary).not.toHaveBeenCalled();
  });

  it('lists each version once when the API repeats a release', async () => {
    renderPanel(
      createState({
        available: [
          {
            id: 'SevSeg',
            name: 'SevSeg',
            releases: [
              { id: 'SevSeg@3.7.0', version: '3.7.0' },
              { id: 'SevSeg@3.7.0', version: '3.7.0' },
              { id: 'SevSeg@3.6.1', version: '3.6.1' },
              { id: 'SevSeg@3.6.1', version: '3.6.1' },
            ],
          },
        ],
      }),
    );

    await userEvent.click(
      screen.getByRole('button', { name: /Version of SevSeg/ }),
    );

    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['3.7.0', '3.6.1']);
  });

  it('shows the empty state without search text when nothing is listed', () => {
    renderPanel(createState({ available: [] }));

    expect(screen.getByRole('status')).toHaveTextContent(
      /^No libraries found\.$/,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('names the search text in the empty state', () => {
    renderPanel(createState({ query: 'g5', available: [] }));

    expect(screen.getByRole('status')).toHaveTextContent(
      'No libraries match “g5”.',
    );
  });
});

const bridge = {
  id: 'Bridge',
  name: 'RouterBridge',
  author: 'Arduino',
  releases: [{ id: 'bridge-1', version: '0.2.0' }],
};

it('lists installed, available and core libraries and exposes versioned Remove only for non-core libraries', async () => {
  const state = renderPanel(
    createState({
      appLibrariesById: { Servo: '1.3.0' },
      installed: [
        {
          id: 'Servo',
          name: 'Servo',
          author: 'Arduino',
          releases: [{ id: 'servo-1', version: '1.3.0' }],
        },
      ],
      core: [bridge],
      coreLibraryIds: new Set(['Bridge']),
      available: [
        {
          id: 'Motor',
          name: 'Motor',
          releases: [{ id: 'motor-1', version: '2.0.0' }],
        },
      ],
    }),
  );
  expect(screen.getByRole('heading', { name: 'Installed' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Available' })).toBeVisible();
  await userEvent.click(
    screen.getByRole('button', { name: 'Core libraries (1)' }),
  );
  expect(screen.getByText('Core')).toBeVisible();
  // The catalogue's latest release need not be the copy the board ships.
  expect(screen.queryByText('0.2.0')).toBeNull();
  expect(
    screen.queryByRole('button', { name: 'Remove RouterBridge' }),
  ).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Remove Servo' }));
  expect(state.deleteSketchLibrary).not.toHaveBeenCalled();
  await confirmRemove();
  expect(state.deleteSketchLibrary).toHaveBeenCalledWith('Servo', '1.3.0');
});

it('asks for confirmation before it removes a library, naming the library and the App', async () => {
  const state = renderPanel(
    createState({
      appName: 'AA',
      appLibrariesById: { Servo: '1.3.0' },
      deleteSketchLibrary: vi.fn(() => Promise.resolve(true)),
      installed: [
        {
          id: 'Servo',
          name: 'Servo Motor',
          releases: [{ id: 'servo-1', version: '1.3.0' }],
        },
      ],
      available: [],
    }),
  );

  await userEvent.click(screen.getByRole('button', { name: /^Remove Servo/ }));
  const dialog = screen.getByRole('dialog', { name: 'Remove library' });
  expect(
    within(dialog).getByText('Remove Servo Motor from AA?'),
  ).toBeInTheDocument();

  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(state.deleteSketchLibrary).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).toBeNull();

  await userEvent.click(screen.getByRole('button', { name: /^Remove Servo/ }));
  await confirmRemove();
  expect(state.deleteSketchLibrary).toHaveBeenCalledWith('Servo', '1.3.0');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

it('shows the version of a core library that the sketch profile lists', async () => {
  renderPanel(
    createState({
      appLibrariesById: { Bridge: '0.1.0' },
      core: [bridge],
      coreLibraryIds: new Set(['Bridge']),
    }),
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Core libraries (1)' }),
  );
  expect(screen.getByText('0.1.0')).toBeVisible();
  expect(screen.queryByText('0.2.0')).toBeNull();
});

describe('Core libraries section', () => {
  const renderWithCore = (
    overrides: Partial<ReturnType<EditorSketchLibrariesPanelLogic>> = {},
  ): void => {
    render(
      <IntlProvider locale="en">
        <EditorSketchLibrariesPanel
          logic={(): ReturnType<EditorSketchLibrariesPanelLogic> =>
            createState({
              core: [bridge],
              coreLibraryIds: new Set(['Bridge']),
              ...overrides,
            })
          }
          boardType="Arduino UNO Q"
        />
      </IntlProvider>,
    );
  };

  it('is collapsed by default and shows the number of core libraries', () => {
    renderWithCore();

    const toggle = screen.getByRole('button', { name: 'Core libraries (1)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('RouterBridge')).not.toBeInTheDocument();
  });

  it('is hidden while more pages can load', () => {
    renderWithCore({ hasMoreLibraries: true });

    expect(screen.getByText('Servo')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Core libraries/ }),
    ).not.toBeInTheDocument();
  });

  it('comes after the available libraries once the last page has loaded', () => {
    renderWithCore({ hasMoreLibraries: false });

    const servo = screen.getByText('Servo');
    const toggle = screen.getByRole('button', { name: 'Core libraries (1)' });
    expect(
      servo.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows the board text and the rows without author when expanded, and collapses again', async () => {
    renderWithCore();

    const toggle = screen.getByRole('button', { name: 'Core libraries (1)' });
    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(
        'Pre-installed on your Arduino UNO Q. They can’t be removed.',
      ),
    ).toBeVisible();
    expect(screen.getByText('RouterBridge')).toBeVisible();
    // Only the available Servo row names its author.
    expect(screen.getAllByText('by Arduino')).toHaveLength(1);

    await userEvent.click(toggle);
    expect(screen.queryByText('RouterBridge')).not.toBeInTheDocument();
  });

  it('scrolls to its top when opened, so the rows are visible', async () => {
    renderWithCore();

    const toggle = screen.getByRole('button', { name: 'Core libraries (1)' });
    expect(scrollIntoView).not.toHaveBeenCalled();
    await userEvent.click(toggle);

    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({
      block: 'start',
      behavior: 'smooth',
    });
    expect(scrollIntoView.mock.contexts[0]).toBe(toggle.closest('section'));

    await userEvent.click(toggle);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('counts as a search result when no other library matches', () => {
    renderWithCore({ query: 'bridge', available: [] });

    expect(
      screen.getByRole('button', { name: 'Core libraries (1)' }),
    ).toBeVisible();
    expect(screen.queryByText(/No libraries/)).not.toBeInTheDocument();
  });

  it('opens without scrolling when a search finds core libraries, and closes when the search is cleared', async () => {
    let query = '';
    const renderPanelWithQuery = (): ReactElement => (
      <IntlProvider locale="en">
        <EditorSketchLibrariesPanel
          logic={(): ReturnType<EditorSketchLibrariesPanelLogic> =>
            createState({
              query,
              core: [bridge],
              coreLibraryIds: new Set(['Bridge']),
            })
          }
          boardType="Arduino UNO Q"
        />
      </IntlProvider>
    );
    const { rerender } = render(renderPanelWithQuery());
    const toggle = screen.getByRole('button', { name: 'Core libraries (1)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    query = 'bridge';
    rerender(renderPanelWithQuery());
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('RouterBridge')).toBeVisible();
    expect(scrollIntoView).not.toHaveBeenCalled();

    // The user's toggle holds until the search text changes.
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    rerender(renderPanelWithQuery());
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    query = 'bridg';
    rerender(renderPanelWithQuery());
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    query = '';
    rerender(renderPanelWithQuery());
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('is open when the panel mounts with a search', () => {
    renderWithCore({ query: 'bridge', available: [] });

    expect(
      screen.getByRole('button', { name: 'Core libraries (1)' }),
    ).toHaveAttribute('aria-expanded', 'true');
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('is not shown when no core library is listed', () => {
    renderPanel();

    expect(
      screen.queryByRole('button', { name: /Core libraries/ }),
    ).not.toBeInTheDocument();
  });
});

it('shows the installed version of a non-core library outside the hover controls', () => {
  renderPanel(
    createState({
      appLibrariesById: { Servo: '1.3.0' },
      available: [],
      installed: [
        {
          id: 'Servo',
          name: 'Servo',
          releases: [{ version: '1.3.0' }, { version: '1.2.0' }],
        },
      ],
    }),
  );
  const restStatus = screen
    .getAllByText('1.3.0')
    .filter((element) => !element.closest('button, select'));
  expect(restStatus).toHaveLength(1);
  expect(restStatus[0]).toHaveAttribute('aria-hidden', 'true');
  expect(
    screen.getByRole('button', { name: /Version of Servo/ }),
  ).toHaveTextContent('1.3.0');
});

it('shows no installed version on an available library', () => {
  renderPanel();
  expect(
    screen
      .queryAllByText('1.3.0')
      .filter((element) => !element.closest('button, select')),
  ).toHaveLength(0);
});

describe('loading the next page on scroll', () => {
  // Every observer the panel creates, so a test can report the marker as
  // visible on the latest one.
  const observers: Array<{
    callback: IntersectionObserverCallback;
    options?: IntersectionObserverInit;
    disconnected: boolean;
  }> = [];
  const OriginalObserver = globalThis.IntersectionObserver;

  beforeEach(() => {
    observers.length = 0;
    globalThis.IntersectionObserver = class {
      private record;
      constructor(
        callback: IntersectionObserverCallback,
        options?: IntersectionObserverInit,
      ) {
        this.record = { callback, options, disconnected: false };
        observers.push(this.record);
      }
      observe = (): void => undefined;
      unobserve = (): void => undefined;
      takeRecords = (): IntersectionObserverEntry[] => [];
      disconnect = (): void => {
        this.record.disconnected = true;
      };
    } as unknown as typeof IntersectionObserver;
  });

  afterEach(() => {
    globalThis.IntersectionObserver = OriginalObserver;
  });

  const showMarker = (isIntersecting = true): void => {
    const observer = observers[observers.length - 1];
    act(() =>
      observer.callback(
        [{ isIntersecting } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      ),
    );
  };

  it('requests the next page when the end of the list comes into view', () => {
    const state = renderPanel(
      createState({ hasMoreLibraries: true, fetchMoreLibraries: vi.fn() }),
    );
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
    expect(observers[0].options?.rootMargin).toBe('200px');

    showMarker(false);
    expect(state.fetchMoreLibraries).not.toHaveBeenCalled();

    showMarker();
    expect(state.fetchMoreLibraries).toHaveBeenCalledOnce();
  });

  it('shows two skeleton rows and does not observe while a page loads', () => {
    renderPanel(
      createState({
        hasMoreLibraries: true,
        librarySearchIsFetchingMore: true,
        fetchMoreLibraries: vi.fn(),
      }),
    );

    const status = screen.getByRole('status', {
      name: 'Loading sketch libraries',
    });
    expect(status.firstElementChild?.children).toHaveLength(2);
    expect(observers).toHaveLength(0);
    expect(screen.getByRole('heading', { name: 'Available' })).toBeVisible();
  });

  it('observes again after a page loads, so a short list keeps loading', () => {
    const fetchMoreLibraries = vi.fn();
    const props = { hasMoreLibraries: true, fetchMoreLibraries };
    const { rerender } = render(
      <IntlProvider locale="en">
        <EditorSketchLibrariesPanel
          logic={(): ReturnType<EditorSketchLibrariesPanelLogic> =>
            createState({ ...props, librarySearchIsFetchingMore: true })
          }
        />
      </IntlProvider>,
    );
    expect(observers).toHaveLength(0);

    rerender(
      <IntlProvider locale="en">
        <EditorSketchLibrariesPanel
          logic={(): ReturnType<EditorSketchLibrariesPanelLogic> =>
            createState({ ...props, librarySearchIsFetchingMore: false })
          }
        />
      </IntlProvider>,
    );
    expect(observers).toHaveLength(1);
    showMarker();
    expect(fetchMoreLibraries).toHaveBeenCalledOnce();
  });

  it('stops observing when there are no more pages', () => {
    renderPanel(
      createState({ hasMoreLibraries: false, fetchMoreLibraries: vi.fn() }),
    );

    expect(observers).toHaveLength(0);
  });
});

it('keeps an installed library removable even when it is outside the current catalogue page', async () => {
  const state = renderPanel(
    createState({
      appLibrariesById: { RemoteLibrary: '2.0.0' },
      installed: [
        {
          id: 'RemoteLibrary',
          name: 'RemoteLibrary',
          releases: [{ version: '2.0.0' }],
        },
      ],
    }),
  );
  expect(screen.getByText('RemoteLibrary')).toBeVisible();
  expect(
    screen.getByRole('button', { name: /Version of RemoteLibrary/ }),
  ).toHaveTextContent('2.0.0');
  await userEvent.click(
    screen.getByRole('button', { name: 'Remove RemoteLibrary' }),
  );
  await confirmRemove();
  expect(state.deleteSketchLibrary).toHaveBeenCalledWith(
    'RemoteLibrary',
    '2.0.0',
  );
});

it('names the running action on the button while a library installs, and disables Remove while one is removed', () => {
  renderPanel(
    createState({
      installingLibraryId: 'Servo',
      deletingLibraryId: 'Bridge',
      appLibrariesById: { Bridge: '0.2.0' },
      installed: [
        {
          id: 'Bridge',
          name: 'Bridge',
          releases: [{ version: '0.2.0' }],
        },
      ],
    }),
  );
  const installButton = screen.getByRole('button', { name: 'Install Servo' });
  const removeButton = screen.getByRole('button', { name: 'Remove Bridge' });
  expect(installButton).toHaveTextContent('Installing…');
  // The row keeps its controls visible through :has([aria-busy='true']).
  expect(installButton).toHaveAttribute('aria-busy', 'true');
  // The confirmation dialog shows the removal's progress.
  expect(removeButton).toHaveTextContent('Remove');
  expect(removeButton).not.toHaveAttribute('aria-busy');
  expect(removeButton).toBeDisabled();
});

it('shows Switching… while the picked version installs', async () => {
  const state = createState({
    appLibrariesById: { Servo: '1.3.0' },
    available: [],
    installed: [
      {
        id: 'Servo',
        name: 'Servo',
        releases: [{ version: '1.3.0' }, { version: '1.2.0' }],
      },
    ],
  });
  const panel = (current: typeof state): ReactElement => (
    <IntlProvider locale="en">
      <EditorSketchLibrariesPanel
        logic={(): ReturnType<EditorSketchLibrariesPanelLogic> => current}
      />
    </IntlProvider>
  );
  const { rerender } = render(panel(state));
  await userEvent.click(
    screen.getByRole('button', { name: /Version of Servo/ }),
  );
  await userEvent.click(screen.getByRole('option', { name: '1.2.0' }));

  rerender(panel({ ...state, installingLibraryId: 'Servo' }));

  expect(
    screen.getByRole('button', { name: 'Switch Servo to 1.2.0' }),
  ).toHaveTextContent('Switching…');
});

const installedServo = (): ReturnType<typeof createState> =>
  createState({
    appLibrariesById: { Servo: '1.3.0' },
    available: [],
    installed: [
      {
        id: 'Servo',
        name: 'Servo',
        releases: [{ version: '1.3.0' }, { version: '1.2.0' }],
      },
    ],
  });

const pickServoVersion = async (version: string): Promise<void> => {
  await userEvent.hover(screen.getByText('Servo'));
  await userEvent.click(
    screen.getByRole('button', { name: /Version of Servo/ }),
  );
  await userEvent.click(screen.getByRole('option', { name: version }));
};

it('goes back to the installed version when the pointer leaves the row without Switch', async () => {
  const state = renderPanel(installedServo());
  await pickServoVersion('1.2.0');
  expect(
    screen.getByRole('button', { name: 'Switch Servo to 1.2.0' }),
  ).toBeVisible();

  await userEvent.unhover(screen.getByText('Servo'));

  expect(screen.getByRole('button', { name: 'Remove Servo' })).toBeVisible();
  expect(
    screen.getByRole('button', { name: /Version of Servo/ }),
  ).toHaveTextContent('1.3.0');
  expect(state.addSketchLibrary).not.toHaveBeenCalled();
});

it('keeps the picked version while it is being switched', async () => {
  const state = installedServo();
  const panel = (current: typeof state): ReactElement => (
    <IntlProvider locale="en">
      <EditorSketchLibrariesPanel
        logic={(): ReturnType<EditorSketchLibrariesPanelLogic> => current}
      />
    </IntlProvider>
  );
  const { rerender } = render(panel(state));
  await pickServoVersion('1.2.0');
  rerender(panel({ ...state, installingLibraryId: 'Servo' }));

  await userEvent.unhover(screen.getByText('Servo'));

  expect(
    screen.getByRole('button', { name: 'Switch Servo to 1.2.0' }),
  ).toHaveTextContent('Switching…');
});

it('explains on hover that a Core library cannot be removed', async () => {
  const state = createState({
    available: [],
    installed: [
      {
        id: 'Bridge',
        name: 'RouterBridge',
        releases: [{ version: '0.2.0' }],
      },
    ],
    coreLibraryIds: new Set(['Bridge']),
  });
  render(
    <IntlProvider locale="en">
      <EditorSketchLibrariesPanel
        logic={(): ReturnType<EditorSketchLibrariesPanelLogic> => state}
        boardType="Arduino UNO Q"
      />
    </IntlProvider>,
  );

  const tooltip = screen.getByRole('tooltip', { hidden: true });
  expect(tooltip).toHaveTextContent(
    'Core library: pre-installed on your Arduino UNO Q. It cannot be removed.',
  );
  expect(tooltip.className).not.toMatch(/tooltip-show/);
  expect(screen.getByText('Core').parentElement).toHaveAttribute(
    'aria-describedby',
    tooltip.id,
  );

  await userEvent.hover(screen.getByText('Core'));

  await waitFor(() => expect(tooltip.className).toMatch(/tooltip-show/));
});

it('describes a Core library with no sentence with the Core tooltip text', () => {
  const state = createState({
    available: [],
    installed: [
      { id: 'Wire', name: 'Wire', sentence: '', releases: [{ version: '1' }] },
    ],
    coreLibraryIds: new Set(['Wire']),
  });
  render(
    <IntlProvider locale="en">
      <EditorSketchLibrariesPanel
        logic={(): ReturnType<EditorSketchLibrariesPanelLogic> => state}
        boardType="Arduino UNO Q"
      />
    </IntlProvider>,
  );

  const text =
    'Core library: pre-installed on your Arduino UNO Q. It cannot be removed.';
  const description = screen
    .getAllByText(text)
    .find((element) => !element.closest('[role="tooltip"]'));
  expect(description).toBeVisible();
});

it('describes a non-core library with no sentence as having no description', () => {
  renderPanel(
    createState({
      available: [
        { id: 'Foo', name: 'Foo', sentence: '', releases: [{ version: '1' }] },
      ],
    }),
  );

  expect(screen.getByText('No description available.')).toBeVisible();
  expect(
    screen.queryByText(/Core library: pre-installed/),
  ).not.toBeInTheDocument();
});

it('keeps the sentence of a Core library that has one', () => {
  renderPanel(
    createState({
      available: [],
      installed: [
        {
          id: 'WiFi',
          name: 'WiFi',
          sentence: 'Enables WiFi connection',
          releases: [{ version: '1' }],
        },
      ],
      coreLibraryIds: new Set(['WiFi']),
    }),
  );

  expect(screen.getByText('Enables WiFi connection')).toBeVisible();
  // Only the tooltip holds the Core text.
  expect(screen.getAllByText(/Core library: pre-installed/)).toHaveLength(1);
});

it('links Wire to its language reference page', async () => {
  const state = renderPanel(
    createState({
      available: [],
      installed: [
        {
          id: 'Wire',
          name: 'Wire',
          sentence: '',
          releases: [{ version: '1' }],
        },
      ],
      coreLibraryIds: new Set(['Wire']),
    }),
  );

  const url =
    'https://docs.arduino.cc/language-reference/en/functions/communication/wire/';
  const link = screen.getByRole('link', { name: 'More info' });
  expect(link).toHaveAttribute('href', url);
  await userEvent.click(link);
  expect(state.openExternalLink).toHaveBeenCalledWith(url);
});

it('links Camera to the libraries index over its catalogue website', () => {
  renderPanel(
    createState({
      available: [],
      installed: [
        {
          id: 'Camera',
          name: 'Camera',
          website: 'https://github.com/arduino/ArduinoCore-zephyr',
          releases: [{ version: '1' }],
        },
      ],
      coreLibraryIds: new Set(['Camera']),
    }),
  );

  expect(screen.getByRole('link', { name: 'More info' })).toHaveAttribute(
    'href',
    'https://docs.arduino.cc/libraries/',
  );
});

it('links an unlisted Core library with no website to the libraries index', () => {
  renderPanel(
    createState({
      available: [],
      installed: [{ id: 'Other', name: 'Other', releases: [{ version: '1' }] }],
      coreLibraryIds: new Set(['Other']),
    }),
  );

  expect(screen.getByRole('link', { name: 'More info' })).toHaveAttribute(
    'href',
    'https://docs.arduino.cc/libraries/',
  );
});

it('keeps the website of an unlisted Core library that has one', () => {
  renderPanel(
    createState({
      available: [],
      installed: [
        {
          id: 'WiFi',
          name: 'WiFi',
          website: 'https://example.com/wifi',
          releases: [{ version: '1' }],
        },
      ],
      coreLibraryIds: new Set(['WiFi']),
    }),
  );

  expect(screen.getByRole('link', { name: 'More info' })).toHaveAttribute(
    'href',
    'https://example.com/wifi',
  );
});

it('shows no More info link for a non-core library with no website', () => {
  renderPanel();

  expect(
    screen.queryByRole('link', { name: 'More info' }),
  ).not.toBeInTheDocument();
});

it('disables library actions on every row while one library installs', () => {
  renderPanel(
    createState({
      installingLibraryId: 'Motor',
      available: [
        { id: 'Servo', name: 'Servo', releases: [{ version: '1.3.0' }] },
        { id: 'Motor', name: 'Motor', releases: [{ version: '2.0.0' }] },
      ],
    }),
  );
  expect(screen.getByRole('button', { name: 'Install Servo' })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Install Servo' }),
  ).toHaveTextContent('Install');
  expect(
    screen.getByRole('button', { name: 'Install Motor' }),
  ).toHaveTextContent('Installing…');
});
