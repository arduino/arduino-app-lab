import { ReferenceCategory } from '@cloud-editor-mono/infrastructure';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ReferenceEntry } from './reference.type';
import ReferenceRenderer from './ReferenceRenderer';

const entries = new Map<string, ReferenceEntry>();

describe('ReferenceRenderer', () => {
  it('replaces a link with a button that reports the resolved path', () => {
    const onPathChange = vi.fn();

    render(
      <ReferenceRenderer
        template='<p>See <a href="../variables/int">int</a></p>'
        referencePath={{
          category: ReferenceCategory.Functions,
          itemPath: null,
        }}
        entries={entries}
        onPathChange={onPathChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'int' }));

    expect(onPathChange).toHaveBeenCalledWith({
      category: ReferenceCategory.Variables,
      itemPath: null,
    });
  });

  it('prefixes class names so the reference HTML cannot match global rules', () => {
    const { container } = render(
      <ReferenceRenderer
        template='<p class="highlight">text</p>'
        referencePath={{
          category: ReferenceCategory.Functions,
          itemPath: null,
        }}
        entries={entries}
        onPathChange={vi.fn()}
      />,
    );

    expect(container.querySelector('p')).toHaveClass('ar-highlight');
  });
});
