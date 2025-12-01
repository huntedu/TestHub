import { useEffect } from 'react';
import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

type ButtonVariant = 'white' | 'primary';

type IconTextButtonProps = {
  label: ReactNode;
  icon?: ReactNode; // 왼쪽 아이콘
  variant?: ButtonVariant;
  className?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>;

export default function IconTextButton({
  label,
  icon,
  variant = 'white',
  className,
  onClick,
  ...rest
}: IconTextButtonProps) {
  // 컴포넌트 전용 스타일: 최초 1회만 주입
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const id = 'icon-text-button-style';
    const css = `
      .__icon-text-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 4px 6px; border-radius: 10px; border: 2px solid transparent; width: fit-content; white-space: nowrap; cursor: pointer; }
      .__icon-text-btn:disabled { opacity: .6; cursor: not-allowed; }
      .__icon-text-btn-white { background: var(--color-white); color: var(--color-black); border-color: var(--color-gray-300); }
      .__icon-text-btn-primary { background: var(--color-primary); color: var(--color-white); border-color: var(--color-primary); }
      .__icon-text-btn-icon { display: inline-flex; align-items: center; }
      /* 아이콘 크기 고정 규칙 제거 → 외부 className/size로 제어 */
    `;
    const existing = document.getElementById(id) as HTMLStyleElement | null;
    if (existing) {
      existing.textContent = css;
    } else {
      const style = document.createElement('style');
      style.id = id;
      style.textContent = css;
      document.head.appendChild(style);
    }
  }, []);

  const classes = clsx(
    '__icon-text-btn',
    variant === 'white' ? '__icon-text-btn-white' : '__icon-text-btn-primary',
    'text-caption'
  );

  return (
    <button
      type="button"
      className={twMerge(clsx(classes, className))}
      onClick={onClick}
      {...rest}
    >
      {icon ? <i className="__icon-text-btn-icon" aria-hidden>{icon}</i> : null}
      {label}
    </button>
  );
}
