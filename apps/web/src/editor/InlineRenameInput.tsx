import { useEffect, useRef, useState } from 'react';

interface InlineRenameInputProps {
  initialName: string;
  ariaLabel: string;
  className?: string;
  error: string | null;
  errorId?: string;
  onErrorChange: (error: string | null) => void;
  onCommit: (name: string, source: 'enter' | 'blur') => string | null;
  onCancel: () => void;
}

export function InlineRenameInput({
  initialName,
  ariaLabel,
  className,
  error,
  errorId,
  onErrorChange,
  onCommit,
  onCancel,
}: InlineRenameInputProps) {
  const [draft, setDraft] = useState(initialName);
  const inputRef = useRef<HTMLInputElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const input = inputRef.current;
    input?.focus();
    input?.select();
  }, []);

  function commit(source: 'enter' | 'blur') {
    if (finishedRef.current) {
      return;
    }
    const result = onCommit(draft, source);
    if (result) {
      onErrorChange(result);
      return;
    }
    finishedRef.current = true;
  }

  return (
    <input
      ref={inputRef}
      className={className ?? 'text-input'}
      type="text"
      value={draft}
      aria-label={ariaLabel}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      autoComplete="off"
      spellCheck={false}
      onChange={(event) => {
        setDraft(event.target.value);
        if (error) {
          onErrorChange(null);
        }
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Enter') {
          event.preventDefault();
          commit('enter');
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          finishedRef.current = true;
          onCancel();
        }
      }}
      onBlur={() => commit('blur')}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onDragStart={(event) => event.preventDefault()}
    />
  );
}
