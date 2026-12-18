import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Button as AriaButton,
  DialogTrigger,
  Pressable,
} from 'react-aria-components';
import { describe, expect, it } from 'vitest';

import { Button } from '../button';
import { Popover, PopoverProps } from './Popover';

const renderPopover = (props: Partial<PopoverProps> = {}): void => {
  render(
    <DialogTrigger>
      <Pressable>
        <Button>trigger</Button>
      </Pressable>
      <Popover {...props}>content</Popover>
    </DialogTrigger>,
  );
};

const trigger = (): HTMLElement =>
  screen.getByRole('button', { name: 'trigger', hidden: true });

describe('Popover', () => {
  it('opens from an App Lab Button wrapped in Pressable', async () => {
    renderPopover();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger());

    expect(screen.getByRole('dialog', { name: 'trigger' })).toHaveTextContent(
      'content',
    );
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens from a react-aria Button', async () => {
    render(
      <DialogTrigger>
        <AriaButton>open</AriaButton>
        <Popover>content</Popover>
      </DialogTrigger>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'open' }));

    expect(screen.getByRole('dialog', { name: 'open' })).toBeVisible();
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    renderPopover();
    await userEvent.click(trigger());

    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('closes on a press outside', async () => {
    renderPopover();
    await userEvent.click(trigger());

    await userEvent.click(document.body);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('renders the arrow only when asked', async () => {
    renderPopover();
    await userEvent.click(trigger());
    expect(screen.getByRole('dialog').querySelector('svg')).toBeNull();
  });

  it('renders the arrow with showArrow', async () => {
    renderPopover({ showArrow: true });
    await userEvent.click(trigger());
    expect(screen.getByRole('dialog').querySelector('svg')).not.toBeNull();
  });
});
