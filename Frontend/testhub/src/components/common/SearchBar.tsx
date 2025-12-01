// src/components/common/SearchBar.tsx
import React, { useRef, useEffect } from 'react';
import { Search } from 'lucide-react';

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void; // Enter 입력 시 콜백
  onClear?: () => void;               // Clear 클릭 시 콜백
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  clearable?: boolean;                // true면 입력 시 Clear(X) 표시
};

const COLORS = {
  icon: 'var(--color-gray-700)',
  border: 'rgba(0,0,0,0.2)',
};

const LAYOUT = {
  padX: 14,
  padY: 8,
  icon: 18,
  gap: 8,
  width: 320,
};

export function SearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = '검색...',
  className,
  disabled = false,
  clearable = true,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // 값이 변경될 때마다 수평 스크롤을 우측 끝으로 유지
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
  }, [value]);

  // 포커스 시 캐럿을 맨 끝으로 이동 + 우측 끝 스크롤 유지
  const handleFocus = () => {
    const el = inputRef.current;
    if (!el) return;
    const len = el.value.length;
    try {
      el.setSelectionRange(len, len);
    } catch {
      // 일부 환경(iOS 등)에서 setSelectionRange 미지원 시 무시
    }
    el.scrollLeft = el.scrollWidth;
  };

  // 키 이벤트 처리 (Enter/ESC)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && onSubmit) onSubmit(value);
    if (e.key === 'Escape' && clearable && value) {
      onChange('');
      onClear?.();
    }
  };

  // Clear(X)
  const handleClear = () => {
    if (disabled) return;
    onChange('');
    onClear?.();
    const el = inputRef.current;
    if (el) el.scrollLeft = 0;
  };

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: LAYOUT.gap,
        boxSizing: 'border-box',
        width: `${LAYOUT.width}px`,
        paddingLeft: LAYOUT.padX,
        paddingRight: LAYOUT.padX,
        paddingTop: LAYOUT.padY,
        paddingBottom: LAYOUT.padY,
        border: `1px solid ${COLORS.border}`,
        borderRadius: 5,
        background: '#fff',
        opacity: disabled ? 0.6 : 1,
        overflow: 'hidden',
      }}
    >
      {/* 검색 아이콘 */}
      <Search
        size={LAYOUT.icon}
        strokeWidth={2}
        stroke="currentColor"
        style={{
          color: COLORS.icon,
          flex: '0 0 auto',
        }}
        aria-hidden
      />

      {/* 입력 필드 */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        placeholder={placeholder}
        disabled={disabled}
        aria-label="검색어 입력"
        className="text-body text-black"
        style={{
          flex: 1,
          minWidth: 0,
          border: 'none',
          outline: 'none',
          background: 'transparent',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          direction: 'ltr',
          textAlign: 'left',
          lineHeight: 1.4,
          paddingTop: 2,
          paddingBottom: 1,
          paddingLeft: 0,
          paddingRight: 0,
        }}
      />

      {/* Clear(X) 버튼 */}
      {clearable && value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="입력 지우기"
          style={{
            width: LAYOUT.icon,
            height: LAYOUT.icon,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            background: 'transparent',
            padding: 0,
            cursor: 'pointer',
            color: COLORS.icon,
            flex: '0 0 auto',
          }}
        >
          <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden>
            <path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      )}

      {/* placeholder 스타일 */}
      <style>{`
        input::placeholder { color: var(--color-gray-700); opacity: 1; }
        input::-ms-input-placeholder { color: var(--color-gray-700); }
      `}</style>
    </div>
  );
}
