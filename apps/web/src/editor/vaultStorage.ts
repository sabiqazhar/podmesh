import {
  createInitialVault,
  createInitialWorkspace,
  purgeExpiredTrash,
  type VaultEntry,
  type VaultNode,
  type VaultState,
  type VaultWorkspace,
} from './vault';
import type { Direction } from './board';

export interface VaultStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export const VAULTS_STORAGE_KEY = 'podmesh:vaults';
const LEGACY_VAULT_STORAGE_KEY = 'podmesh:vault';
const LEGACY_BOARD_STORAGE_KEY = 'podmesh:board';

export interface WorkspaceLoadResult {
  workspace: VaultWorkspace;
  error: string | null;
}

function isDirection(value: unknown): value is Direction {
  return value === 'TD' || value === 'LR' || value === 'BT' || value === 'RL';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isVaultNode(value: unknown): value is VaultNode {
  if (!isRecord(value)) {
    return false;
  }
  const { id, kind, name, parentId, trashedAt, trashRootId } = value;
  if (typeof id !== 'string' || typeof name !== 'string') {
    return false;
  }
  if (kind !== 'folder' && kind !== 'file') {
    return false;
  }
  if (parentId !== null && typeof parentId !== 'string') {
    return false;
  }
  if (trashedAt !== null && typeof trashedAt !== 'number') {
    return false;
  }
  if (trashRootId !== null && typeof trashRootId !== 'string') {
    return false;
  }
  if (kind === 'file') {
    if (!isDirection(value.direction) || typeof value.showGrid !== 'boolean') {
      return false;
    }
  }
  return true;
}

function isVaultState(value: unknown): value is VaultState {
  if (!isRecord(value)) {
    return false;
  }
  const { nodes, openTabs, activeFileId, recentFileIds, sidebarTab, expandedFolderIds } = value;
  if (!Array.isArray(nodes) || !nodes.every(isVaultNode)) {
    return false;
  }
  if (!Array.isArray(openTabs) || !openTabs.every((id) => typeof id === 'string')) {
    return false;
  }
  if (activeFileId !== null && typeof activeFileId !== 'string') {
    return false;
  }
  if (!Array.isArray(recentFileIds) || !recentFileIds.every((id) => typeof id === 'string')) {
    return false;
  }
  if (sidebarTab !== 'files' && sidebarTab !== 'shapes' && sidebarTab !== 'outline') {
    return false;
  }
  if (
    !Array.isArray(expandedFolderIds) ||
    !expandedFolderIds.every((id) => typeof id === 'string')
  ) {
    return false;
  }
  return true;
}

function isVaultWorkspace(value: unknown): value is VaultWorkspace {
  if (!isRecord(value)) {
    return false;
  }
  const { activeVaultId, vaults } = value;
  if (typeof activeVaultId !== 'string' || !Array.isArray(vaults) || vaults.length === 0) {
    return false;
  }
  return vaults.every((entry) => {
    if (!isRecord(entry)) {
      return false;
    }
    const { id, name, state } = entry;
    return typeof id === 'string' && typeof name === 'string' && isVaultState(state);
  });
}

function sanitizeVault(state: VaultState): VaultState {
  const activeFiles = new Set(state.nodes.filter(isActiveFile).map((node) => node.id));
  const activeFolders = new Set(state.nodes.filter(isActiveFolder).map((node) => node.id));
  const openTabs = [...new Set(state.openTabs.filter((id) => activeFiles.has(id)))];
  const activeFileId =
    state.activeFileId !== null && openTabs.includes(state.activeFileId)
      ? state.activeFileId
      : null;
  const recentFileIds = [...new Set(state.recentFileIds.filter((id) => activeFiles.has(id)))];
  const expandedFolderIds = [
    ...new Set(state.expandedFolderIds.filter((id) => activeFolders.has(id))),
  ];
  return { ...state, openTabs, activeFileId, recentFileIds, expandedFolderIds };
}

function isActiveFile(node: VaultNode): node is Extract<VaultNode, { kind: 'file' }> {
  return node.kind === 'file' && node.trashedAt === null;
}

function isActiveFolder(node: VaultNode): node is Extract<VaultNode, { kind: 'folder' }> {
  return node.kind === 'folder' && node.trashedAt === null;
}

function sanitizeWorkspace(workspace: VaultWorkspace): VaultWorkspace {
  const fallbackEntry: VaultEntry = {
    id: 'vault-personal',
    name: 'Personal vault',
    state: createInitialVault(),
  };
  const vaults = workspace.vaults.map((entry) => ({
    ...entry,
    state: purgeExpiredTrash(sanitizeVault(entry.state)),
  }));
  const active =
    vaults.find((entry) => entry.id === workspace.activeVaultId) ?? vaults[0] ?? fallbackEntry;
  return { activeVaultId: active.id, vaults: vaults.length > 0 ? vaults : [fallbackEntry] };
}

function wrapVault(name: string, state: VaultState): VaultWorkspace {
  const entry: VaultEntry = { id: 'vault-personal', name, state };
  return { activeVaultId: entry.id, vaults: [entry] };
}

function migrateLegacyBoard(store: VaultStorage): VaultWorkspace {
  const vault = createInitialVault();
  try {
    const raw = store.getItem(LEGACY_BOARD_STORAGE_KEY);
    if (!raw) {
      return wrapVault('Personal vault', vault);
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return wrapVault('Personal vault', vault);
    }
    const title =
      typeof parsed.title === 'string' && parsed.title.trim() !== ''
        ? parsed.title.trim().slice(0, 80)
        : undefined;
    const direction = isDirection(parsed.direction) ? parsed.direction : undefined;
    const showGrid = typeof parsed.showGrid === 'boolean' ? parsed.showGrid : undefined;
    const nodes = vault.nodes.map((node) => {
      if (node.kind !== 'file') {
        return node;
      }
      return {
        ...node,
        name: title ?? node.name,
        direction: direction ?? node.direction,
        showGrid: showGrid ?? node.showGrid,
      };
    });
    return wrapVault('Personal vault', { ...vault, nodes });
  } catch {
    return wrapVault('Personal vault', vault);
  }
}

function migrateLegacyVault(store: VaultStorage): VaultWorkspace {
  const raw = store.getItem(LEGACY_VAULT_STORAGE_KEY);
  if (!raw) {
    return migrateLegacyBoard(store);
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isVaultState(parsed)) {
      return wrapVault('Personal vault', purgeExpiredTrash(sanitizeVault(parsed)));
    }
  } catch {
    // Corrupt legacy data: start fresh below.
  }
  return createInitialWorkspace();
}

function defaultStorage(): { store: VaultStorage | null; error: string | null } {
  if (typeof window === 'undefined') {
    return { store: null, error: null };
  }
  try {
    return { store: window.localStorage, error: null };
  } catch {
    return {
      store: null,
      error: 'Browser storage is unavailable, so your vault could not be loaded.',
    };
  }
}

export function loadWorkspace(storage?: VaultStorage): WorkspaceLoadResult {
  const initial = createInitialWorkspace();
  if (storage) {
    try {
      const raw = storage.getItem(VAULTS_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (!isVaultWorkspace(parsed)) {
          return { workspace: initial, error: 'Stored vault data is invalid.' };
        }
        return { workspace: sanitizeWorkspace(parsed), error: null };
      }
      return { workspace: migrateLegacyVault(storage), error: null };
    } catch {
      return { workspace: initial, error: 'Stored vault data is invalid.' };
    }
  }

  const { store, error } = defaultStorage();
  if (error) {
    return { workspace: initial, error };
  }
  if (!store) {
    return { workspace: initial, error: null };
  }
  return loadWorkspace(store);
}

export function saveWorkspace(workspace: VaultWorkspace, storage?: VaultStorage): boolean {
  const store = storage ?? defaultStorage().store;
  if (!store) {
    return false;
  }
  try {
    store.setItem(VAULTS_STORAGE_KEY, JSON.stringify(workspace));
    return true;
  } catch {
    return false;
  }
}

export function resetWorkspace(storage?: VaultStorage): WorkspaceLoadResult {
  const store = storage ?? defaultStorage().store;
  if (store) {
    for (const key of [VAULTS_STORAGE_KEY, LEGACY_VAULT_STORAGE_KEY, LEGACY_BOARD_STORAGE_KEY]) {
      try {
        store.removeItem?.(key);
      } catch {
        // Removing stored data is best-effort; a fresh workspace is returned regardless.
      }
    }
  }
  return { workspace: createInitialWorkspace(), error: null };
}
