import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { DeviceHeader } from './DeviceHeader';

describe('DeviceHeader', () => {
  it('clears the name error after a valid name is saved on blur', () => {
    const errorMessage =
      'Board name can only contain letters, numbers, and hyphens.';
    const onChange = vi.fn();
    const TestDeviceHeader = (): JSX.Element => {
      const [boardName, setBoardName] = useState('OldBoard');
      const [isError, setIsError] = useState(true);

      return (
        <DeviceHeader
          boardName={boardName}
          onChange={(name): void => {
            onChange(name);
            setBoardName(name);
            setIsError(false);
          }}
          isError={isError}
          errorMsg={errorMessage}
        />
      );
    };

    render(<TestDeviceHeader />);

    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText(errorMessage)).toBeTruthy();
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'NewBoard' } });
    fireEvent.blur(input);
    fireEvent.click(screen.getByRole('button'));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('NewBoard');
    expect(screen.queryByText(errorMessage)).toBeNull();
  });

  it('does not save a changed name when editing is canceled with Escape', () => {
    const onChange = vi.fn();

    render(<DeviceHeader boardName="OldBoard" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'NewBoard' } });
    fireEvent.keyDown(input, { key: 'Escape' });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not submit the same name again after Enter and blur', () => {
    const onChange = vi.fn();

    render(<DeviceHeader boardName="OldBoard" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'NewBoard' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);

    expect(onChange).toHaveBeenCalledExactlyOnceWith('NewBoard');
  });

  it('clears the name error when the name is corrected back to the current one', () => {
    const errorMessage =
      'Board name can only contain letters, numbers, and hyphens.';
    const onChange = vi.fn();
    const TestDeviceHeader = (): JSX.Element => {
      const [boardName, setBoardName] = useState('OldBoard');
      const [isError, setIsError] = useState(false);

      return (
        <DeviceHeader
          boardName={boardName}
          onChange={(name): void => {
            onChange(name);
            const isValid = /^[a-zA-Z0-9-]+$/.test(name);
            if (isValid) setBoardName(name);
            setIsError(!isValid);
          }}
          isError={isError}
          errorMsg={errorMessage}
        />
      );
    };

    render(<TestDeviceHeader />);

    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'OldBoard_' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByText(errorMessage)).toBeTruthy();
    fireEvent.change(input, { target: { value: 'OldBoard' } });
    fireEvent.blur(input);
    fireEvent.click(screen.getByRole('button'));

    expect(onChange).toHaveBeenLastCalledWith('OldBoard');
    expect(screen.queryByText(errorMessage)).toBeNull();
  });
});
