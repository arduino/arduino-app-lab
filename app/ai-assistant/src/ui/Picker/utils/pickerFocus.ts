// The option buttons of a list, in order: group labels and dividers take no focus.
export const optionButtons = (list: HTMLElement): HTMLButtonElement[] =>
  Array.from(
    list.querySelectorAll<HTMLButtonElement>('li[role="option"] button'),
  );

// Arrow keys walk a list's options, wrapping at either end.
const moveFocus = (list: HTMLElement, step: 1 | -1): void => {
  const buttons = optionButtons(list);
  if (buttons.length === 0) {
    return;
  }
  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next =
    at === -1
      ? step === 1
        ? 0
        : buttons.length - 1
      : (at + step + buttons.length) % buttons.length;
  buttons[next].focus();
};

// Into a list: on its selected option, else on its first.
export const focusInto = (list: HTMLElement): void => {
  const selected = list.querySelector<HTMLButtonElement>(
    'li[aria-selected="true"] button',
  );
  (selected ?? optionButtons(list)[0])?.focus();
};

export const onArrowKeys = (e: React.KeyboardEvent<HTMLElement>): boolean => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') {
    return false;
  }
  e.preventDefault();
  moveFocus(e.currentTarget, e.key === 'ArrowDown' ? 1 : -1);
  return true;
};
