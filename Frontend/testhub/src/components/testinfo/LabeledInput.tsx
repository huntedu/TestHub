import type { InputBarProps } from '@/components/common/InputBar';
import { InputBar } from '@/components/common/InputBar';
import React from 'react';

type LabeledInputProps = {
  label: string;
} & Omit<InputBarProps, 'textSize' | 'borderColor'>;

const LabeledInput = React.forwardRef<HTMLInputElement, LabeledInputProps>(function LabeledInput({ label, className, ...rest }, ref) {
  const mergedClass = [
    '!rounded-[8px]',
    '!bg-[#F6F6F6]',
    '!h-[28px]',
    '!py-0',
    'px-4',
    '[text-indent:2px]',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className='flex flex-col space-y-[8px]'>
      <label className='text-body font-bold'>{label}</label>
      <InputBar ref={ref} textSize='caption' borderColor='gray-300' className={mergedClass} {...rest} />
    </div>
  );
});

export default LabeledInput;


