import { createUseCodeMirrorHook } from '@cloud-editor-mono/ide-toolkit/lib/code-mirror/createUseCodeMirrorHook';

import { consoleSetup } from '../codeMirrorConsoleSetup';

export const useConsole = createUseCodeMirrorHook(consoleSetup);
