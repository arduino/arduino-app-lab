import { Meta } from '@storybook/react-vite';
import { ReactElement, useState } from 'react';

import FileTree from './FileTree';
import { TreeNode } from './fileTree.type';

export default {
  title: 'App Lab/FileTree',
  component: FileTree,
} as Meta<typeof FileTree>;

const nodes: TreeNode[] = [
  {
    name: 'python',
    path: 'python',
    type: 'folder',
    children: [
      {
        name: 'main.py',
        path: 'python/main.py',
        type: 'file',
        extension: 'py',
        mimeType: 'text/x-python',
      },
    ],
  },
  {
    name: 'assets',
    path: 'assets',
    type: 'folder',
    children: [
      {
        name: 'logo.svg',
        path: 'assets/logo.svg',
        type: 'file',
        extension: 'svg',
        mimeType: 'image/svg+xml',
      },
    ],
  },
  {
    name: 'app.yaml',
    path: 'app.yaml',
    type: 'file',
    extension: 'yaml',
    mimeType: 'text/yaml',
  },
  {
    name: 'README.md',
    path: 'README.md',
    type: 'file',
    extension: 'md',
    mimeType: 'text/markdown',
  },
];

const FileTreeContent = ({
  isReadOnly = false,
}: {
  isReadOnly?: boolean;
}): ReactElement => {
  const [selectedNode, setSelectedNode] = useState<TreeNode>();
  const [lastAction, setLastAction] = useState('none');
  const log =
    (action: string) =>
    (...args: unknown[]): Promise<void> => {
      setLastAction(`${action} ${args.filter(Boolean).join(' ')}`);
      return Promise.resolve();
    };

  return (
    <div style={{ width: '280px', padding: '24px' }}>
      <FileTree
        height={240}
        nodes={nodes}
        selectedNode={selectedNode}
        isReadOnly={isReadOnly}
        isBricksSelected={false}
        selectedFileChange={setSelectedNode}
        onFolderSelect={(): void => undefined}
        renderNodeIcon={(): ReactElement => <span />}
        checkPathConflict={(): Promise<{
          hasDuplicate: boolean;
          conflictType: null;
        }> => Promise.resolve({ hasDuplicate: false, conflictType: null })}
        onFileCreate={log('create file')}
        onFolderCreate={log('create folder')}
        onFileRename={log('rename')}
        onFileDelete={log('delete')}
        onFileMove={log('move')}
        onResourceImport={(params): void =>
          setLastAction(`import ${JSON.stringify(params)}`)
        }
        onAddBrick={(): void => setLastAction('add brick')}
        onCreateBrick={(): void => setLastAction('create brick')}
        onAddSketchLibrary={(): void => setLastAction('add sketch library')}
      />
      <p>Last action: {lastAction}</p>
    </div>
  );
};

export const Default = {
  render: (): ReactElement => <FileTreeContent />,
};

export const ReadOnly = {
  render: (): ReactElement => <FileTreeContent isReadOnly />,
};
