import { useI18n } from '../../../i18n/useI18n';
import { Menu, MenuItem, MenuSection, MenuSeparator } from '../essential/menu';
import { TreeNode } from './fileTree.type';
import { messages } from './messages';
import { canBeDeleted, canBeRenamed, isFolderNode } from './utils';

type FileContextMenuProps = {
  node: TreeNode;
  onRename: () => void;
  onCreate: (type: TreeNode['type'], path: string) => () => void;
  onDelete: () => void;
  onResourceImport: (params: { path?: string; isFolder?: boolean }) => void;
};

const FileContextMenu: React.FC<FileContextMenuProps> = ({
  node,
  onRename,
  onCreate,
  onDelete,
  onResourceImport,
}: FileContextMenuProps) => {
  const { formatMessage } = useI18n();
  const isFolder = isFolderNode(node);
  const canRename = canBeRenamed(node);
  const canDelete = canBeDeleted(node);

  return (
    <Menu size="small">
      {isFolder && (
        <>
          <MenuSection>
            <MenuItem id="create-file" onAction={onCreate('file', node.path)}>
              {formatMessage(messages.createFile)}
            </MenuItem>
            <MenuItem
              id="create-folder"
              onAction={onCreate('folder', node.path)}
            >
              {formatMessage(messages.createFolder)}
            </MenuItem>
          </MenuSection>
          <MenuSeparator />
          <MenuSection>
            <MenuItem
              id="import-file"
              onAction={(): void => onResourceImport({ path: node.path })}
            >
              {formatMessage(messages.importFile)}
            </MenuItem>
            <MenuItem
              id="import-folder"
              onAction={(): void =>
                onResourceImport({ path: node.path, isFolder: true })
              }
            >
              {formatMessage(messages.importFolder)}
            </MenuItem>
          </MenuSection>
        </>
      )}
      {isFolder && (canRename || canDelete) && <MenuSeparator />}
      {(canRename || canDelete) && (
        <MenuSection>
          {canRename && (
            <MenuItem id="rename" onAction={onRename}>
              {formatMessage(messages.rename)}
            </MenuItem>
          )}
          {canDelete && (
            <MenuItem id="delete" isDestructive onAction={onDelete}>
              {formatMessage(messages.delete)}
            </MenuItem>
          )}
        </MenuSection>
      )}
    </Menu>
  );
};

export { FileContextMenu };
