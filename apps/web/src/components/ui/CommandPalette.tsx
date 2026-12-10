import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

export interface CommandItem {
  id: string;
  label: string;
  group?: string | undefined;
  to?: string | undefined;
  icon?: ReactNode | undefined;
  keywords?: string | undefined;
  onSelect?: (() => void) | undefined;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  placeholder?: string | undefined;
}

export function CommandPalette({
  open,
  onClose,
  items,
  placeholder = 'Search pages and actions…',
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) =>
      `${item.label} ${item.group ?? ''} ${item.keywords ?? ''}`.toLowerCase().includes(needle),
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const select = (item: CommandItem | undefined): void => {
    if (!item) return;
    onClose();
    if (item.to) {
      navigate(item.to);
    } else {
      item.onSelect?.();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) =>
        filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length,
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      select(filtered[activeIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  let lastGroup: string | undefined;

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center px-4 pt-[12vh]"
      role="presentation"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <div className="edv-backdrop absolute inset-0" aria-hidden="true" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="edv-popover relative w-full max-w-lg overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border-default)] bg-[var(--color-surface-elevated)] shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-[var(--color-border-default)] px-4">
          <Search className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              filtered[activeIndex] ? `${listId}-option-${activeIndex}` : undefined
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="h-12 w-full bg-transparent text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
          />
          <kbd className="hidden shrink-0 rounded border border-[var(--color-border-default)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-text-muted)] sm:block">
            Esc
          </kbd>
        </div>

        <ul id={listId} role="listbox" className="max-h-[50vh] overflow-y-auto py-1.5">
          {filtered.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-[var(--color-text-muted)]">
              No matching pages or actions.
            </li>
          )}
          {filtered.map((item, index) => {
            const showGroup = item.group !== undefined && item.group !== lastGroup;
            lastGroup = item.group ?? lastGroup;
            const active = index === activeIndex;
            return (
              <li key={item.id} role="presentation">
                {showGroup && (
                  <p className="px-4 pt-2 pb-1 text-[10px] font-semibold tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
                    {item.group}
                  </p>
                )}
                <button
                  id={`${listId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => select(item)}
                  className={`flex w-full min-h-[40px] items-center gap-2.5 px-4 py-2 text-left text-sm transition-colors ${
                    active
                      ? 'bg-[var(--color-brand-accent-subtle)] text-[var(--color-text-primary)]'
                      : 'text-[var(--color-text-secondary)]'
                  }`}
                >
                  {item.icon && (
                    <span className="shrink-0" aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
