import { act, fireEvent, render, screen } from '@testing-library/react';

import RuntimeActions from './RuntimeActions';
import {
  Action,
  ActionStatus,
  RuntimeActionsLogic,
} from './runtimeActions.type';

const noop = (): void => undefined;

type Reload = NonNullable<ReturnType<RuntimeActionsLogic>['reload']>;

const makeLogic =
  (
    reload?: Partial<Reload>,
    overrides?: Partial<ReturnType<RuntimeActionsLogic>>,
  ): RuntimeActionsLogic =>
  () => ({
    appId: 'app-1',
    appName: 'Snack Sorter',
    appStatus: 'running',
    currentAction: null,
    currentActionStatus: ActionStatus.Idle,
    runApp: noop,
    stopApp: noop,
    reload: reload && {
      onReload: noop,
      ...reload,
    },
    ...overrides,
  });

describe('RuntimeActions reload', () => {
  it('shows Reload next to Stop and calls onReload', () => {
    const onReload = vi.fn();
    render(<RuntimeActions runtimeActionsLogic={makeLogic({ onReload })} />);
    fireEvent.click(screen.getByRole('button', { name: /Reload/ }));
    expect(onReload).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Stop/ })).toBeInTheDocument();
  });

  it('shows Reload whenever the App runs', () => {
    render(<RuntimeActions runtimeActionsLogic={makeLogic({})} />);
    expect(screen.getByRole('button', { name: /Reload/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Stop/ })).toBeInTheDocument();
  });

  describe('Reload tooltip', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    const isShown = (): boolean =>
      /tooltip-show/.test(
        screen
          .getByText('Applies your latest changes to the running App.', {
            ignore: 'script',
          })
          .closest('[role="tooltip"]')?.className ?? '',
      );

    it.each([
      ['is open', 500],
      ['is still waiting to open', 100],
    ])(
      'is not shown again after a reload that starts while it %s',
      (_name, hoverMs) => {
        vi.useFakeTimers();
        const { rerender } = render(
          <RuntimeActions runtimeActionsLogic={makeLogic({})} />,
        );
        fireEvent.mouseEnter(screen.getByRole('button', { name: /Reload/ }));
        act(() => {
          vi.advanceTimersByTime(hoverMs);
        });
        expect(isShown()).toBe(hoverMs >= 300);

        rerender(
          <RuntimeActions
            runtimeActionsLogic={makeLogic(undefined, {
              currentAction: Action.Reload,
              currentActionStatus: ActionStatus.Pending,
            })}
          />,
        );
        rerender(<RuntimeActions runtimeActionsLogic={makeLogic({})} />);
        act(() => {
          vi.advanceTimersByTime(500);
        });

        expect(isShown()).toBe(false);
      },
    );
  });

  it('hides Reload and shows the status while reloading', () => {
    render(
      <RuntimeActions
        runtimeActionsLogic={makeLogic(undefined, {
          currentAction: Action.Reload,
          currentActionStatus: ActionStatus.Pending,
        })}
      />,
    );
    expect(screen.queryByRole('button', { name: /Reload/ })).toBeNull();
    expect(screen.getByText('Reloading...')).toBeInTheDocument();
  });

  it.each(['stopping', 'stopped', 'starting'] as const)(
    'keeps showing "Reloading..." when the App is %s during a reload',
    (appStatus) => {
      render(
        <RuntimeActions
          runtimeActionsLogic={makeLogic(undefined, {
            appStatus,
            currentAction: Action.Reload,
            currentActionStatus: ActionStatus.Pending,
          })}
        />,
      );
      expect(screen.getByText('Reloading...')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Reload/ })).toBeNull();
    },
  );

  it.each([Action.Reload, Action.Run])(
    'shows Done when a %s has finished',
    (action) => {
      render(
        <RuntimeActions
          runtimeActionsLogic={makeLogic(
            {},
            {
              currentAction: action,
              currentActionStatus: ActionStatus.Succeeded,
            },
          )}
        />,
      );
      expect(screen.getByText('Done')).toBeInTheDocument();
    },
  );

  it('shows Done when a restart reload finishes while the app is still stopped', () => {
    render(
      <RuntimeActions
        runtimeActionsLogic={makeLogic(
          {},
          {
            appStatus: 'stopped',
            currentAction: Action.Reload,
            currentActionStatus: ActionStatus.Succeeded,
          },
        )}
      />,
    );
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it.each([Action.Reload, Action.Run, Action.Stop])(
    'shows Failed, without the App name, when a %s failed',
    (action) => {
      render(
        <RuntimeActions
          runtimeActionsLogic={makeLogic(
            {},
            {
              currentAction: action,
              currentActionStatus: ActionStatus.Errored,
            },
          )}
        />,
      );
      expect(screen.getByText('Failed')).toBeInTheDocument();
    },
  );

  it('keeps the plain Stop button when reload is not provided', () => {
    render(<RuntimeActions runtimeActionsLogic={makeLogic()} />);
    expect(screen.queryByRole('button', { name: /Reload/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Stop/ })).toBeInTheDocument();
  });
});
