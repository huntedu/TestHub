// src/components/common/DeleteConfirmModal.tsx
import { useCallback } from 'react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import TextButton from '@/components/common/TextButton';

type Props = {
  open: boolean;
  titleText?: string;
  onClose: () => void;
  onConfirm?: () => Promise<void> | void;
  submitting?: boolean;
  errorMessage?: string | null;
  className?: string;
  /** 확인 버튼 기본 라벨 (기본: '삭제') */
  confirmText?: string;
};

/** 간단 삭제/확인 모달 (shadcn/ui Dialog + 디자인 토큰 적용) */
export default function DeleteConfirmModal({
  open,
  titleText = '진짜 삭제하시겠습니까?',
  onClose,
  onConfirm,
  submitting = false,
  errorMessage,
  className,
  confirmText = '삭제',
}: Props) {
  const handleConfirm = useCallback(async () => {
    if (!onConfirm || submitting) return;
    await onConfirm();
  }, [onConfirm, submitting]);

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? onClose() : null)}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          'bg-white rounded-[10px] p-[24px] md:p-[32px]',
          'w-[min(62vw,480px)] md:w-[min(50vw,480px)]',
          className,
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-center text-body leading-[1.25] font-bold text-gray-900 sm:text-body">
            {titleText}
          </DialogTitle>
          <DialogDescription className="sr-only">
            삭제 최종 확인 안내
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="mt-4 rounded-md bg-red-50 px-3 py-2 text-body text-primary">
            {errorMessage}
          </div>
        )}

        <div className="mt-[8px] flex items-center justify-center gap-[24px]">
          <TextButton
            variant="white"
            textSize="body"
            label="취소"
            onClick={onClose}
            disabled={submitting}
          />
          <TextButton
            variant="primary"
            textSize="body"
            label={submitting ? `${confirmText} 중...` : confirmText}
            onClick={handleConfirm}
            disabled={submitting}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
