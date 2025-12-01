// src/components/common/StateTag.tsx
import type { ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';
import { Check, UserX, Loader, X } from 'lucide-react';

type StateVariant = 'done' | 'before' | 'in-progress' | 'fail';

type StateTagProps = {
  variant: StateVariant;
  className?: string;
  icon?: ReactNode;
};

export function StateTag({ variant, className, icon }: StateTagProps) {
  // 컴포넌트 전용 스타일을 한 번만 head에 주입
  if (typeof document !== 'undefined') {
    const existing = document.getElementById('state-tag-style') as HTMLStyleElement | null;
    const css = `
      .__state-tag { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 10px; border-width: 2px; border-style: solid; width: fit-content; align-self: flex-start; white-space: nowrap; }
      .__state-tag-icon { display: inline-flex; align-items: center; }
      .__state-tag-icon svg { width: 12px; height: 12px; }
      .__state-tag-success { background: #DFF3E5; border-color: #8CD4AF; color: #000000; }
      .__state-tag-warning { background: #FFF8B5; border-color: #E0DA50; color: #000000; }
      .__state-tag-fail { background: #ffffff; border-color: #E0E0E0; color: #000000; }
    `;
    if (existing) {
      existing.textContent = css;
    } else {
      const style = document.createElement('style');
      style.id = 'state-tag-style';
      style.textContent = css;
      document.head.appendChild(style);
    }
  }

  const meta: Record<StateVariant, { label: string; classes: string; defaultIcon: ReactNode }> = {
    'done': {
      label: '완료',
      classes: clsx('__state-tag', '__state-tag-success', 'text-caption'),
      defaultIcon: <Check size={12} />,
    },
    'before': {
      label: '진행 전',
      classes: clsx('__state-tag', '__state-tag-warning', 'text-caption'),
      defaultIcon: <UserX size={12} />,
    },
    'in-progress': {
      label: '진행 중',
      classes: clsx('__state-tag', '__state-tag-warning', 'text-caption'),
      defaultIcon: <Loader size={12} className="animate-spin" />,
    },
    'fail': {
      label: '실패',
      classes: clsx('__state-tag', '__state-tag-fail', 'text-caption'),
      defaultIcon: <X size={12} />,
    },
  };

  const { label, classes, defaultIcon } = meta[variant];

  return (
    <span className={twMerge(clsx(classes, className))} aria-label={label}>
      <i className="__state-tag-icon" aria-hidden>
        {icon ?? defaultIcon}
      </i>
      {label}
    </span>
  );
}

export function DoneStateTag(props: Omit<StateTagProps, 'variant'>) {
  return <StateTag variant="done" {...props} />;
}

export function BeforeStateTag(props: Omit<StateTagProps, 'variant'>) {
  return <StateTag variant="before" {...props} />;
}

export function InProgressStateTag(props: Omit<StateTagProps, 'variant'>) {
  return <StateTag variant="in-progress" {...props} />;
}

export function FailStateTag(props: Omit<StateTagProps, 'variant'>) {
  return <StateTag variant="fail" {...props} />;
}

export default StateTag;
