// Console panel sizing.
// Forced minimum drag size, also the floor enforced on a restored stored height.
export const CONSOLE_PANEL_MIN_SIZE_PX = 200;
// Size the console shrinks to when collapsed.
export const CONSOLE_PANEL_COLLAPSED_SIZE_PX = 36;
// Cap so a restored/resized console never reads as a fake "maximized" state.
export const CONSOLE_PANEL_MAX_FRACTION = 0.8;

// Editor panel sizing. Kept small so the console can grow near-full-height,
// but must be shared with `useWorkspacePanel` so it can compute the console's
// exact maximum size (group total − editor minSize).
export const EDITOR_PANEL_MIN_SIZE_PX = 48;

// Side panel sizing. The default is the 52 px activity bar plus a 300 px
// panel, the width the Bricks, Sketch libraries and Search rows are designed for.
export const SIDE_PANEL_DEFAULT_SIZE_PX = 352;
// Below this the Search in files row no longer fits: its text area is the content width minus 207 px.
export const SIDE_PANEL_MIN_SIZE_PX = 320;
export const SIDE_PANEL_MAX_SIZE_PX = 600;
export const SIDE_PANEL_COLLAPSED_SIZE_PX = 52;

// References panel sizing.
export const LSP_REFERENCES_PANEL_DEFAULT_SIZE_PX = 312;
export const LSP_REFERENCES_PANEL_MIN_SIZE_PX = 200;
