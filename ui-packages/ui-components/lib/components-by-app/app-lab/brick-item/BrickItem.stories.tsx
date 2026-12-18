import { isLocalBrick } from '@cloud-editor-mono/infrastructure';
import { Meta } from '@storybook/react-vite';
import { ReactElement, useState } from 'react';

import { GroupContextMenuArea } from '../edit-section/sub-components/editor-files-panel/group-context-menu-area/GroupContextMenuArea';
import BrickItem from './BrickItem';

export default {
  title: 'App Lab/BrickItem',
  component: BrickItem,
} as Meta<typeof BrickItem>;

const bricks = [
  { id: 'arduino:web_ui', name: 'Web UI', author: 'Arduino' },
  { id: 'arduino:camera', name: 'Camera', author: 'Arduino' },
  { id: 'app:my_brick', name: 'My brick', author: 'App' },
];

const BrickListContent = (): ReactElement => {
  const [selected, setSelected] = useState<string>();
  const [lastAction, setLastAction] = useState('none');

  return (
    <div style={{ width: '240px', padding: '24px' }}>
      <GroupContextMenuArea
        label="Bricks"
        actions={[
          {
            id: 'add-brick',
            label: 'Add brick',
            onAction: (): void => setLastAction('add brick'),
          },
        ]}
      >
        <div style={{ minHeight: '160px' }}>
          {bricks.map((brick) => {
            const onRename = isLocalBrick(brick)
              ? (): void => setLastAction(`rename ${brick.name}`)
              : undefined;
            return (
              <BrickItem
                key={brick.id}
                brick={brick}
                selected={brick.id === selected}
                onClick={(): void => setSelected(brick.id)}
                onDelete={(): void => setLastAction(`remove ${brick.name}`)}
                onRename={onRename}
              />
            );
          })}
        </div>
      </GroupContextMenuArea>
      <p>Last action: {lastAction}</p>
    </div>
  );
};

export const BrickList = {
  render: BrickListContent,
};
