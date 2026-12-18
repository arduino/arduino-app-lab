import { StateEffect, StateField } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView } from '@codemirror/view';

export type HighlightRange = { from: number; to: number };

const setHighlights = StateEffect.define<{
  main: HighlightRange;
  others: HighlightRange[];
}>();

// Reuses the editor's find classes: `.cm-searchMatch` for the other occurrences, `-selected` for the opened one.
const otherMark = Decoration.mark({ class: 'cm-searchMatch' });
const mainMark = Decoration.mark({
  class: 'cm-searchMatch cm-searchMatch-selected',
});

const highlightField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setHighlights)) {
        const { main, others } = effect.value;
        const marks = [
          mainMark.range(main.from, main.to),
          ...others
            .filter((range) => range.from !== main.from)
            .map((range) => otherMark.range(range.from, range.to)),
        ];
        return Decoration.set(marks, true);
      }
    }
    // The ranges describe the text that was searched; an edit makes them stale.
    return tr.docChanged ? Decoration.none : decorations;
  },
  provide: (field) => EditorView.decorations.from(field),
});

// Selects `main` and marks every listed occurrence of the file in `view`.
export const showSearchResult = (
  view: EditorView,
  main: HighlightRange,
  others: HighlightRange[],
): void => {
  // A new editor state (another file, a reload) drops the field, so it is added again when missing.
  if (!view.state.field(highlightField, false)) {
    view.dispatch({ effects: StateEffect.appendConfig.of(highlightField) });
  }
  view.dispatch({
    effects: setHighlights.of({ main, others }),
    selection: { anchor: main.from, head: main.to },
    scrollIntoView: true,
  });
  view.dispatch({
    effects: EditorView.scrollIntoView(main.from, { y: 'center' }),
  });
  view.focus();
};
