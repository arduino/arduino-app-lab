import { describe, expect, it, vi } from 'vitest';

import { markStuckGroupLabels } from './markStuckGroupLabels';

const top = (el: HTMLElement, value: number): void => {
  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
    top: value,
  } as DOMRect);
};

const list = (): {
  list: HTMLElement;
  stuck: HTMLElement;
  below: HTMLElement;
} => {
  const list = document.createElement('ul');
  list.innerHTML = '<li class="label"></li><li></li><li class="label"></li>';
  const [stuck, below] = Array.from(
    list.querySelectorAll<HTMLElement>('.label'),
  );
  top(list, 100);
  top(stuck, 99);
  top(below, 180);
  return { list, stuck, below };
};

describe('markStuckGroupLabels', () => {
  it('marks only the labels at the top of the list', () => {
    const { list: ul, stuck, below } = list();
    ul.scrollTop = 40;

    markStuckGroupLabels(ul, 'label');

    expect(stuck).toHaveAttribute('data-stuck');
    expect(below).not.toHaveAttribute('data-stuck');
  });

  it('marks the first label before any scroll', () => {
    const { list: ul, stuck } = list();

    markStuckGroupLabels(ul, 'label');

    expect(stuck).toHaveAttribute('data-stuck');
  });
});
