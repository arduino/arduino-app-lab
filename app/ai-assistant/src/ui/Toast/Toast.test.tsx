import {
  IconStatusAttentionWarningOutlineFilled,
  StatusError,
  StatusSuccess,
} from '@cloud-editor-mono/images/assets/icons';
import { render, screen } from '@testing-library/react';
import { FC, SVGProps } from 'react';
import { describe, expect, it } from 'vitest';

import { Toast, ToastVariant } from './Toast';

const pathOf = (Icon: FC<SVGProps<SVGSVGElement>>): string | null => {
  const { container, unmount } = render(<Icon />);
  const d = container.querySelector('path')?.getAttribute('d') ?? null;
  unmount();
  return d;
};

describe('Toast', () => {
  it.each<[ToastVariant, FC<SVGProps<SVGSVGElement>>]>([
    ['error', StatusError],
    ['success', StatusSuccess],
    ['warning', IconStatusAttentionWarningOutlineFilled],
  ])('paints the %s variant with its own class and icon', (variant, Icon) => {
    const expected = pathOf(Icon);
    render(<Toast variant={variant}>message</Toast>);

    const toast = screen.getByRole('alert');
    expect(toast.className).toContain(`toast--${variant}`);
    expect(toast.querySelector('path')?.getAttribute('d')).toBe(expected);
  });
});
