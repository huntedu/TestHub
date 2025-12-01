// src/components/common/LoadingSpinner.tsx
import { Loader2 } from "lucide-react";

export function LoadingSpinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-gray-600">
      <Loader2 className="animate-spin w-8 h-8 mb-3 text-[var(--color-primary)]" />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}
