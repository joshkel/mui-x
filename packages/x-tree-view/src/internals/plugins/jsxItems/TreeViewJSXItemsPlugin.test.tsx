import * as React from 'react';
import { act, createRenderer } from '@mui/internal-test-utils';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import type { SimpleTreeViewApiRef } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';
import { describe, it, expect, vi } from 'vitest';
import { useTreeViewContext } from '../../TreeViewProvider';

describe.each([true, false])('TreeViewJSXItemsPlugin (strict: %s)', (strict) => {
  const { render } = createRenderer({ strict });

  function SubscribeToStore({ onChange }: { onChange: () => void }) {
    const { store } = useTreeViewContext();
    React.useEffect(() => store.subscribe(onChange), [store, onChange]);
    return null;
  }

  it('should update the store once when many items unmount together', () => {
    const apiRef: SimpleTreeViewApiRef = { current: undefined };
    const onStoreChange = vi.fn();
    const setShowChildrenRef: { current: (show: boolean) => void } = { current: () => {} };
    const childIds = Array.from({ length: 50 }, (_, index) => `child-${index}`);

    function App() {
      const [showChildren, setShowChildren] = React.useState(true);
      React.useEffect(() => {
        setShowChildrenRef.current = setShowChildren;
      }, []);
      return (
        <SimpleTreeView apiRef={apiRef} defaultExpandedItems={['parent']}>
          <SubscribeToStore onChange={onStoreChange} />
          <TreeItem itemId="parent" label="parent">
            {showChildren &&
              childIds.map((itemId) => <TreeItem key={itemId} itemId={itemId} label={itemId} />)}
          </TreeItem>
        </SimpleTreeView>
      );
    }

    render(<App />);
    expect(apiRef.current!.getItem!('child-0')).not.to.equal(undefined);

    onStoreChange.mockClear();
    act(() => {
      setShowChildrenRef.current(false);
    });

    expect(childIds.map((itemId) => apiRef.current!.getItem!(itemId))).to.deep.equal(
      childIds.map(() => undefined),
    );
    // The parent's children change once, and the removed items are dropped once.
    expect(onStoreChange.mock.calls.length).to.be.at.most(3);
  });

  it('should keep an item that unmounts and remounts in the same commit', () => {
    const apiRef: SimpleTreeViewApiRef = { current: undefined };
    const setKeyRef: { current: (key: string) => void } = { current: () => {} };

    function App() {
      const [key, setKey] = React.useState('a');
      React.useEffect(() => {
        setKeyRef.current = setKey;
      }, []);
      return (
        <SimpleTreeView apiRef={apiRef}>
          <TreeItem key={key} itemId="item" label="item" />
        </SimpleTreeView>
      );
    }

    render(<App />);
    act(() => {
      setKeyRef.current('b');
    });

    expect(apiRef.current!.getItem!('item')).not.to.equal(undefined);
  });
});
