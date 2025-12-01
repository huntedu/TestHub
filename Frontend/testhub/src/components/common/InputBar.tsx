// src/components/common/InputBar.tsx
import React from 'react';

type TextSize = 'body' | 'caption';
type BorderColor = 'black' | 'gray-900' | 'gray-700' | 'gray-300';

export type InputBarProps = {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  textSize?: TextSize;           // 폰트 토큰: body | caption
  borderColor?: BorderColor;     // 테두리 토큰: black | gray-900 | gray-700 | gray-300
  width?: number;                // 가로 px
  type?: React.HTMLInputTypeAttribute;
  className?: string;
  disabled?: boolean;
};

/** 토큰 기반의 공통 인풋 (패딩/라운드/placeholder 색상은 고정) */
export const InputBar = React.forwardRef<HTMLInputElement, InputBarProps>(function InputBar({
  value,
  onChange,
  placeholder,
  textSize = 'body',
  borderColor = 'gray-300',
  width,
  type = 'text',
  className,
  disabled,
}, ref) {
  // 폰트 토큰 매핑
  const textClass = textSize === 'body' ? 'text-body' : 'text-caption';

  // 테두리 색 토큰 매핑
  const borderClass =
    borderColor === 'black'
      ? 'border-black'
      : borderColor === 'gray-900'
      ? 'border-gray-900'
      : borderColor === 'gray-700'
      ? 'border-gray-700'
      : 'border-gray-300';

  // placeholder는 항상 #727272 고정
  const base =
    'bg-white border rounded-[5px] px-4 py-1 outline-none placeholder:text-gray-700 text-gray-900';

  const composed = [className, base, textClass, borderClass].filter(Boolean).join(' ');

  const style = width ? ({ width } as React.CSSProperties) : undefined;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange?.(e.target.value);
  };

  return (
    <input
      ref={ref}
      type={type}
      className={composed}
      style={style}
      placeholder={placeholder}
      value={value}
      onChange={handleChange}
      disabled={disabled}
    />
  );
});
