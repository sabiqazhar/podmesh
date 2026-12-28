import { FileCode } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Dialog } from './Dialog';
import { getActiveFile, getFolderPath, searchBoards, type VaultState } from './vault';

interface QuickSwitcherProps {
  vault: VaultState;
  onClose: () => void;
  onOpenBoard: (id: string) => void;
  onCreateBoard: (name: string, parentId: string | null) => string | null;
}

type QuickOption =
  | { kind: 'board'; id: string; name: string; path: string }
  | { kind: 'create'; id: 'create'; name: string; path: string };

export function QuickSwitcher({ vault, onClose, onOpenBoard, onCreateBoard }: QuickSwitcherProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [createError, setCreateError] = useState<string | null>(null);
  const skipRestoreRef = useRef(false);
  const listboxId = useId();
  const inputId = useId();

  const activeFile = getActiveFile(vault);
  const createParentId = activeFile?.parentId ?? null;
  const createFolderPath = getFolderPath(vault, createParentId);
  const trimmedQuery = query.trim();

  const options: QuickOption[] = useMemo(() => {
    const results = searchBoards(vault, query);
    if (trimmedQuery !== '' && results.length === 0) {
      return [{ kind: 'create', id: 'create', name: trimmedQuery, path: createFolderPath }];
    }
    return results.map((result) => ({ kind: 'board' as const, ...result }));
  }, [vault, query, trimmedQuery, createFolderPath]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const safeIndex = options.length === 0 ? 0 : Math.min(activeIndex, options.length - 1);
  const activeOption = options[safeIndex];
  const activeOptionId = activeOption ? `${listboxId}-option-${safeIndex}` : undefined;

  useEffect(() => {
    if (activeOptionId) {
      document.getElementById(activeOptionId)?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeOptionId]);

  function selectOption(option: QuickOption | undefined) {
    if (!option) {
      return;
    }
    if (option.kind === 'board') {
      skipRestoreRef.current = true;
      onOpenBoard(option.id);
      onClose();
      return;
    }
    const error = onCreateBoard(option.name, createParentId);
    if (error) {
      setCreateError(error);
      return;
    }
    skipRestoreRef.current = true;
    onClose();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (options.length > 0) {
        setActiveIndex((current) => (current + 1) % options.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (options.length > 0) {
        setActiveIndex((current) => (current - 1 + options.length) % options.length);
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      selectOption(activeOption);
    }
  }

  return (
    <Dialog
      title="Quick switcher"
      onClose={onClose}
      shouldRestoreFocus={() => !skipRestoreRef.current}
      className="quick-switcher"
    >
      <div className="quick-switcher-field">
        <label htmlFor={inputId} className="field-label">
          Go to board
        </label>
        <input
          id={inputId}
          className="text-input"
          type="text"
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={options.length > 0 ? listboxId : undefined}
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          placeholder="Search boards by name or folder…"
          autoComplete="off"
          spellCheck={false}
          data-autofocus
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setCreateError(null);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>

      {trimmedQuery === '' && options.length > 0 && (
        <p className="quick-switcher-heading">Recent boards</p>
      )}
      {createError && (
        <p className="quick-switcher-error" role="alert">
          {createError}
        </p>
      )}

      {options.length === 0 ? (
        <p className="quick-switcher-empty">
          No boards yet. Type a name to create the first board.
        </p>
      ) : (
        <ul
          id={listboxId}
          className="quick-switcher-list"
          role="listbox"
          aria-label="Board results"
        >
          {options.map((option, index) => {
            const selected = index === safeIndex;
            return (
              <li
                key={option.kind === 'board' ? option.id : 'create'}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={selected}
                className={`quick-switcher-option${selected ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectOption(option)}
              >
                <FileCode size={15} aria-hidden="true" />
                {option.kind === 'board' ? (
                  <>
                    <span className="quick-switcher-option-name">{option.name}</span>
                    <span className="quick-switcher-option-path">{option.path}</span>
                  </>
                ) : (
                  <span className="quick-switcher-option-name">
                    Create board "{option.name}" in {option.path}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
