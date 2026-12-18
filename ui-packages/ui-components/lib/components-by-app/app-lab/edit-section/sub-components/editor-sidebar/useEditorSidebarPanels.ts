import { useEffect, useRef, useState } from 'react';

import { EditorFilesPanelProps } from '../editor-files-panel/EditorFilesPanel';

export type EditorSidebarPanelId =
  | 'files'
  | 'bricks'
  | 'sketchLibraries'
  | 'search';

interface UseEditorSidebarPanelsParams {
  isCollapsed: boolean;
  toggleCollapsed: () => void;
  hasSketch?: boolean;
  // Without it there is no search panel.
  hasSearch?: boolean;
  // Changes when the host asks for the search panel (⇧⌘F, the editor's context menu).
  searchRequest?: number;
}

interface UseEditorSidebarPanelsResult {
  isPanelActive: (panel: EditorSidebarPanelId) => boolean;
  isPanelOpen: (panel: EditorSidebarPanelId) => boolean;
  openFilesPanel: () => void;
  openBricksPanel: () => void;
  openSketchLibrariesPanel: () => void;
  openSearchPanel: () => void;
  collapsedGroups: EditorFilesPanelProps['collapsedGroups'];
  toggleGroup: EditorFilesPanelProps['onToggleGroup'];
}

export const useEditorSidebarPanels = ({
  isCollapsed,
  toggleCollapsed,
  hasSketch,
  hasSearch = false,
  searchRequest,
}: UseEditorSidebarPanelsParams): UseEditorSidebarPanelsResult => {
  const [activePanel, setActivePanel] = useState<EditorSidebarPanelId>('files');
  useEffect(() => {
    if (hasSketch === false) {
      setActivePanel((current) =>
        current === 'sketchLibraries' ? 'files' : current,
      );
    }
  }, [hasSketch]);
  const [collapsedGroups, setCollapsedGroups] = useState<
    EditorFilesPanelProps['collapsedGroups']
  >({
    bricks: false,
    sketchLibraries: false,
    files: false,
  });

  const toggleGroup: EditorFilesPanelProps['onToggleGroup'] = (group): void => {
    setCollapsedGroups((current) => ({ ...current, [group]: !current[group] }));
  };

  // Only a request not seen yet opens the panel.
  const handledSearchRequest = useRef(searchRequest);
  useEffect(() => {
    if (!hasSearch || searchRequest === handledSearchRequest.current) {
      return;
    }
    handledSearchRequest.current = searchRequest;
    setActivePanel('search');
    if (isCollapsed) {
      toggleCollapsed();
    }
  }, [searchRequest, hasSearch, isCollapsed, toggleCollapsed]);

  const isPanelActive = (panel: EditorSidebarPanelId): boolean =>
    activePanel === panel && (panel !== 'search' || hasSearch);
  const isPanelOpen = (panel: EditorSidebarPanelId): boolean =>
    !isCollapsed && isPanelActive(panel);

  const openPanel = (panel: EditorSidebarPanelId): void => {
    setActivePanel(panel);
    if (isCollapsed) {
      toggleCollapsed();
    }
  };
  const openBricksPanel = (): void => openPanel('bricks');
  const openSketchLibrariesPanel = (): void => openPanel('sketchLibraries');
  const openSearchPanel = (): void => openPanel('search');
  const openFilesPanel = (): void => {
    openPanel('files');
    setCollapsedGroups((current) => ({ ...current, files: false }));
  };

  return {
    isPanelActive,
    isPanelOpen,
    openFilesPanel,
    openBricksPanel,
    openSketchLibrariesPanel,
    openSearchPanel,
    collapsedGroups,
    toggleGroup,
  };
};
