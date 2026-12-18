import type { NullableRef } from '@cloud-editor-mono/ui-components/lib/common/react';
import { useEffect, useRef, useState } from 'react';

import { AgentMode, AgentModel } from '../../../services';
import {
  type ModelMenuItem,
  type ModelMenuLabels,
  modelMenuItems,
  SEARCH_MIN_MODELS,
} from './utils/modelMenu';

// OpenCode names its modes in lower case ("build", "plan"); Claude's are already capitalised.
export const modeLabel = (mode: AgentMode): string =>
  mode.name.charAt(0).toUpperCase() + mode.name.slice(1);

export type OpenPicker = 'mode' | 'model' | null;

interface ChatInputLogicParams {
  // False until the chat can take a prompt; sending would be a no-op, so Enter must keep the draft.
  canCompose: boolean;
  // A prompt that came back because its session did not open.
  restoredDraft?: { text: string };
  // Hands the draft to the queue, which decides whether it goes now or waits its turn.
  onSend: (text: string) => void;
  models: AgentModel[];
  currentModelId?: string;
  // Given, the model menu groups the models by provider.
  providerNames?: Record<string, string>;
  modelMenuLabels: ModelMenuLabels;
  modes: AgentMode[];
  currentModeId?: string;
}

export interface ChatInputLogic {
  draft: string;
  setDraft: (value: string) => void;
  openPicker: OpenPicker;
  togglePicker: (picker: 'mode' | 'model') => void;
  closePicker: () => void;
  // The model menu's second level, "Other models".
  otherModelsOpen: boolean;
  toggleOtherModels: VoidFunction;
  closeOtherModels: VoidFunction;
  // The text in the model menu's search field.
  modelQuery: string;
  setModelQuery: (value: string) => void;
  modelSearchable: boolean;
  modelItems: ModelMenuItem[];
  otherModels: AgentModel[];
  inputRef: NullableRef<HTMLTextAreaElement>;
  onComposerKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  submit: VoidFunction;
  canSend: boolean;
  selectedMode?: AgentMode;
  selectedModel?: AgentModel;
}

export const useChatInputLogic = ({
  canCompose,
  restoredDraft,
  onSend,
  models,
  currentModelId,
  providerNames,
  modelMenuLabels,
  modes,
  currentModeId,
}: ChatInputLogicParams): ChatInputLogic => {
  const [draft, setDraft] = useState('');
  const [openPicker, setOpenPicker] = useState<OpenPicker>(null);
  const [otherModelsOpen, setOtherModelsOpen] = useState(false);
  const [modelQuery, setModelQuery] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Unless something new was typed meanwhile, which must not be overwritten.
  useEffect(() => {
    if (restoredDraft) {
      setDraft((current) =>
        current.trim() === '' ? restoredDraft.text : current,
      );
    }
  }, [restoredDraft]);

  // Grow the input with its content up to the CSS max-height, then scroll.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) {
      return;
    }

    const resize = (): void => {
      if (el.scrollHeight === 0) {
        return;
      }

      el.style.height = 'auto';
      const height = el.scrollHeight;
      el.style.height = `${height}px`;

      const maxHeight = parseFloat(getComputedStyle(el).maxHeight);
      el.style.overflowY =
        Number.isFinite(maxHeight) && height > maxHeight ? 'auto' : 'hidden';
    };

    resize();

    // Re-measure when the field gains (or changes) layout: display:none → visible, panel resize.
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return (): void => observer.disconnect();
  }, [draft]);

  // No turn gate: every draft goes to the queue, which sends it now or holds it. Shared by Enter and
  // the send button.
  const canSend = canCompose && draft.trim() !== '';
  const submit = (): void => {
    if (!canSend) {
      return;
    }
    onSend(draft);
    setDraft('');
  };

  const onComposerKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
  ): void => {
    // Enter sends; Shift+Enter inserts a newline.
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const togglePicker = (picker: 'mode' | 'model'): void => {
    setOpenPicker((prev) => (prev === picker ? null : picker));
    setOtherModelsOpen(false);
    setModelQuery('');
  };
  const closePicker = (): void => {
    setOpenPicker(null);
    setOtherModelsOpen(false);
    setModelQuery('');
  };
  const toggleOtherModels = (): void => setOtherModelsOpen((open) => !open);
  const closeOtherModels = (): void => setOtherModelsOpen(false);
  // Searching hides Other models: left open, it would come back with the focus when the field is cleared.
  const searchModels = (value: string): void => {
    setModelQuery(value);
    setOtherModelsOpen(false);
  };

  const selectedMode =
    modes.find((mode) => mode.id === currentModeId) ?? modes[0];
  // Shown only once the session says which model it is on: the first of the list could be a paid one it is not using.
  const selectedModel =
    currentModelId === undefined
      ? undefined
      : models.find((model) => model.id === currentModelId) ?? {
          id: currentModelId,
          name: currentModelId,
        };
  const { items: modelItems, otherModels } = modelMenuItems({
    models,
    providerNames,
    query: modelQuery,
    otherModelsOpen,
    labels: modelMenuLabels,
  });

  return {
    draft,
    setDraft,
    openPicker,
    togglePicker,
    closePicker,
    otherModelsOpen,
    toggleOtherModels,
    closeOtherModels,
    modelQuery,
    setModelQuery: searchModels,
    modelSearchable: models.length >= SEARCH_MIN_MODELS,
    modelItems,
    otherModels,
    inputRef,
    onComposerKeyDown,
    submit,
    canSend,
    selectedMode,
    selectedModel,
  };
};
