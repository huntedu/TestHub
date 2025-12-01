// src/components/devdashboard/StatCard.tsx
import { cn } from '@/lib/utils';

export type StatCardProps = {
  label: string;
  value: number | string;
  sub: string;
  className?: string;
};

/** 지표 카드 */
export default function StatCard({ label, value, sub, className }: StatCardProps) {
  return (
    <div className={cn('bg-white border border-gray-300 rounded-[5px] px-[20px] py-[16px]', className)}>
      <div className="text-body text-gray-700 mb-[6px]">{label}</div>
      <div className="text-title text-gray-900 mb-[8px]">{value}</div>
      <div className="text-caption text-gray-700">{sub}</div>
    </div>
  );
}
