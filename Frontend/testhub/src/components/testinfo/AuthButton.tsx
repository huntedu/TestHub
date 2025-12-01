import type { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

type AuthButtonVariant = 'primary' | 'gray';

type AuthButtonProps = {
  children: ReactNode;
  variant?: AuthButtonVariant;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export default function AuthButton({ children, variant = 'primary', className, type = 'button', ...rest }: AuthButtonProps) {
  const base = 'text-caption leading-none h-[28px] rounded-[8px] w-full inline-flex items-center justify-center border-0 outline-none';
  const color = variant === 'primary' ? 'bg-[var(--color-primary)] text-white' : 'bg-[#8E8E8E] text-white';
  return (
    <button type={type} className={twMerge(clsx(base, color, className))} {...rest}>
      {children}
    </button>
  );
}


