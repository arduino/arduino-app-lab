import { ReactNode } from 'react';

import { UseConsoleView } from './hooks/useConsoleView';

export interface ConsoleClipboard {
  writeText: (text: string) => Promise<void>;
}

export type ConsoleView = ReturnType<UseConsoleView>;

export interface ConsoleProps {
  view: ConsoleView;
  // Defaults to browserClipboard, which ignores a refused write.
  clipboard?: ConsoleClipboard;
  // Rendered above the log, for example a connection message.
  overlay?: ReactNode;
  classes?: {
    content?: string;
    wrapper?: string;
    trigger?: string;
    viewNewDataButton?: string;
  };
}
