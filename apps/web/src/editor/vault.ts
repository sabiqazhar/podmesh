import type { Direction } from './board';

interface VaultNodeBase {
  id: string;
  name: string;
  parentId: string | null;
  trashedAt: number | null;
  trashRootId: string | null;
}

export interface FolderNode extends VaultNodeBase {
  kind: 'folder';
}

export interface BoardFileNode extends VaultNodeBase {
  kind: 'file';
  direction: Direction;
  showGrid: boolean;
}

export type VaultNode = FolderNode | BoardFileNode;
export type SidebarTab = 'files' | 'shapes' | 'outline';

export interface VaultState {
  nodes: VaultNode[];
  openTabs: string[];
  activeFileId: string | null;
  recentFileIds: string[];
  sidebarTab: SidebarTab;
  expandedFolderIds: string[];
}

export const DEFAULT_BOARD_NAME = 'Untitled board';
export const VAULT_ROOT_LABEL = 'Vault root';
export const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const DEFAULT_FILE_ID = 'board-untitled';

let fallbackCounter = 0;

function makeId(prefix: 'folder' | 'file' | 'vault'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  fallbackCounter += 1;
  return `${prefix}-${Date.now()}-${fallbackCounter}`;
}

export function createInitialVault(): VaultState {
  const file: BoardFileNode = {
    id: DEFAULT_FILE_ID,
    kind: 'file',
    name: DEFAULT_BOARD_NAME,
    parentId: null,
    trashedAt: null,
    trashRootId: null,
    direction: 'TD',
    showGrid: true,
  };

  return {
    nodes: [file],
    openTabs: [file.id],
    activeFileId: file.id,
    recentFileIds: [file.id],
    sidebarTab: 'files',
    expandedFolderIds: [],
  };
}

export interface VaultMeta {
  id: string;
  name: string;
}

export interface VaultEntry extends VaultMeta {
  state: VaultState;
}

export interface VaultWorkspace {
  activeVaultId: string;
  vaults: VaultEntry[];
}

export function createEmptyVaultState(): VaultState {
  return {
    nodes: [],
    openTabs: [],
    activeFileId: null,
    recentFileIds: [],
    sidebarTab: 'files',
    expandedFolderIds: [],
  };
}

export function createInitialWorkspace(): VaultWorkspace {
  const vault: VaultEntry = {
    id: 'vault-personal',
    name: 'Personal vault',
    state: createInitialVault(),
  };
  return { activeVaultId: vault.id, vaults: [vault] };
}

export function getActiveVault(workspace: VaultWorkspace): VaultEntry {
  const fallback: VaultEntry = {
    id: 'vault-personal',
    name: 'Personal vault',
    state: createInitialVault(),
  };
  return (
    workspace.vaults.find((vault) => vault.id === workspace.activeVaultId) ??
    workspace.vaults[0] ??
    fallback
  );
}

export function updateActiveVaultState(
  workspace: VaultWorkspace,
  update: VaultState | ((current: VaultState) => VaultState),
): VaultWorkspace {
  const activeId = getActiveVault(workspace).id;
  return {
    ...workspace,
    vaults: workspace.vaults.map((vault) =>
      vault.id === activeId
        ? { ...vault, state: typeof update === 'function' ? update(vault.state) : update }
        : vault,
    ),
  };
}

export function switchVault(workspace: VaultWorkspace, id: string): VaultWorkspace {
  if (workspace.activeVaultId === id || !workspace.vaults.some((vault) => vault.id === id)) {
    return workspace;
  }
  return { ...workspace, activeVaultId: id };
}

function uniqueVaultName(workspace: VaultWorkspace, base: string): string {
  const taken = new Set(workspace.vaults.map((vault) => vault.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) {
    return base;
  }
  let index = 2;
  while (taken.has(`${base} ${index}`.toLowerCase())) {
    index += 1;
  }
  return `${base} ${index}`;
}

export interface CreateVaultResult {
  workspace: VaultWorkspace;
  id: string | null;
  error: string | null;
}

export function createVault(workspace: VaultWorkspace, rawName?: string): CreateVaultResult {
  const name =
    rawName === undefined || rawName.trim() === ''
      ? uniqueVaultName(workspace, 'New vault')
      : rawName.trim();
  if (name.length > 80 || name.includes('/') || name.includes('\\')) {
    return {
      workspace,
      id: null,
      error: 'Vault name must be 1-80 characters without "/" or "\\".',
    };
  }

  const entry: VaultEntry = { id: makeId('vault'), name, state: createEmptyVaultState() };
  return {
    workspace: {
      ...workspace,
      activeVaultId: entry.id,
      vaults: [...workspace.vaults, entry],
    },
    id: entry.id,
    error: null,
  };
}

export function getNode(state: VaultState, id: string): VaultNode | undefined {
  return state.nodes.find((node) => node.id === id);
}

function isActiveNode(node: VaultNode | undefined): node is VaultNode {
  return node !== undefined && node.trashedAt === null;
}

function isActiveFolder(node: VaultNode | undefined): node is FolderNode {
  return isActiveNode(node) && node.kind === 'folder';
}

function isActiveFile(node: VaultNode | undefined): node is BoardFileNode {
  return isActiveNode(node) && node.kind === 'file';
}

function sortNodes(nodes: VaultNode[]): VaultNode[] {
  return [...nodes].sort((a, b) => {
    if (a.kind !== b.kind) {
      return a.kind === 'folder' ? -1 : 1;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
}

export function getChildren(state: VaultState, parentId: string | null): VaultNode[] {
  return sortNodes(
    state.nodes.filter((node) => node.parentId === parentId && node.trashedAt === null),
  );
}

export function getActiveFile(state: VaultState): BoardFileNode | undefined {
  if (!state.activeFileId) {
    return undefined;
  }
  const node = getNode(state, state.activeFileId);
  return node?.kind === 'file' && node.trashedAt === null ? node : undefined;
}

export function validateNodeName(
  state: VaultState,
  rawName: string,
  parentId: string | null,
  ignoreId?: string,
): string | null {
  const name = rawName.trim();
  if (name === '') {
    return 'Name is required.';
  }
  if (name.length > 80) {
    return 'Name must be 80 characters or fewer.';
  }
  if (name.includes('/') || name.includes('\\')) {
    return 'Name cannot contain "/" or "\\".';
  }

  const duplicate = state.nodes.some(
    (node) =>
      node.id !== ignoreId &&
      node.parentId === parentId &&
      node.trashedAt === null &&
      node.name.toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) {
    return 'A file or folder with this name already exists here.';
  }

  return null;
}

export function uniqueName(state: VaultState, base: string, parentId: string | null): string {
  const taken = new Set(
    state.nodes
      .filter((node) => node.parentId === parentId && node.trashedAt === null)
      .map((node) => node.name.toLowerCase()),
  );

  if (!taken.has(base.toLowerCase())) {
    return base;
  }

  let index = 2;
  while (taken.has(`${base} ${index}`.toLowerCase())) {
    index += 1;
  }
  return `${base} ${index}`;
}

export interface CreateNodeResult {
  state: VaultState;
  id: string | null;
  error: string | null;
}

export interface VaultResult {
  state: VaultState;
  error: string | null;
}

function resolveParentId(state: VaultState, parentId: string | null): string | null | undefined {
  if (parentId === null) {
    return null;
  }
  return isActiveFolder(getNode(state, parentId)) ? parentId : undefined;
}

function addExpandedFolder(state: VaultState, folderId: string | null): string[] {
  if (folderId === null || state.expandedFolderIds.includes(folderId)) {
    return state.expandedFolderIds;
  }
  return [...state.expandedFolderIds, folderId];
}

function collectAncestorFolderIds(state: VaultState, folderId: string | null): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  let currentId = folderId;
  while (currentId !== null && !seen.has(currentId)) {
    seen.add(currentId);
    const folder = getNode(state, currentId);
    if (!folder || folder.kind !== 'folder') {
      break;
    }
    ids.push(folder.id);
    currentId = folder.parentId;
  }
  return ids;
}

export function expandAncestors(state: VaultState, id: string): VaultState {
  const node = getNode(state, id);
  if (!node) {
    return state;
  }

  const expanded = new Set(state.expandedFolderIds);
  for (const folderId of collectAncestorFolderIds(state, node.parentId)) {
    expanded.add(folderId);
  }
  return { ...state, expandedFolderIds: [...expanded] };
}

export function createBoard(
  state: VaultState,
  parentId: string | null,
  rawName?: string,
): CreateNodeResult {
  const resolvedParentId = resolveParentId(state, parentId);
  if (resolvedParentId === undefined) {
    return { state, id: null, error: 'Target folder not found.' };
  }

  const name =
    rawName === undefined
      ? uniqueName(state, DEFAULT_BOARD_NAME, resolvedParentId)
      : rawName.trim();
  const error = validateNodeName(state, name, resolvedParentId);
  if (error) {
    return { state, id: null, error };
  }

  const id = makeId('file');
  const file: BoardFileNode = {
    id,
    kind: 'file',
    name,
    parentId: resolvedParentId,
    trashedAt: null,
    trashRootId: null,
    direction: 'TD',
    showGrid: true,
  };

  return {
    state: {
      ...state,
      nodes: [...state.nodes, file],
      openTabs: [...state.openTabs, id],
      activeFileId: id,
      recentFileIds: [id, ...state.recentFileIds.filter((fileId) => fileId !== id)],
      expandedFolderIds: addExpandedFolder(state, resolvedParentId),
    },
    id,
    error: null,
  };
}

export function createFolder(
  state: VaultState,
  parentId: string | null,
  rawName?: string,
): CreateNodeResult {
  const resolvedParentId = resolveParentId(state, parentId);
  if (resolvedParentId === undefined) {
    return { state, id: null, error: 'Target folder not found.' };
  }

  const name =
    rawName === undefined ? uniqueName(state, 'New folder', resolvedParentId) : rawName.trim();
  const error = validateNodeName(state, name, resolvedParentId);
  if (error) {
    return { state, id: null, error };
  }

  const id = makeId('folder');
  const folder: FolderNode = {
    id,
    kind: 'folder',
    name,
    parentId: resolvedParentId,
    trashedAt: null,
    trashRootId: null,
  };

  return {
    state: {
      ...state,
      nodes: [...state.nodes, folder],
      expandedFolderIds: [...addExpandedFolder(state, resolvedParentId), id],
    },
    id,
    error: null,
  };
}

export function renameNode(state: VaultState, id: string, rawName: string): VaultResult {
  const node = getNode(state, id);
  if (!node || node.trashedAt !== null) {
    return { state, error: 'Item not found.' };
  }

  const name = rawName.trim();
  const error = validateNodeName(state, name, node.parentId, id);
  if (error) {
    return { state, error };
  }

  return {
    state: {
      ...state,
      nodes: state.nodes.map((candidate) =>
        candidate.id === id ? { ...candidate, name } : candidate,
      ),
    },
    error: null,
  };
}

export function getDescendantIds(state: VaultState, id: string): string[] {
  const result: string[] = [];
  const queue = [id];
  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    if (current === undefined) {
      continue;
    }
    for (const node of state.nodes) {
      if (
        node.parentId === current &&
        node.trashedAt === null &&
        !result.includes(node.id) &&
        node.id !== id
      ) {
        result.push(node.id);
        queue.push(node.id);
      }
    }
  }
  return result;
}

export function getMoveBlockReason(
  state: VaultState,
  id: string,
  targetParentId: string | null,
): string | null {
  const node = getNode(state, id);
  if (!isActiveNode(node)) {
    return 'Item not found.';
  }
  if (targetParentId === id) {
    return 'Cannot move into itself';
  }
  if (node.parentId === targetParentId) {
    return 'Current location';
  }
  if (targetParentId !== null) {
    const target = getNode(state, targetParentId);
    if (!isActiveFolder(target)) {
      return 'Target folder not found.';
    }
    if (node.kind === 'folder' && getDescendantIds(state, id).includes(target.id)) {
      return 'Cannot move into its contents';
    }
  }
  const duplicate = state.nodes.some(
    (candidate) =>
      candidate.id !== id &&
      candidate.parentId === targetParentId &&
      candidate.trashedAt === null &&
      candidate.name.toLowerCase() === node.name.toLowerCase(),
  );
  if (duplicate) {
    return 'Name already exists here';
  }
  return null;
}

export function canMoveNode(state: VaultState, id: string, targetParentId: string | null): boolean {
  return getMoveBlockReason(state, id, targetParentId) === null;
}

export function moveNode(
  state: VaultState,
  id: string,
  targetParentId: string | null,
): VaultResult {
  const node = getNode(state, id);
  if (!isActiveNode(node)) {
    return { state, error: 'Item not found.' };
  }
  if (targetParentId !== null && !isActiveFolder(getNode(state, targetParentId))) {
    return { state, error: 'Target folder not found.' };
  }
  if (
    targetParentId === id ||
    (node.kind === 'folder' &&
      targetParentId !== null &&
      getDescendantIds(state, id).includes(targetParentId))
  ) {
    return { state, error: 'Cannot move a folder into itself or its contents.' };
  }
  if (node.parentId === targetParentId) {
    return { state, error: null };
  }

  const error = validateNodeName(state, node.name, targetParentId, id);
  if (error) {
    return { state, error };
  }

  return {
    state: {
      ...state,
      nodes: state.nodes.map((candidate) =>
        candidate.id === id ? { ...candidate, parentId: targetParentId } : candidate,
      ),
      expandedFolderIds: addExpandedFolder(state, targetParentId),
    },
    error: null,
  };
}

export interface TrashResult {
  state: VaultState;
  rootId: string | null;
  error: string | null;
}

export function trashNode(state: VaultState, id: string, now = Date.now()): TrashResult {
  const node = getNode(state, id);
  if (!isActiveNode(node)) {
    return { state, rootId: null, error: 'Item not found.' };
  }

  const removedIds = new Set([id, ...getDescendantIds(state, id)]);
  const nodes: VaultNode[] = state.nodes.map((candidate) =>
    removedIds.has(candidate.id) ? { ...candidate, trashedAt: now, trashRootId: id } : candidate,
  );
  const openTabs = state.openTabs.filter((tabId) => !removedIds.has(tabId));
  const activeIndex = state.activeFileId ? state.openTabs.indexOf(state.activeFileId) : -1;
  let activeFileId = state.activeFileId;
  if (activeFileId !== null && removedIds.has(activeFileId)) {
    activeFileId =
      openTabs.length === 0
        ? null
        : (openTabs[Math.min(Math.max(activeIndex, 0), openTabs.length - 1)] ?? null);
  }

  return {
    state: {
      ...state,
      nodes,
      openTabs,
      activeFileId,
      recentFileIds: state.recentFileIds.filter((fileId) => !removedIds.has(fileId)),
      expandedFolderIds: state.expandedFolderIds.filter((folderId) => !removedIds.has(folderId)),
      sidebarTab: activeFileId === null ? 'files' : state.sidebarTab,
    },
    rootId: id,
    error: null,
  };
}

export function getFolderPath(state: VaultState, folderId: string | null): string {
  const names = collectAncestorFolderIds(state, folderId)
    .reverse()
    .map((id) => getNode(state, id)?.name)
    .filter((name): name is string => typeof name === 'string');
  return names.length === 0 ? VAULT_ROOT_LABEL : names.join(' / ');
}

export interface TrashItem {
  id: string;
  name: string;
  kind: VaultNode['kind'];
  childCount: number;
  deletedAt: number;
  originalPath: string;
}

export function getTrashItems(state: VaultState): TrashItem[] {
  return state.nodes
    .filter((node) => node.trashedAt !== null && node.trashRootId === node.id)
    .map((node) => ({
      id: node.id,
      name: node.name,
      kind: node.kind,
      childCount: state.nodes.filter(
        (candidate) => candidate.trashRootId === node.id && candidate.id !== node.id,
      ).length,
      deletedAt: node.trashedAt ?? 0,
      originalPath: getFolderPath(state, node.parentId),
    }))
    .sort(
      (a, b) =>
        b.deletedAt - a.deletedAt ||
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
    );
}

export function restoreNode(state: VaultState, rootId: string): VaultResult {
  const root = getNode(state, rootId);
  if (!root || root.trashedAt === null || root.trashRootId !== rootId) {
    return { state, error: 'Item not found in Trash.' };
  }

  const subtreeIds = new Set(
    state.nodes.filter((node) => node.trashRootId === rootId).map((node) => node.id),
  );
  const originalParent = root.parentId === null ? null : getNode(state, root.parentId);
  const targetParentId =
    originalParent !== null && isActiveFolder(originalParent) ? originalParent.id : null;
  const name = uniqueName(state, root.name, targetParentId);

  const nodes: VaultNode[] = state.nodes.map((candidate) => {
    if (!subtreeIds.has(candidate.id)) {
      return candidate;
    }
    if (candidate.id === rootId) {
      return {
        ...candidate,
        parentId: targetParentId,
        name,
        trashedAt: null,
        trashRootId: null,
      };
    }
    return { ...candidate, trashedAt: null, trashRootId: null };
  });

  return {
    state: {
      ...state,
      nodes,
      expandedFolderIds: addExpandedFolder(state, targetParentId),
    },
    error: null,
  };
}

export function deletePermanently(state: VaultState, rootId: string): VaultResult {
  const root = getNode(state, rootId);
  if (!root || root.trashedAt === null || root.trashRootId !== rootId) {
    return { state, error: 'Item not found in Trash.' };
  }

  const removedIds = new Set(
    state.nodes.filter((node) => node.trashRootId === rootId).map((node) => node.id),
  );
  return {
    state: {
      ...state,
      nodes: state.nodes.filter((node) => !removedIds.has(node.id)),
    },
    error: null,
  };
}

export function purgeExpiredTrash(
  state: VaultState,
  now = Date.now(),
  retentionMs = TRASH_RETENTION_MS,
): VaultState {
  const cutoff = now - retentionMs;
  const nodes = state.nodes.filter((node) => node.trashedAt === null || node.trashedAt > cutoff);
  if (nodes.length === state.nodes.length) {
    return state;
  }
  return { ...state, nodes };
}

export function openBoard(state: VaultState, id: string): VaultState {
  const node = getNode(state, id);
  if (!isActiveFile(node)) {
    return state;
  }

  const openTabs = state.openTabs.includes(id) ? state.openTabs : [...state.openTabs, id];
  const next: VaultState = {
    ...state,
    openTabs,
    activeFileId: id,
    recentFileIds: [id, ...state.recentFileIds.filter((fileId) => fileId !== id)],
  };
  return expandAncestors(next, id);
}

export function closeTab(state: VaultState, id: string): VaultState {
  if (!state.openTabs.includes(id)) {
    return state;
  }

  const closingIndex = state.openTabs.indexOf(id);
  const openTabs = state.openTabs.filter((tabId) => tabId !== id);
  let activeFileId = state.activeFileId;
  if (state.activeFileId === id) {
    activeFileId =
      openTabs.length === 0
        ? null
        : (openTabs[Math.min(closingIndex, openTabs.length - 1)] ?? null);
  }

  return {
    ...state,
    openTabs,
    activeFileId,
    sidebarTab: activeFileId === null ? 'files' : state.sidebarTab,
  };
}

export function goToVault(state: VaultState): VaultState {
  return { ...state, activeFileId: null, sidebarTab: 'files' };
}

export function revealNode(state: VaultState, id: string): VaultState {
  const node = getNode(state, id);
  if (!isActiveNode(node)) {
    return state;
  }
  return expandAncestors({ ...state, sidebarTab: 'files' }, id);
}

export function setSidebarTab(state: VaultState, tab: SidebarTab): VaultState {
  return state.sidebarTab === tab ? state : { ...state, sidebarTab: tab };
}

export function duplicateBoard(state: VaultState, id: string): CreateNodeResult {
  const node = getNode(state, id);
  if (!isActiveFile(node)) {
    return { state, id: null, error: 'Board not found.' };
  }

  const newId = makeId('file');
  const copy: BoardFileNode = {
    ...node,
    id: newId,
    name: uniqueName(state, `${node.name} copy`, node.parentId),
    trashedAt: null,
    trashRootId: null,
  };
  const next: VaultState = {
    ...state,
    nodes: [...state.nodes, copy],
    openTabs: [...state.openTabs, newId],
    activeFileId: newId,
    recentFileIds: [newId, ...state.recentFileIds.filter((fileId) => fileId !== newId)],
  };
  return { state: expandAncestors(next, newId), id: newId, error: null };
}

export function updateBoardSettings(
  state: VaultState,
  id: string,
  patch: Partial<Pick<BoardFileNode, 'direction' | 'showGrid'>>,
): VaultState {
  return {
    ...state,
    nodes: state.nodes.map((node) =>
      node.id === id && node.kind === 'file' ? { ...node, ...patch } : node,
    ),
  };
}

export interface VaultFilter {
  visibleIds: Set<string>;
  expandedFolderIds: string[];
}

export function filterVault(state: VaultState, query: string): VaultFilter | null {
  const normalized = query.trim().toLowerCase();
  if (normalized === '') {
    return null;
  }

  const visibleIds = new Set<string>();
  const expanded = new Set<string>();
  for (const board of state.nodes.filter(isActiveFile)) {
    const path = getFolderPath(state, board.parentId);
    if (
      !board.name.toLowerCase().includes(normalized) &&
      !path.toLowerCase().includes(normalized)
    ) {
      continue;
    }
    visibleIds.add(board.id);
    for (const folderId of collectAncestorFolderIds(state, board.parentId)) {
      const folder = getNode(state, folderId);
      if (!folder || folder.trashedAt !== null) {
        break;
      }
      visibleIds.add(folder.id);
      expanded.add(folder.id);
    }
  }

  return { visibleIds, expandedFolderIds: [...expanded] };
}

export interface BoardSearchResult {
  id: string;
  name: string;
  path: string;
}

export function searchBoards(state: VaultState, query: string, limit = 8): BoardSearchResult[] {
  const normalized = query.trim().toLowerCase();
  const activeFiles = state.nodes.filter(isActiveFile);
  const toResult = (node: BoardFileNode): BoardSearchResult => ({
    id: node.id,
    name: node.name,
    path: getFolderPath(state, node.parentId),
  });

  if (normalized === '') {
    return state.recentFileIds
      .map((id) => activeFiles.find((node) => node.id === id))
      .filter((node): node is BoardFileNode => node !== undefined)
      .slice(0, limit)
      .map(toResult);
  }

  return activeFiles
    .filter(
      (node) =>
        node.name.toLowerCase().includes(normalized) ||
        getFolderPath(state, node.parentId).toLowerCase().includes(normalized),
    )
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
    .slice(0, limit)
    .map(toResult);
}
