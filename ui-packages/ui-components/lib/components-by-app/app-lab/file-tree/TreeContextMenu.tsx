import { useI18n } from '../../../i18n/useI18n';
import { Menu, MenuItem, MenuSection, MenuSeparator } from '../essential/menu';
import { TreeNode } from './fileTree.type';
import { messages } from './messages';

// An optional item shows only when its handler is passed.
type TreeContextMenuProps = {
  onCreate: (type: TreeNode['type']) => () => void;
  onAddBrick: () => void;
  onCreateBrick?: () => void;
  onAddSketch?: () => void;
  onAddSketchLibrary?: () => void;
  onResourceImport: (params: { path?: string; isFolder?: boolean }) => void;
};

const TreeContextMenu: React.FC<TreeContextMenuProps> = ({
  onCreate,
  onAddBrick,
  onCreateBrick,
  onAddSketch,
  onAddSketchLibrary,
  onResourceImport,
}: TreeContextMenuProps) => {
  const { formatMessage } = useI18n();

  return (
    <Menu size="small">
      <MenuSection>
        <MenuItem id="create-file" onAction={onCreate('file')}>
          {formatMessage(messages.createFile)}
        </MenuItem>
        <MenuItem id="create-folder" onAction={onCreate('folder')}>
          {formatMessage(messages.createFolder)}
        </MenuItem>
      </MenuSection>
      <MenuSeparator />
      <MenuSection>
        <MenuItem id="import-file" onAction={(): void => onResourceImport({})}>
          {formatMessage(messages.importFile)}
        </MenuItem>
        <MenuItem
          id="import-folder"
          onAction={(): void => onResourceImport({ isFolder: true })}
        >
          {formatMessage(messages.importFolder)}
        </MenuItem>
      </MenuSection>
      {(onAddSketch || onAddSketchLibrary) && (
        <>
          <MenuSeparator />
          <MenuSection>
            {onAddSketch && (
              <MenuItem id="add-sketch" onAction={onAddSketch}>
                {formatMessage(messages.addSketchFolder)}
              </MenuItem>
            )}
            {onAddSketchLibrary && (
              <MenuItem id="add-sketch-library" onAction={onAddSketchLibrary}>
                {formatMessage(messages.addSketchLibrary)}
              </MenuItem>
            )}
          </MenuSection>
        </>
      )}
      <MenuSeparator />
      <MenuSection>
        <MenuItem id="add-brick" onAction={onAddBrick}>
          {formatMessage(messages.addBrick)}
        </MenuItem>
        {onCreateBrick && (
          <MenuItem id="create-brick" onAction={onCreateBrick}>
            {formatMessage(messages.createBrick)}
          </MenuItem>
        )}
      </MenuSection>
    </Menu>
  );
};

export { TreeContextMenu };
