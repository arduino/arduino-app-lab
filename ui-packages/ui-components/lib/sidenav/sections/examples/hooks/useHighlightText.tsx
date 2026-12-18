import { ReactElement } from 'react';
import { useFilter } from 'react-aria';

import { highlightText } from '../../../../utils';

type UseHighlightText = {
  (text: string, searchQuery: string): ReactElement;
};

export const useHighlightText: UseHighlightText = function useHighlightText(
  text: string,
  searchQuery: string,
): ReturnType<UseHighlightText> {
  const { startsWith } = useFilter({
    sensitivity: 'base',
  });

  return highlightText(text, searchQuery, startsWith);
};
