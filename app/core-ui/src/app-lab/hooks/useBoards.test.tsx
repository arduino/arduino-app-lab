import { Board } from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { ReactElement, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HIDE_NETWORK_BOARD_SINCE } from '../constants';
import { useBoardLifecycleStore } from '../store/boardLifecycle';
import { useBoards } from './useBoards';

const handlers = new Map<string, () => Promise<void> | void>();
const stored = new Map<string, unknown>();
const reloadApp = vi.fn();

vi.mock(
  '@cloud-editor-mono/domain/src/services/services-by-app/app-lab',
  async () => ({
    ...(await vi.importActual<object>(
      '@cloud-editor-mono/domain/src/services/services-by-app/app-lab',
    )),
    eventsOn: (
      event: string,
      handler: () => Promise<void> | void,
    ): (() => void) => {
      handlers.set(event, handler);
      return (): void => {
        handlers.delete(event);
      };
    },
    getBoards: async (): Promise<Board[]> => [],
    isBoard: async (): Promise<boolean> => false,
    boardNeedsImageUpdate: async (): Promise<boolean> => false,
    reloadApp: (): void => reloadApp(),
  }),
);

vi.mock('../services/persistentStore', () => ({
  get: async (key: string): Promise<unknown> => stored.get(key),
  set: async (key: string, value: unknown): Promise<void> => {
    stored.set(key, value);
  },
  del: async (key: string): Promise<void> => {
    stored.delete(key);
  },
}));

const board = (overrides: Partial<Board>): Board => ({
  id: 'id',
  name: 'name',
  type: 'Arduino Uno Q',
  fqbn: 'fqbn',
  connectionType: 'Network',
  protocol: 'network',
  serial: '',
  address: '192.168.1.10',
  ...overrides,
});

const wrapper = ({ children }: { children: ReactNode }): ReactElement => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

const loseBoard = async (lost: Board): Promise<void> => {
  useBoardLifecycleStore.setState({
    selectedConnectedBoard: lost,
    boardIsFlashing: false,
  });
  renderHook(() => useBoards(), { wrapper });
  await waitFor(() => expect(handlers.has('board:lost')).toBe(true));
  await act(async () => {
    await handlers.get('board:lost')?.();
  });
};

describe('useBoards on board:lost', () => {
  beforeEach(() => {
    handlers.clear();
    stored.clear();
    reloadApp.mockClear();
  });

  // mDNS lists the lost network board until its record times out, so filterBoards must hide it after the reload.
  it('records a lost network board by address before it reloads', async () => {
    await loseBoard(board({}));

    expect(stored.get(`${HIDE_NETWORK_BOARD_SINCE}-192.168.1.10`)).toEqual(
      expect.any(Number),
    );
    expect(reloadApp).toHaveBeenCalledOnce();
  });

  it('records nothing for a lost USB board', async () => {
    await loseBoard(
      board({ connectionType: 'USB', protocol: 'serial', serial: 'abc' }),
    );

    expect(
      [...stored.keys()].some((k) => k.startsWith(HIDE_NETWORK_BOARD_SINCE)),
    ).toBe(false);
    expect(reloadApp).toHaveBeenCalledOnce();
  });
});
