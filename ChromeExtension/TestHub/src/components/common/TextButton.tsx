import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

type ButtonVariant = 'white' | 'primary';

type TextButtonProps = {
  label: ReactNode;
  variant?: ButtonVariant;
  className?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>;

export default function TextButton({ label, variant = 'white', className, onClick, ...rest }: TextButtonProps) {

  if (typeof document !== 'undefined') {
    const existing = document.getElementById('text-button-style') as HTMLStyleElement | null;
    const css = `
      .__text-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 12px; border-radius: 10px; border: 2px solid transparent; width: fit-content; white-space: nowrap; }
      .__text-btn:disabled { opacity: .6; cursor: not-allowed; }
      .__text-btn-white { background: var(--color-white); color: var(--color-black); border-color: var(--color-gray-300); }
      .__text-btn-primary { background: var(--color-primary); color: var(--color-white); border-color: var(--color-primary); }
    `;
    if (existing) existing.textContent = css; else {
      const style = document.createElement('style');
      style.id = 'text-button-style';
      style.textContent = css;
      document.head.appendChild(style);
    }
  }

  const classes = clsx(
    '__text-btn',
    variant === 'white' ? '__text-btn-white' : '__text-btn-primary',
    'text-caption',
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


