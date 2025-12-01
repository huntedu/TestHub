// src/components/common/TextButton.tsx
import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

type ButtonVariant = 'white' | 'primary';
type TextSize = 'body' | 'caption';

type TextButtonProps = {
  label: ReactNode;
  variant?: ButtonVariant;
  textSize?: TextSize; // 글자 크기 제어
  className?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  /** disabled여도 색/스타일을 유지하고 싶을 때 사용 */
  keepStyleOnDisabled?: boolean;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>;

export default function TextButton({
  label,
  variant = 'white',
  textSize = 'caption',
  className,
  onClick,
  keepStyleOnDisabled = false,
  ...rest
}: TextButtonProps) {
  // 런타임 CSS 주입
  if (typeof document !== 'undefined') {
    const existing = document.getElementById('text-button-style') as HTMLStyleElement | null;
    const css = `
      .__text-btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        padding: 6px 12px; border-radius: 10px; border: 2px solid transparent;
        width: fit-content; white-space: nowrap;
        transition: opacity .15s ease, background-color .15s ease, color .15s ease, border-color .15s ease;
        cursor: pointer;
      }
      .__text-btn:disabled { cursor: not-allowed; pointer-events: none; }

      .__text-btn-white { background: var(--color-white); color: var(--color-black); border-color: var(--color-gray-300); }
      .__text-btn-primary { background: var(--color-primary); color: var(--color-white); border-color: var(--color-primary); }

      .__text-btn-white:disabled { background: var(--color-gray-50); color: var(--color-gray-500); border-color: var(--color-gray-300); opacity: .65; }
      .__text-btn-primary:disabled { opacity: .5; }

      /* disabled지만 색/스타일을 유지하고 싶을 때 사용하는 override */
      .__text-btn-plain-disabled:disabled { cursor: default; }

      .__text-btn-white-plain-disabled:disabled {
        background: var(--color-white);
        color: var(--color-black);
        border-color: var(--color-gray-300);
        opacity: 1;
      }
      .__text-btn-primary-plain-disabled:disabled {
        background: var(--color-primary);
        color: var(--color-white);
        border-color: var(--color-primary);
        opacity: 1;
      }
    `;
    if (existing) {
      existing.textContent = css;
    } else {
      const style = document.createElement('style');
      style.id = 'text-button-style';
      style.textContent = css;
      document.head.appendChild(style);
    }
  }

  const typography = textSize === 'body' ? 'text-body' : 'text-caption';

  const disabledOverrideClasses = keepStyleOnDisabled
    ? [
        '__text-btn-plain-disabled',
        variant === 'white'
          ? '__text-btn-white-plain-disabled'
          : '__text-btn-primary-plain-disabled',
      ]
    : [];

  const classes = clsx(
    '__text-btn',
    variant === 'white' ? '__text-btn-white' : '__text-btn-primary',
    typography,
    disabledOverrideClasses
  );

  return (
    <button
      type="button"
      className={twMerge(clsx(classes, className))}
      onClick={onClick}
      {...rest}
    >
      {label}
    </button>
  );
}
