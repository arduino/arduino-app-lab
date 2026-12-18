import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import EmojiPicker from './EmojiPicker';

describe('EmojiPicker', () => {
  it('opens on press and closes on Escape, returning focus', async () => {
    render(<EmojiPicker value="💡" onChange={vi.fn()} />);
    const trigger = screen.getByRole('button', { name: 'Choose app icon' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);
    expect(
      screen.getByRole('dialog', { name: 'Choose app icon' }),
    ).toBeVisible();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), {
      timeout: 3000,
    });
    await waitFor(() => expect(trigger).toHaveFocus(), { timeout: 3000 });
  });
});
