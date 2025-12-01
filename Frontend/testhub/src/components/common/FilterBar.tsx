// src/components/common/FilterBar.tsx
import { useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react';

type FilterKind = 'select' | 'sort';

export type FilterItem = { label: string; value: string };

export type FilterConfig = {
  id: string;                    // 상태 key
  type: FilterKind;              // 'select' | 'sort'
  items: FilterItem[];           // 드롭다운 항목
  defaultValue?: string;         // 초기 선택값
  ariaLabel?: string;            // 접근성 라벨(옵션)
};

export type FilterBarProps = {
  configs: FilterConfig[];                               // 필터 정의 목록
  onChange?: (state: Record<string, string>) => void;    // 모든 필터의 현재 선택값
  disabled?: boolean;
  className?: string;
};

const BORDER = 'rgba(0,0,0,0.2)';      // 테두리 20%
const ICON = 'var(--color-foreground)'; // index.css 토큰 사용

export function FilterBar({ configs, onChange, disabled = false, className }: FilterBarProps) {
  const [state, setState] = useState<Record<string, string>>({});

  // 초기화: 기존 선택은 유지하면서, 없는 키만 기본값으로 채운다.
  useEffect(() => {
    setState((prev) => {
      const next = { ...prev };
      for (const cfg of configs) {
        if (next[cfg.id] === undefined) {
          next[cfg.id] = cfg.defaultValue ?? cfg.items[0]?.value ?? '';
        }
      }
      return next;
    });
  }, [configs]);

  // 상위로 현재 선택 상태 전달
  useEffect(() => {
    onChange?.(state);
  }, [state, onChange]);

  // 선택 변경
  const update = (id: string, value: string) => {
    setState((prev) => ({ ...prev, [id]: value }));
  };

  return (
    <div className={className} style={{ display: 'flex', gap: 8 }}>
      {configs.map((cfg) => {
        const selectedValue = state[cfg.id] ?? cfg.defaultValue ?? cfg.items[0]?.value ?? '';
        return (
          <Dropdown
            key={cfg.id}
            value={selectedValue}              // 제어형: 선택값 전달
            items={cfg.items}
            disabled={disabled}
            ariaLabel={cfg.ariaLabel}
            onSelect={(v) => update(cfg.id, v)}
          />
        );
      })}
    </div>
  );
}

type DropdownProps = {
  value: string;                 // 현재 선택값
  items: FilterItem[];
  onSelect: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
};

/**
 * 단일 선택 드롭다운 (제어형)
 * - 버튼 라벨은 items에서 value로 찾아 표시
 * - 옵션창 너비 = 버튼 실제 너비 (시작/끝 정렬 일치)
 * - ✅ 모든 텍스트는 p(16px) 고정
 */
function Dropdown({ value, items, onSelect, disabled = false, ariaLabel }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [menuWidth, setMenuWidth] = useState<number>(0);

  // 버튼 라벨
  const label = useMemo(
    () => items.find((it) => it.value === value)?.label ?? '',
    [items, value]
  );

  // 버튼의 최소 너비(긴 라벨 기준 흔들림 방지)
  const minButtonWidth = useMemo(() => {
    const longest = items.reduce((a, b) => (a.label.length >= b.label.length ? a : b)).label.length;
    return Math.max(112, longest * 16 + 40); // 글자폭 16px 기준
  }, [items]);

  // 버튼 실제 렌더된 외곽 너비 측정 → 메뉴 width에 반영
  useLayoutEffect(() => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setMenuWidth(Math.round(rect.width));
  }, [open, label, items]);

  // 외부 클릭 시 닫기
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest?.('[data-dd-root="true"]')) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div data-dd-root="true" style={{ position: 'relative', display: 'inline-block' }}>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => setOpen((p) => !p)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          minWidth: minButtonWidth,
          padding: '8px 12px',
          border: `1px solid ${BORDER}`,
          borderRadius: 5,
          background: '#fff',
          cursor: disabled ? 'not-allowed' : 'pointer',
          color: '#111',
          boxSizing: 'border-box',
          // ✅ p(16px) 고정
          fontSize: 16,
          lineHeight: 1.6,
        }}
      >
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {label}
        </span>
        <svg
          width={16}
          height={16}
          viewBox="0 0 24 24"
          aria-hidden
          style={{ color: ICON, flex: '0 0 auto' }}
        >
          <path
            d="M6 9l6 6 6-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            width: menuWidth || undefined,
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderRadius: 5,
            boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
            padding: '6px 0',
            zIndex: 20,
            listStyle: 'none',
            margin: 0,
            boxSizing: 'border-box',
          }}
        >
          {items.map((it) => (
            <li key={it.value} role="option" aria-label={it.label} style={{ listStyle: 'none' }}>
              <button
                type="button"
                onClick={() => {
                  onSelect(it.value);
                  setOpen(false);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 12px',
                  borderRadius: 5,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  // ✅ p(16px) 고정
                  fontSize: 16,
                  lineHeight: 1.6,
                }}
              >
                {it.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
