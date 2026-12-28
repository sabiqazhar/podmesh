import { Check, ChevronDown, HardDrive, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { PopoverMenu } from './PopoverMenu';
import type { VaultMeta } from './vault';

interface VaultSwitcherProps {
  vaults: VaultMeta[];
  activeVaultId: string;
  onSwitch: (id: string) => void;
  onCreate: () => void;
}

export function VaultSwitcher({ vaults, activeVaultId, onSwitch, onCreate }: VaultSwitcherProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);

  function openMenu() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setMenuPosition({ x: rect.left, y: rect.bottom + 4 });
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="vault-switcher"
        aria-label={`Vault: ${vaults.find((vault) => vault.id === activeVaultId)?.name ?? ''}`}
        aria-haspopup="menu"
        aria-expanded={menuPosition !== null}
        title="Current vault"
        onClick={openMenu}
      >
        <HardDrive size={14} aria-hidden="true" />
        <span className="vault-switcher-name">
          {vaults.find((vault) => vault.id === activeVaultId)?.name ?? 'Vault'}
        </span>
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      {menuPosition && (
        <PopoverMenu
          label="Vaults"
          position={menuPosition}
          onClose={() => setMenuPosition(null)}
          note="Vaults are stored locally in this browser."
          items={[
            ...vaults.map((vault) => ({
              id: vault.id,
              label: vault.name,
              icon:
                vault.id === activeVaultId ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <HardDrive size={14} aria-hidden="true" />
                ),
              onSelect: () => onSwitch(vault.id),
            })),
            {
              id: 'new-vault',
              label: 'New vault',
              icon: <Plus size={14} aria-hidden="true" />,
              separatorBefore: true,
              onSelect: onCreate,
            },
          ]}
        />
      )}
    </>
  );
}
