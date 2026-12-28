import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BOARD_NAME,
  TRASH_RETENTION_MS,
  canMoveNode,
  closeTab,
  createBoard,
  createFolder,
  createInitialVault,
  createInitialWorkspace,
  createVault,
  deletePermanently,
  duplicateBoard,
  filterVault,
  getActiveFile,
  getActiveVault,
  getChildren,
  getFolderPath,
  getNode,
  getTrashItems,
  goToVault,
  moveNode,
  openBoard,
  purgeExpiredTrash,
  renameNode,
  restoreNode,
  revealNode,
  searchBoards,
  setSidebarTab,
  switchVault,
  trashNode,
  updateActiveVaultState,
  updateBoardSettings,
  validateNodeName,
} from './vault';
import { VAULTS_STORAGE_KEY, loadWorkspace, resetWorkspace, saveWorkspace } from './vaultStorage';

describe('vault store: creating and naming items', () => {
  it('starts with one root board open in a Files sidebar', () => {
    const vault = createInitialVault();

    expect(vault.nodes).toHaveLength(1);
    expect(vault.sidebarTab).toBe('files');
    expect(vault.activeFileId).toBe(vault.nodes[0]?.id);
    expect(getActiveFile(vault)?.name).toBe(DEFAULT_BOARD_NAME);
    expect(getActiveFile(vault)?.parentId).toBeNull();
  });

  it('creates boards and folders inside a selected folder and opens new boards', () => {
    const root = createInitialVault();
    const folder = createFolder(root, null, 'Architecture');
    expect(folder.id).not.toBeNull();

    const board = createBoard(folder.state, folder.id, 'Services');
    expect(board.id).not.toBeNull();
    expect(board.state.activeFileId).toBe(board.id);
    expect(board.state.openTabs).toContain(board.id);
    expect(getNode(board.state, board.id!)?.parentId).toBe(folder.id);
    expect(getChildren(board.state, folder.id)).toHaveLength(1);
  });

  it('generates unique default names for new boards and folders', () => {
    const root = createInitialVault();
    const second = createBoard(root, null);
    expect(getNode(second.state, second.id!)?.name).toBe('Untitled board 2');
    const third = createBoard(second.state, null);
    expect(getNode(third.state, third.id!)?.name).toBe('Untitled board 3');

    const firstFolder = createFolder(root, null);
    expect(getNode(firstFolder.state, firstFolder.id!)?.name).toBe('New folder');
    const secondFolder = createFolder(firstFolder.state, null);
    expect(getNode(secondFolder.state, secondFolder.id!)?.name).toBe('New folder 2');
  });

  it('validates names for emptiness, length, slashes, and siblings', () => {
    const vault = createInitialVault();

    expect(validateNodeName(vault, '   ', null)).toBe('Name is required.');
    expect(validateNodeName(vault, 'x'.repeat(81), null)).toBe(
      'Name must be 80 characters or fewer.',
    );
    expect(validateNodeName(vault, 'a/b', null)).toBe('Name cannot contain "/" or "\\".');
    expect(validateNodeName(vault, 'untitled BOARD', null)).toBe(
      'A file or folder with this name already exists here.',
    );
    expect(validateNodeName(vault, 'Untitled board', null, vault.nodes[0]!.id)).toBeNull();

    const folder = createFolder(vault, null, 'Docs');
    expect(createBoard(folder.state, folder.id, 'Untitled board').error).toBeNull();
  });

  it('renames a node and rejects invalid or duplicate names', () => {
    const vault = createInitialVault();
    const fileId = vault.nodes[0]!.id;

    const renamed = renameNode(vault, fileId, 'Order flow');
    expect(renamed.error).toBeNull();
    expect(getNode(renamed.state, fileId)?.name).toBe('Order flow');

    const duplicate = renameNode(renamed.state, fileId, 'Order flow  ');
    expect(duplicate.error).toBeNull();

    const folder = createFolder(renamed.state, null, 'Docs');
    const conflict = renameNode(folder.state, fileId, 'DOCS');
    expect(conflict.error).toBe('A file or folder with this name already exists here.');
    expect(getNode(conflict.state, fileId)?.name).toBe('Order flow');
  });

  it('sorts folders before files and then alphabetically', () => {
    const vault = createInitialVault();
    const zeta = createBoard(vault, null, 'Zeta');
    const alpha = createBoard(zeta.state, null, 'Alpha');
    const folder = createFolder(alpha.state, null, 'Middle');

    const children = getChildren(folder.state, null);
    expect(children.map((node) => node.name)).toEqual([
      'Middle',
      'Alpha',
      'Untitled board',
      'Zeta',
    ]);
  });
});

describe('vault store: moving, trash, sessions, and persistence', () => {
  function nestedVault() {
    const root = createInitialVault();
    const architecture = createFolder(root, null, 'Architecture');
    const services = createFolder(architecture.state, architecture.id, 'Services');
    const gateway = createBoard(services.state, services.id, 'API gateway');
    const webhook = createBoard(gateway.state, services.id, 'Webhook flow');
    return {
      vault: webhook.state,
      rootFileId: root.nodes[0]!.id,
      architectureId: architecture.id!,
      servicesId: services.id!,
      gatewayId: gateway.id!,
      webhookId: webhook.id!,
    };
  }

  it('moves nodes between folders and the vault root and rejects invalid targets', () => {
    const { vault, servicesId, architectureId, gatewayId } = nestedVault();

    expect(canMoveNode(vault, gatewayId, null)).toBe(true);
    expect(canMoveNode(vault, gatewayId, servicesId)).toBe(false);

    const moved = moveNode(vault, gatewayId, null);
    expect(moved.error).toBeNull();
    expect(getNode(moved.state, gatewayId)?.parentId).toBeNull();

    const back = moveNode(moved.state, gatewayId, servicesId);
    expect(back.error).toBeNull();
    expect(getNode(back.state, gatewayId)?.parentId).toBe(servicesId);

    expect(canMoveNode(back.state, architectureId, servicesId)).toBe(false);
    expect(moveNode(back.state, architectureId, servicesId).error).toBe(
      'Cannot move a folder into itself or its contents.',
    );
    expect(moveNode(back.state, architectureId, architectureId).error).toBe(
      'Cannot move a folder into itself or its contents.',
    );

    const otherFolder = createFolder(back.state, null, 'Scratch');
    const duplicate = createBoard(otherFolder.state, otherFolder.id, 'API gateway');
    const conflict = moveNode(duplicate.state, duplicate.id!, servicesId);
    expect(conflict.error).toBe('A file or folder with this name already exists here.');
    expect(getNode(conflict.state, duplicate.id!)?.parentId).toBe(otherFolder.id);
  });

  it('trashes a folder subtree as one unit and restores it to its original parent', () => {
    const { vault, architectureId, servicesId, gatewayId, webhookId, rootFileId } = nestedVault();

    const activated = openBoard(vault, gatewayId);
    const trashed = trashNode(activated, architectureId, 1_000);
    expect(trashed.error).toBeNull();
    expect(trashed.rootId).toBe(architectureId);

    for (const id of [architectureId, servicesId, gatewayId, webhookId]) {
      expect(getNode(trashed.state, id)?.trashedAt).toBe(1_000);
      expect(getNode(trashed.state, id)?.trashRootId).toBe(architectureId);
    }
    expect(getChildren(trashed.state, null).map((node) => node.id)).toEqual([rootFileId]);
    expect(trashed.state.openTabs).toEqual([rootFileId]);
    expect(trashed.state.activeFileId).toBe(rootFileId);

    const trashItems = getTrashItems(trashed.state);
    expect(trashItems).toHaveLength(1);
    expect(trashItems[0]).toMatchObject({
      id: architectureId,
      name: 'Architecture',
      kind: 'folder',
      childCount: 3,
      originalPath: 'Vault root',
      deletedAt: 1_000,
    });

    const restored = restoreNode(trashed.state, architectureId);
    expect(restored.error).toBeNull();
    expect(getNode(restored.state, architectureId)?.trashedAt).toBeNull();
    expect(getNode(restored.state, gatewayId)?.trashedAt).toBeNull();
    expect(getNode(restored.state, servicesId)?.parentId).toBe(architectureId);
    expect(getTrashItems(restored.state)).toEqual([]);
    expect(restored.state.openTabs).toEqual([rootFileId]);
  });

  it('restores to the vault root when the original parent is unavailable', () => {
    const { vault, architectureId, servicesId } = nestedVault();

    const trashedServices = trashNode(vault, servicesId, 1_000);
    const trashedArchitecture = trashNode(trashedServices.state, architectureId, 2_000);
    expect(getTrashItems(trashedArchitecture.state)).toHaveLength(2);

    const restored = restoreNode(trashedArchitecture.state, servicesId);
    expect(restored.error).toBeNull();
    expect(getNode(restored.state, servicesId)?.parentId).toBeNull();
    expect(getNode(restored.state, servicesId)?.trashedAt).toBeNull();
    expect(getTrashItems(restored.state).map((item) => item.id)).toEqual([architectureId]);
  });

  it('renames on restore when the name collides at the destination', () => {
    const root = createInitialVault();
    const folder = createFolder(root, null, 'Docs');
    const board = createBoard(folder.state, folder.id, 'Spec');
    const trashed = trashNode(board.state, board.id!, 1_000);
    const replacement = createBoard(trashed.state, folder.id, 'Spec');

    const restored = restoreNode(replacement.state, board.id!);
    expect(restored.error).toBeNull();
    expect(getNode(restored.state, board.id!)?.name).toBe('Spec 2');
    expect(getNode(restored.state, board.id!)?.parentId).toBe(folder.id);
  });

  it('permanently deletes a trash root and purges expired trash after 30 days', () => {
    const { vault, architectureId, gatewayId, rootFileId } = nestedVault();
    const trashed = trashNode(vault, architectureId, 1_000);

    const kept = purgeExpiredTrash(trashed.state, 1_000 + TRASH_RETENTION_MS - 1);
    expect(getNode(kept, architectureId)).toBeDefined();

    const purged = purgeExpiredTrash(trashed.state, 1_000 + TRASH_RETENTION_MS + 1);
    expect(getNode(purged, architectureId)).toBeUndefined();
    expect(getNode(purged, gatewayId)).toBeUndefined();
    expect(getNode(purged, rootFileId)).toBeDefined();
    expect(getTrashItems(purged)).toEqual([]);

    const deleted = deletePermanently(trashed.state, architectureId);
    expect(deleted.error).toBeNull();
    expect(getNode(deleted.state, architectureId)).toBeUndefined();
    expect(getNode(deleted.state, gatewayId)).toBeUndefined();
    expect(deletePermanently(deleted.state, architectureId).error).toBe('Item not found in Trash.');
  });

  it('opens, focuses, and closes session tabs with nearest activation', () => {
    const root = createInitialVault();
    const rootFileId = root.nodes[0]!.id;
    const boardA = createBoard(root, null, 'A');
    const boardB = createBoard(boardA.state, null, 'B');

    const reopened = openBoard(boardB.state, rootFileId);
    expect(reopened.openTabs).toEqual([rootFileId, boardA.id, boardB.id]);
    expect(reopened.activeFileId).toBe(rootFileId);
    expect(reopened.recentFileIds[0]).toBe(rootFileId);

    const closedRoot = closeTab(reopened, rootFileId);
    expect(closedRoot.openTabs).toEqual([boardA.id, boardB.id]);
    expect(closedRoot.activeFileId).toBe(boardA.id);

    const closedInactive = closeTab(closedRoot, boardB.id!);
    expect(closedInactive.openTabs).toEqual([boardA.id]);
    expect(closedInactive.activeFileId).toBe(boardA.id);

    const closedLast = closeTab(closedInactive, boardA.id!);
    expect(closedLast.openTabs).toEqual([]);
    expect(closedLast.activeFileId).toBeNull();
    expect(closedLast.sidebarTab).toBe('files');
    expect(getActiveFile(closedLast)).toBeUndefined();
    expect(getNode(closedLast, boardA.id!)).toBeDefined();

    const vaultView = goToVault(boardB.state);
    expect(vaultView.activeFileId).toBeNull();
    expect(vaultView.openTabs).toEqual(boardB.state.openTabs);
    expect(vaultView.sidebarTab).toBe('files');
    expect(openBoard(vaultView, boardB.id!).activeFileId).toBe(boardB.id);
  });

  it('duplicates a board beside the original and opens the copy', () => {
    const root = createInitialVault();
    const folder = createFolder(root, null, 'Docs');
    const board = createBoard(folder.state, folder.id, 'Order flow');
    const updated = updateBoardSettings(board.state, board.id!, {
      direction: 'LR',
      showGrid: false,
    });

    const duplicated = duplicateBoard(updated, board.id!);
    expect(duplicated.error).toBeNull();
    expect(duplicated.id).not.toBe(board.id);
    expect(getNode(duplicated.state, duplicated.id!)?.name).toBe('Order flow copy');
    expect(getNode(duplicated.state, duplicated.id!)?.parentId).toBe(folder.id);
    expect(getNode(duplicated.state, duplicated.id!)).toMatchObject({
      direction: 'LR',
      showGrid: false,
    });
    expect(duplicated.state.activeFileId).toBe(duplicated.id);
    expect(duplicated.state.openTabs).toContain(duplicated.id);
  });

  it('keeps board settings independent per file and reveals nested files', () => {
    const { vault, architectureId, servicesId, gatewayId, webhookId, rootFileId } = nestedVault();

    expect(vault.expandedFolderIds).toEqual(expect.arrayContaining([architectureId, servicesId]));

    const updated = updateBoardSettings(vault, gatewayId, { direction: 'RL', showGrid: false });
    expect(getNode(updated, gatewayId)).toMatchObject({ direction: 'RL', showGrid: false });
    expect(getNode(updated, webhookId)).toMatchObject({ direction: 'TD', showGrid: true });
    expect(getNode(updated, rootFileId)).toMatchObject({ direction: 'TD', showGrid: true });

    const collapsed = { ...updated, expandedFolderIds: [], sidebarTab: 'shapes' as const };
    const revealed = revealNode(collapsed, gatewayId);
    expect(revealed.sidebarTab).toBe('files');
    expect(revealed.expandedFolderIds).toEqual(
      expect.arrayContaining([architectureId, servicesId]),
    );
    expect(setSidebarTab(collapsed, 'files').sidebarTab).toBe('files');
  });

  it('filters tree branches by board name and folder path and searches boards for quick switcher', () => {
    const { vault, architectureId, servicesId, gatewayId, webhookId, rootFileId } = nestedVault();

    expect(filterVault(vault, '   ')).toBeNull();

    const gatewayFilter = filterVault(vault, 'gate');
    expect(gatewayFilter?.visibleIds.has(gatewayId)).toBe(true);
    expect(gatewayFilter?.visibleIds.has(servicesId)).toBe(true);
    expect(gatewayFilter?.visibleIds.has(architectureId)).toBe(true);
    expect(gatewayFilter?.visibleIds.has(webhookId)).toBe(false);
    expect(gatewayFilter?.visibleIds.has(rootFileId)).toBe(false);
    expect(gatewayFilter?.expandedFolderIds).toEqual(
      expect.arrayContaining([architectureId, servicesId]),
    );

    const pathFilter = filterVault(vault, 'architecture');
    expect(pathFilter?.visibleIds.has(gatewayId)).toBe(true);
    expect(pathFilter?.visibleIds.has(webhookId)).toBe(true);
    expect(pathFilter?.visibleIds.has(rootFileId)).toBe(false);

    const noMatch = filterVault(vault, 'zzz');
    expect(noMatch?.visibleIds.size).toBe(0);
    expect(noMatch?.expandedFolderIds).toEqual([]);

    expect(getFolderPath(vault, null)).toBe('Vault root');
    expect(getFolderPath(vault, servicesId)).toBe('Architecture / Services');

    const recents = searchBoards(vault, '');
    expect(recents.map((item) => item.id)).toEqual([webhookId, gatewayId, rootFileId]);
    expect(recents[0]).toMatchObject({
      name: 'Webhook flow',
      path: 'Architecture / Services',
    });

    const matches = searchBoards(vault, 'gate');
    expect(matches).toEqual([
      { id: gatewayId, name: 'API gateway', path: 'Architecture / Services' },
    ]);
    expect(searchBoards(vault, 'zzz')).toEqual([]);
  });

  it('creates and switches vaults with independent session tabs', () => {
    let workspace = createInitialWorkspace();
    expect(getActiveVault(workspace).name).toBe('Personal vault');

    const created = createVault(workspace);
    expect(created.id).not.toBeNull();
    workspace = created.workspace;
    expect(getActiveVault(workspace).name).toBe('New vault');
    expect(getActiveVault(workspace).state.nodes).toHaveLength(0);

    workspace = updateActiveVaultState(workspace, (state) => createBoard(state, null).state);
    expect(getActiveVault(workspace).state.openTabs).toHaveLength(1);

    workspace = switchVault(workspace, 'vault-personal');
    expect(getActiveVault(workspace).name).toBe('Personal vault');
    expect(getActiveVault(workspace).state.nodes).toHaveLength(1);
    expect(getActiveVault(workspace).state.openTabs).toHaveLength(1);

    workspace = switchVault(workspace, created.id!);
    expect(getActiveVault(workspace).state.openTabs).toHaveLength(1);

    const second = createVault(workspace);
    expect(second.id).not.toBeNull();
    expect(getActiveVault(second.workspace).name).toBe('New vault 2');

    expect(switchVault(workspace, 'missing')).toBe(workspace);
    expect(createVault(workspace, 'a/b').error).toEqual(expect.any(String));
  });

  it('loads and saves the workspace, reports corrupt data, and migrates legacy storage', () => {
    function memoryStorage(initial: Record<string, string> = {}) {
      const data = new Map(Object.entries(initial));
      return {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => {
          data.set(key, value);
        },
        removeItem: (key: string) => {
          data.delete(key);
        },
      };
    }

    const { vault } = nestedVault();
    const workspace = updateActiveVaultState(createInitialWorkspace(), vault);
    const storage = memoryStorage();
    expect(saveWorkspace(workspace, storage)).toBe(true);
    expect(loadWorkspace(storage)).toEqual({ workspace, error: null });

    const corrupt = memoryStorage({ [VAULTS_STORAGE_KEY]: '{not json' });
    expect(loadWorkspace(corrupt)).toEqual({
      workspace: createInitialWorkspace(),
      error: 'Stored vault data is invalid.',
    });

    const legacyVault = memoryStorage({
      'podmesh:vault': JSON.stringify(createInitialVault()),
    });
    const migratedVault = loadWorkspace(legacyVault);
    expect(migratedVault.error).toBeNull();
    expect(migratedVault.workspace.vaults).toHaveLength(1);
    expect(getActiveVault(migratedVault.workspace).name).toBe('Personal vault');
    expect(getActiveVault(migratedVault.workspace).state).toEqual(createInitialVault());

    const legacyBoard = memoryStorage({
      'podmesh:board': JSON.stringify({ title: 'Legacy board', direction: 'LR', showGrid: false }),
    });
    const migratedBoard = loadWorkspace(legacyBoard);
    expect(migratedBoard.error).toBeNull();
    expect(migratedBoard.workspace.vaults).toHaveLength(1);
    expect(getActiveVault(migratedBoard.workspace).state.nodes).toHaveLength(1);
    expect(getActiveFile(getActiveVault(migratedBoard.workspace).state)).toMatchObject({
      name: 'Legacy board',
      direction: 'LR',
      showGrid: false,
    });

    const failing = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(saveWorkspace(workspace, failing)).toBe(false);

    const stale = memoryStorage({
      [VAULTS_STORAGE_KEY]: '{"activeVaultId":"x"}',
      'podmesh:board': '{}',
    });
    const reset = resetWorkspace(stale);
    expect(reset.error).toBeNull();
    expect(reset.workspace).toEqual(createInitialWorkspace());
    expect(stale.getItem(VAULTS_STORAGE_KEY)).toBeNull();
    expect(stale.getItem('podmesh:board')).toBeNull();
  });
});
