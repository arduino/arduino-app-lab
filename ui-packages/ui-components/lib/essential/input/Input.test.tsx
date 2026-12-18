import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Input } from './Input';
import { InputStyle } from './input.type';

describe('Input', () => {
  it.each([InputStyle.CloudEditor, InputStyle.AppLab])(
    'shows and hides a sensitive value with the eye button (%s)',
    async (inputStyle) => {
      render(
        <Input
          inputStyle={inputStyle}
          sensitive
          value="secret"
          onChange={(): void => undefined}
        />,
      );
      const input = screen.getByDisplayValue('secret');

      await userEvent.click(screen.getByRole('button', { name: 'Show text' }));
      expect(input).toHaveAttribute('type', 'text');

      await userEvent.click(screen.getByRole('button', { name: 'Hide text' }));
      expect(input).toHaveAttribute('type', 'password');
    },
  );

  it.each([
    [false, true],
    [true, false],
  ])(
    'with errorBelow=%s, the App Lab error is inside the field: %s',
    (errorBelow, inside) => {
      const { container } = render(
        <Input
          inputStyle={InputStyle.AppLab}
          errorBelow={errorBelow}
          value=""
          error={new Error('Invalid model')}
          onChange={(): void => undefined}
        />,
      );
      const field = container.firstElementChild;

      expect(field?.contains(screen.getByText('Invalid model'))).toBe(inside);
    },
  );

  it('multiline: reports focus and blur, and hides the error while focused', async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(
      <Input
        inputStyle={InputStyle.AppLab}
        multiline
        hideErrorOnFocus
        error={new Error('Too long')}
        value=""
        onChange={(): void => undefined}
        onFocus={onFocus}
        onBlur={onBlur}
      />,
    );

    await userEvent.click(screen.getByRole('textbox'));
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Too long')).not.toBeInTheDocument();

    await userEvent.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Too long')).toBeInTheDocument();
  });

  it('multiline: a click on the padding focuses the textarea', async () => {
    const { container } = render(
      <Input
        inputStyle={InputStyle.AppLab}
        multiline
        value=""
        onChange={(): void => undefined}
      />,
    );

    await userEvent.click(container.firstElementChild as HTMLElement);
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('multiline: shows 4 rows unless rows is given', () => {
    const { rerender } = render(
      <Input multiline value="" onChange={(): void => undefined} />,
    );
    expect(screen.getByRole('textbox')).toHaveAttribute('rows', '4');

    rerender(
      <Input multiline rows={2} value="" onChange={(): void => undefined} />,
    );
    expect(screen.getByRole('textbox')).toHaveAttribute('rows', '2');
    expect(screen.getByRole('textbox').style.getPropertyValue('--rows')).toBe(
      '2',
    );
  });
});
