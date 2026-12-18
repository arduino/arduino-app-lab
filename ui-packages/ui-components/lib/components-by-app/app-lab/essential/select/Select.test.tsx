import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Select, SelectProps } from './Select';

const items = [
  { id: 'uno', label: 'Arduino Uno' },
  { id: 'nano', label: 'Arduino Nano' },
];

const renderSelect = (props: Partial<SelectProps> = {}): void => {
  render(<Select label="Board" items={items} value="uno" {...props} />);
};

const trigger = (): HTMLElement =>
  screen.getByRole('button', { name: /Board/ });

describe('Select', () => {
  it('shows its label and the selected value', () => {
    renderSelect();

    expect(screen.getByText('Board')).toBeVisible();
    expect(trigger()).toHaveTextContent('Arduino Uno');
  });

  it('marks the selected option and picks another one', async () => {
    const onChange = vi.fn();
    renderSelect({ onChange });

    await userEvent.click(trigger());
    expect(screen.getByRole('option', { name: 'Arduino Uno' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.click(screen.getByRole('option', { name: 'Arduino Nano' }));

    expect(onChange).toHaveBeenCalledWith('nano');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('does not open when disabled', async () => {
    renderSelect({ isDisabled: true });

    await userEvent.click(trigger());

    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('renders the selected value with renderValue', () => {
    renderSelect({
      renderValue: (item) => <strong>{item.label.toUpperCase()}</strong>,
    });

    expect(trigger()).toHaveTextContent('ARDUINO UNO');
  });

  it('renders option labels with renderLabel', async () => {
    renderSelect({
      renderLabel: (item) => <em>{`${item.label} (new)`}</em>,
    });

    await userEvent.click(trigger());

    expect(
      screen.getByRole('option', { name: 'Arduino Nano (new)' }),
    ).toBeInTheDocument();
  });
});
