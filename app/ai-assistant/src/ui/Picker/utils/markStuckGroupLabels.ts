// Marks the group labels at the list's top edge, which the design gives a divider: the first one
// before any scroll, then the ones the list holds there while it scrolls.
export const markStuckGroupLabels = (
  list: HTMLElement,
  groupLabelClass: string,
): void => {
  const top = list.getBoundingClientRect().top;
  list.querySelectorAll<HTMLElement>(`.${groupLabelClass}`).forEach((label) => {
    const stuck = label.getBoundingClientRect().top <= top + 1;
    label.toggleAttribute('data-stuck', stuck);
  });
};
