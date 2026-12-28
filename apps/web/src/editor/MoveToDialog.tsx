import { Folder, HardDrive } from 'lucide-react';
import { useId, useState } from 'react';
import { Dialog } from './Dialog';
import { getChildren, getMoveBlockReason, getNode, type VaultState } from './vault';

interface MoveToDialogProps {
  vault: VaultState;
  nodeId: string;
  onClose: () => void;
  onMove: (id: string, targetParentId: string | null) => void;
}

interface MoveOption {
  key: string;
  id: string | null;
  name: string;
  depth: number;
  disabledReason: string | null;
}

function collectFolderOptions(
  vault: VaultState,
  nodeId: string,
  node: { kind: 'file' | 'folder'; parentId: string | null; name: string },
  parentId: string | null,
  depth: number,
  options: MoveOption[],
) {
  for (const child of getChildren(vault, parentId)) {
    if (child.kind !== 'folder') {
      continue;
    }
    const disabledReason =
      child.id === node.parentId ? 'Current location' : getMoveBlockReason(vault, nodeId, child.id);
    options.push({
      key: child.id,
      id: child.id,
      name: child.name,
      depth,
      disabledReason,
    });
    collectFolderOptions(vault, nodeId, node, child.id, depth + 1, options);
  }
}

export function MoveToDialog({ vault, nodeId, onClose, onMove }: MoveToDialogProps) {
  const groupName = useId();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const node = getNode(vault, nodeId);

  if (!node || node.trashedAt !== null) {
    return null;
  }

  const rootDisabledReason =
    node.parentId === null ? 'Current location' : getMoveBlockReason(vault, nodeId, null);
  const options: MoveOption[] = [
    {
      key: 'root',
      id: null,
      name: 'Vault root',
      depth: 0,
      disabledReason: rootDisabledReason,
    },
  ];
  collectFolderOptions(vault, nodeId, node, null, 1, options);

  const firstEnabled = options.find((option) => option.disabledReason === null);
  const selectedOption = options.find((option) => option.key === selectedKey);

  function handleMove() {
    if (!selectedOption || selectedOption.disabledReason !== null) {
      return;
    }
    onMove(nodeId, selectedOption.id);
    onClose();
  }

  return (
    <Dialog
      title="Move to…"
      description={`Choose a destination folder for "${node.name}".`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="button-primary"
            disabled={!selectedOption || selectedOption.disabledReason !== null}
            onClick={handleMove}
          >
            Move
          </button>
        </>
      }
    >
      <div className="move-list" role="radiogroup" aria-label="Destination folder">
        {options.map((option) => {
          const disabled = option.disabledReason !== null;
          return (
            <label
              key={option.key}
              className={`move-option${disabled ? ' is-disabled' : ''}`}
              style={{ paddingLeft: 8 + option.depth * 12 }}
              title={option.disabledReason ?? undefined}
            >
              <input
                type="radio"
                name={groupName}
                value={option.key}
                checked={selectedKey === option.key}
                disabled={disabled}
                data-autofocus={option.key === firstEnabled?.key ? true : undefined}
                onChange={() => setSelectedKey(option.key)}
              />
              {option.id === null ? (
                <HardDrive size={15} aria-hidden="true" />
              ) : (
                <Folder size={15} aria-hidden="true" />
              )}
              <span className="move-option-name">{option.name}</span>
              {option.disabledReason && (
                <span className="move-option-hint">{option.disabledReason}</span>
              )}
            </label>
          );
        })}
      </div>
    </Dialog>
  );
}
