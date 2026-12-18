import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, ReactElement, ReactNode, Ref, useState } from 'react';
import {
  Button as AriaButton,
  DialogTrigger,
  ListBox,
  ListBoxItem,
  Popover,
  Pressable,
  Select,
  SelectValue,
} from 'react-aria-components';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '../essential/button';
import { PopoverPanel } from './PopoverPanel';
import { PopoverPanelChips } from './PopoverPanelChips';
import { PopoverPanelDescription } from './PopoverPanelDescription';

function Example({
  name = 'Model information',
  panelRef,
  portalContainer,
  status,
  children = <p>Model description</p>,
}: {
  name?: string;
  panelRef?: Ref<HTMLElement>;
  portalContainer?: Element;
  status?: ReactNode;
  children?: ReactNode;
}): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Pressable>
        <Button>{`Info ${name}`}</Button>
      </Pressable>
      <PopoverPanel
        ref={panelRef}
        UNSTABLE_portalContainer={portalContainer}
        title={name}
        status={status}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
      >
        {children}
      </PopoverPanel>
    </DialogTrigger>
  );
}

function renderExample(panelRef?: Ref<HTMLElement>): void {
  render(
    <IntlProvider locale="en">
      <Example panelRef={panelRef} />
    </IntlProvider>,
  );
}

describe('PopoverPanel', () => {
  it('accepts independent title, status and interactive content slots', async () => {
    const action = vi.fn();
    const user = userEvent.setup();
    render(
      <IntlProvider locale="en">
        <Example name="Board details" status={<span>Connected</span>}>
          <label>
            Board name
            <input defaultValue="Ventuno Q" />
          </label>
          <Button onClick={action}>Apply</Button>
        </Example>
      </IntlProvider>,
    );
    await user.click(
      screen.getByRole('button', { name: 'Info Board details' }),
    );
    const panel = screen.getByRole('dialog', { name: 'Board details' });

    expect(
      within(panel).getByRole('heading', { name: 'Board details' }),
    ).toBeVisible();
    expect(
      within(panel).getByRole('button', { name: 'Move Board details' }),
    ).toBeVisible();
    expect(within(panel).getByText('Connected')).toBeVisible();
    await user.type(
      within(panel).getByRole('textbox', { name: 'Board name' }),
      ' 2',
    );
    await user.click(within(panel).getByRole('button', { name: 'Apply' }));

    expect(action).toHaveBeenCalledOnce();
    expect(within(panel).getByRole('textbox')).toHaveValue('Ventuno Q 2');
    expect(panel).toBeVisible();
  });

  it('shows the full title and closes from the header control', async () => {
    const user = userEvent.setup();
    renderExample();
    await user.click(
      screen.getByRole('button', { name: 'Info Model information' }),
    );
    const panel = screen.getByRole('dialog', { name: 'Model information' });

    expect(within(panel).getByRole('heading')).toHaveTextContent(
      'Model information',
    );
    expect(within(panel).getByText('Model description')).toBeVisible();
    await user.click(
      within(panel).getByRole('button', { name: 'Close Model information' }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('lets the whole header move the panel, except the close button', async () => {
    const user = userEvent.setup();
    renderExample();
    await user.click(
      screen.getByRole('button', { name: 'Info Model information' }),
    );
    const panel = screen.getByRole('dialog', { name: 'Model information' });
    const header = panel.querySelector('header');
    const moveHandle = within(panel).getByRole('button', {
      name: 'Move Model information',
    });
    const close = within(panel).getByRole('button', {
      name: 'Close Model information',
    });

    expect(moveHandle.parentElement).toBe(header);
    expect(
      moveHandle.compareDocumentPosition(close) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('closes on an outside click and on Escape', async () => {
    const user = userEvent.setup();
    renderExample();
    const trigger = screen.getByRole('button', {
      name: 'Info Model information',
    });
    await user.click(trigger);
    await user.click(document.body);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(trigger);
    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('keeps independent panels open and preserves content when switching between them', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(
      <IntlProvider locale="en">
        <Example name="First">
          <label>
            Model name
            <input defaultValue="Qwen" />
          </label>
          <Button onClick={action}>Apply</Button>
        </Example>
        <Example name="Second" />
      </IntlProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Info First' }));
    const first = screen.getByRole('dialog', { name: 'First' });
    await user.type(within(first).getByRole('textbox'), ' custom');
    await user.click(
      screen.getByRole('button', { name: 'Info Second', hidden: true }),
    );

    const second = screen.getByRole('dialog', { name: 'Second' });
    expect(screen.getAllByRole('dialog')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Info Second' })).toHaveAttribute(
      'aria-controls',
      second.id,
    );
    expect(screen.getByRole('dialog', { name: 'First' })).toBe(first);
    await user.tab();
    expect(
      within(second).getByRole('button', { name: 'Move Second' }),
    ).toHaveFocus();
    await user.tab({ shift: true });
    expect(
      within(first).getByRole('button', { name: 'Resize First' }),
    ).toHaveFocus();
    await user.click(within(first).getByRole('button', { name: 'Apply' }));

    expect(action).toHaveBeenCalledOnce();
    expect(within(first).getByRole('button', { name: 'Apply' })).toHaveFocus();
    expect(within(first).getByRole('textbox')).toHaveValue('Qwen custom');
    expect(first).toBeVisible();
    expect(second).toBeVisible();
  });

  it.each(['trigger', 'close button'])(
    'closes one panel with %s while keeping another open',
    async (method) => {
      const user = userEvent.setup();
      render(
        <IntlProvider locale="en">
          <Example name="First" />
          <Example name="Second" />
        </IntlProvider>,
      );
      await user.click(screen.getByRole('button', { name: 'Info First' }));
      await user.click(screen.getByRole('button', { name: 'Info Second' }));
      const remaining = screen.getByRole('dialog', { name: 'First' });

      if (method === 'trigger') {
        await user.click(screen.getByRole('button', { name: 'Info Second' }));
      } else {
        await user.click(screen.getByRole('button', { name: 'Close Second' }));
      }

      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: 'Second' })).toBeNull(),
      );
      expect(screen.getByRole('dialog', { name: 'First' })).toBe(remaining);
      expect(remaining).toBeVisible();
    },
  );

  it('closes the focused panel with Escape, not the most recently opened one', async () => {
    const user = userEvent.setup();
    render(
      <IntlProvider locale="en">
        <Example name="First" />
        <Example name="Second" />
      </IntlProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Info First' }));
    await user.click(screen.getByRole('button', { name: 'Info Second' }));
    const second = screen.getByRole('dialog', { name: 'Second' });

    screen.getByRole('button', { name: 'Move First' }).focus();
    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'First' })).toBeNull(),
    );
    expect(screen.getByRole('dialog', { name: 'Second' })).toBe(second);
    expect(screen.getByRole('button', { name: 'Info First' })).toHaveFocus();
  });

  it('closes only the inner panel with Escape when it is portalled into another panel', async () => {
    function Nested(): ReactElement {
      const [container, setContainer] = useState<HTMLDivElement | null>(null);
      return (
        <div ref={setContainer}>
          {container && <Example name="Inner" portalContainer={container} />}
        </div>
      );
    }
    const user = userEvent.setup();
    render(
      <IntlProvider locale="en">
        <Example name="Outer">
          <Nested />
        </Example>
      </IntlProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Info Outer' }));
    await user.click(await screen.findByRole('button', { name: 'Info Inner' }));
    const outer = screen.getByRole('dialog', { name: 'Outer' });
    const inner = screen.getByRole('dialog', { name: 'Inner' });
    expect(outer).toContainElement(inner);

    within(inner).getByRole('button', { name: 'Move Inner' }).focus();
    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Inner' })).toBeNull(),
    );
    expect(screen.getByRole('dialog', { name: 'Outer' })).toBe(outer);
  });

  it('closes all panels when clicking outside them', async () => {
    const user = userEvent.setup();
    render(
      <IntlProvider locale="en">
        <Example name="First" />
        <Example name="Second" />
      </IntlProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Info First' }));
    await user.click(screen.getByRole('button', { name: 'Info Second' }));
    expect(screen.getAllByRole('dialog')).toHaveLength(2);

    await user.click(document.body);

    await waitFor(() =>
      expect(screen.queryAllByRole('dialog')).toHaveLength(0),
    );
  });

  it('closes an earlier panel without closing the most recently opened panel', async () => {
    const user = userEvent.setup();
    render(
      <IntlProvider locale="en">
        <Example name="First" />
        <Example name="Second" />
      </IntlProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Info First' }));
    await user.click(screen.getByRole('button', { name: 'Info Second' }));
    const second = screen.getByRole('dialog', { name: 'Second' });

    await user.click(screen.getByRole('button', { name: 'Close First' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'First' })).toBeNull(),
    );
    expect(screen.getByRole('dialog', { name: 'Second' })).toBe(second);
    expect(second).toBeVisible();
  });

  it.each([false, true])(
    'closes from the trigger without reopening when moved=%s',
    async (isMoved) => {
      const user = userEvent.setup();
      const panelRef = createRef<HTMLElement>();
      renderExample(panelRef);
      const trigger = screen.getByRole('button', {
        name: 'Info Model information',
      });
      await user.click(trigger);

      if (isMoved) {
        screen.getByRole('button', { name: 'Move Model information' }).focus();
        await user.keyboard('{ArrowRight}');
        expect(panelRef.current?.style.position).toBe('fixed');
      }

      await user.click(trigger);

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await waitFor(() => expect(trigger).toHaveFocus());
    },
  );

  it('keeps the panel open when selecting an option in a nested popover', async () => {
    const user = userEvent.setup();
    render(
      <IntlProvider locale="en">
        <Example>
          <Select aria-label="Model">
            <AriaButton>
              <SelectValue />
            </AriaButton>
            <Popover>
              <ListBox>
                <ListBoxItem id="qwen">Qwen</ListBoxItem>
                <ListBoxItem id="gemma">Gemma</ListBoxItem>
              </ListBox>
            </Popover>
          </Select>
        </Example>
      </IntlProvider>,
    );
    await user.click(
      screen.getByRole('button', { name: 'Info Model information' }),
    );
    const panel = screen.getByRole('dialog', { name: 'Model information' });
    await user.click(within(panel).getByRole('button', { name: /Model$/ }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(panel).toBeVisible();
    await user.click(within(panel).getByRole('button', { name: /Model$/ }));
    await user.click(await screen.findByRole('option', { name: 'Gemma' }));

    expect(panel).toBeVisible();
    expect(
      within(panel).getByRole('button', { name: /Model$/ }),
    ).toHaveTextContent('Gemma');
  });

  it('closes on a blank-area click without a focus change', async () => {
    renderExample();
    await userEvent.click(
      screen.getByRole('button', { name: 'Info Model information' }),
    );
    fireEvent.mouseDown(document.body, { button: 0 });
    fireEvent.mouseUp(document.body, { button: 0 });

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps an anchored panel and a moved panel open when their triggers scroll', async () => {
    const user = userEvent.setup();
    const movedRef = createRef<HTMLElement>();
    render(
      <IntlProvider locale="en">
        <div data-testid="scroller">
          <Example name="Anchored" />
          <Example name="Moved" panelRef={movedRef} />
        </div>
      </IntlProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Info Anchored' }));
    await user.click(screen.getByRole('button', { name: 'Info Moved' }));
    screen.getByRole('button', { name: 'Move Moved' }).focus();
    await user.keyboard('{ArrowRight}');
    const moved = screen.getByRole('dialog', { name: 'Moved' });
    const left = movedRef.current?.style.left;
    expect(movedRef.current?.style.position).toBe('fixed');

    fireEvent.scroll(screen.getByTestId('scroller'));

    expect(screen.getByRole('dialog', { name: 'Anchored' })).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Moved' })).toBe(moved);
    expect(movedRef.current?.style.left).toBe(left);
  });

  it('fits the initial opening and restores limits when the viewport grows', async () => {
    const originalHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: 220,
    });
    const panelRef: { current: HTMLElement | null } = { current: null };
    try {
      renderExample((panel) => {
        panelRef.current = panel;
        if (!panel) return;
        panel.getBoundingClientRect = (): DOMRect =>
          DOMRect.fromRect({
            x:
              panel.style.position === 'fixed'
                ? Number.parseFloat(panel.style.left)
                : 100,
            y:
              panel.style.position === 'fixed'
                ? Number.parseFloat(panel.style.top)
                : 100,
            width: 340,
            height: 180,
          });
      });
      await userEvent.click(
        screen.getByRole('button', { name: 'Info Model information' }),
      );

      await waitFor(() => expect(panelRef.current?.style.top).toBe('32px'));
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: originalHeight,
      });
      fireEvent.resize(window);
      await waitFor(() =>
        expect(panelRef.current?.style.maxHeight).toBe('600px'),
      );
    } finally {
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: originalHeight,
      });
    }
  });

  it('moves and resizes with the keyboard and keeps the panel inside the viewport', async () => {
    const user = userEvent.setup();
    const panelRef = createRef<HTMLElement>();
    renderExample(panelRef);
    await user.click(
      screen.getByRole('button', { name: 'Info Model information' }),
    );
    const panel = panelRef.current!;
    panel.getBoundingClientRect = (): DOMRect =>
      DOMRect.fromRect({
        x:
          panel.style.position === 'fixed'
            ? Number.parseFloat(panel.style.left)
            : 100,
        y:
          panel.style.position === 'fixed'
            ? Number.parseFloat(panel.style.top)
            : 100,
        width: Number.parseFloat(panel.style.width) || 340,
        height: Number.parseFloat(panel.style.height) || 240,
      });

    screen.getByRole('button', { name: 'Move Model information' }).focus();
    await user.keyboard('{ArrowRight}{Shift>}{ArrowDown}{/Shift}');
    expect(panel.style.left).toBe('108px');
    expect(panel.style.top).toBe('132px');

    screen.getByRole('button', { name: 'Resize Model information' }).focus();
    await user.keyboard('{ArrowRight}{Shift>}{ArrowDown}{/Shift}');
    expect(panel.style.width).toBe('348px');
    expect(panel.style.height).toBe('272px');

    const originalWidth = window.innerWidth;
    const originalHeight = window.innerHeight;
    try {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        value: 320,
      });
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: 220,
      });
      fireEvent.resize(window);
      await waitFor(() => {
        const bounds = panel.getBoundingClientRect();
        expect(bounds.right).toBeLessThanOrEqual(312);
        expect(bounds.bottom).toBeLessThanOrEqual(212);
      });
    } finally {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        value: originalWidth,
      });
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: originalHeight,
      });
    }
  });
});

describe('PopoverPanelDescription', () => {
  it.each([false, true])(
    'offers expansion only when truncated: %s',
    async (isTruncated) => {
      const clientHeight = vi
        .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
        .mockReturnValue(66);
      const scrollHeight = vi
        .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
        .mockReturnValue(isTruncated ? 132 : 66);
      try {
        const user = userEvent.setup();
        render(
          <IntlProvider locale="en">
            <PopoverPanelDescription label="Description">
              A model description
            </PopoverPanelDescription>
          </IntlProvider>,
        );
        const description = screen.getByText('A model description');
        if (!isTruncated) {
          expect(
            screen.queryByRole('button', { name: 'Show more' }),
          ).toBeNull();
          return;
        }

        await user.click(screen.getByRole('button', { name: 'Show more' }));
        expect(
          screen.getByRole('button', { name: 'Show less' }),
        ).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('A model description')).toBe(description);
        await user.click(screen.getByRole('button', { name: 'Show less' }));
        expect(
          screen.getByRole('button', { name: 'Show more' }),
        ).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByText('A model description')).toBe(description);
      } finally {
        clientHeight.mockRestore();
        scrollHeight.mockRestore();
      }
    },
  );
});

describe('PopoverPanelChips', () => {
  const chipNames = (count: number): string[] =>
    Array.from({ length: count }, (_, index) => `Chip ${index + 1}`);

  function renderChips(count: number): void {
    render(
      <IntlProvider locale="en">
        <PopoverPanelChips label="Chips" chips={chipNames(count)} />
      </IntlProvider>,
    );
  }

  it('shows every chip and no toggle with 8 chips or fewer', () => {
    renderChips(8);
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the first 8 chips and expands and collapses in place', async () => {
    const user = userEvent.setup();
    renderChips(20);
    expect(
      within(screen.getByRole('list', { name: 'Chips' }))
        .getAllByRole('listitem')
        .map((chip) => chip.textContent),
    ).toEqual(chipNames(8));

    const toggle = screen.getByRole('button', { name: '+12 more' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(screen.getAllByRole('listitem')).toHaveLength(20);
    expect(screen.getByRole('button', { name: 'Show less' })).toBe(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveFocus();

    await user.click(toggle);
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    expect(screen.getByRole('button', { name: '+12 more' })).toBe(toggle);
  });
});
