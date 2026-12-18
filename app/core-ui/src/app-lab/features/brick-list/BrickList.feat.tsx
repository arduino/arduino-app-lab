import {
  BrickDetail,
  BrickListItem,
  BricksList,
  ListSearchBar,
  ListSearchEmpty,
  PageLayout,
  TopBar,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useSearch } from '@tanstack/react-router';
import clsx from 'clsx';

import { messages } from '../../hooks/messages';
import styles from './brick-list.module.scss';
import { useBrickListLogic } from './brickList.logic';

const BrickList: React.FC = () => {
  const { brickId, tab } = useSearch({ from: '/bricks' });
  const { formatMessage } = useI18n();

  const {
    visibleBricks,
    searchBarProps,
    searchQuery,
    isPending: bricksLoading,
    selectedBrick,
    brickDetailLogic,
    setSelectedBrick,
    selectedTab,
    setSelectedTab,
    boardName,
    boardOffline,
    retryBrickDetail,
  } = useBrickListLogic({ brickId, tab });

  return (
    <PageLayout flushTop header={<TopBar pathItems={['bricks']} />}>
      <div className={styles['container']}>
        {/* Loading state */}
        {bricksLoading ? <BrickListItem variant="skeleton" /> : null}
        {!bricksLoading && selectedBrick && (
          <div className={styles['split']}>
            <div
              className={clsx(styles['split-item'], styles['split-item-left'])}
            >
              <ListSearchBar
                {...searchBarProps}
                className={styles['search-bar']}
              />
              <BricksList
                bricks={visibleBricks}
                selectedBrick={selectedBrick}
                onClick={setSelectedBrick}
                showAuthorIcon
                classes={{ container: styles['list'] }}
                empty={
                  <ListSearchEmpty
                    items={formatMessage(messages.brickNoMatchItems)}
                    query={searchQuery}
                  />
                }
              />
            </div>

            <div
              className={clsx(styles['split-item'], styles['split-item-right'])}
            >
              <BrickDetail
                aiModelsView="table"
                brickId={selectedBrick?.id ?? ''}
                brickDetailLogic={brickDetailLogic}
                selectedTab={selectedTab}
                onSelectedTabChange={setSelectedTab}
                showInstallStatus
                boardName={boardName}
                isBoardOffline={boardOffline}
                onTryAgain={retryBrickDetail}
              />
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default BrickList;
