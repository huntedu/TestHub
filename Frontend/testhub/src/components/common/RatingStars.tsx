// src/components/report/RatingStars.tsx
import { useState } from 'react';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';

type RatingStarsProps = {
  value?: number;
  onChange?: (v: number) => void;
  size?: number;
  readOnly?: boolean;
};

export function RatingStars({ value = 0, onChange, size = 20, readOnly = false }: RatingStarsProps) {
  const [hover, setHover] = useState<number>(0);
  const stars = [1, 2, 3, 4, 5];

  const handleClick = (n: number): void => {
    if (!readOnly) {
      onChange?.(n);
    }
  };

  return (
    <div className='flex items-center gap-1'>
      {stars.map((n) => {
        const active = (hover || value) >= n;
        return (
          <Button
            key={n}
            variant='ghost'
            size='icon'
            className='h-auto w-auto p-0 hover:bg-transparent'
            onMouseEnter={() => !readOnly && setHover(n)} 
            onMouseLeave={() => !readOnly && setHover(0)} 
            onClick={() => handleClick(n)}
          >
            <Star
              size={size}
              fill={active ? 'var(--color-primary)' : 'transparent'}
              stroke={active ? 'var(--color-primary)' : 'var(--color-gray-300)'}
            />
          </Button>
        );
      })}
    </div>
  );
}
