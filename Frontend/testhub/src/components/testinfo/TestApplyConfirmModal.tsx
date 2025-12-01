// src/components/testinfo/TestApplyConfirmModal.tsx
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

type TestApplyConfirmModalProps = {
  open: boolean;
  mode: 'confirm' | 'done';
  onClose: () => void;
  onConfirmApply: () => Promise<void> | void;
  onGoToMyPage: () => void;
  submitting?: boolean;
  errorMessage?: string | null;
  className?: string;
};

/** 테스트 신청 확인/완료 모달 (신청 불가 안내 + 마이페이지 이동) */
export default function TestApplyConfirmModal({
  open,
  mode,
  onClose,
  onConfirmApply,
  onGoToMyPage,
  submitting = false,
  errorMessage,
  className,
}: TestApplyConfirmModalProps) {
  const handleConfirmClick = useCallback(async () => {
    if (submitting || mode !== 'confirm') return;
    await onConfirmApply();
  }, [mode, onConfirmApply, submitting]);

  const handleGoToMyPageClick = useCallback(() => {
    if (submitting || mode !== 'done') return;
    onGoToMyPage();
  }, [mode, onGoToMyPage, submitting]);

  const titleText = mode === 'confirm' ? '테스트 신청' : '테스트 신청이 완료되었습니다.';

  const descriptionText =
    mode === 'confirm'
      ? '신청 후에는 취소가 불가능합니다. 신청하시겠습니까?'
      : '가이드를 따라 테스트에 바로 참여해보세요!';

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? onClose() : null)}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          'bg-white rounded-[10px] p-[24px] md:p-[32px]',
          'w-[min(62vw,480px)] md:w-[min(50vw,480px)]',
          className
        )}
      >
        <DialogHeader>
          <DialogTitle className="text-center text-body leading-[1.25] font-bold text-gray-900 sm:text-body">
            {titleText}
          </DialogTitle>
          <DialogDescription className="sr-only">
            테스트 신청 확인 및 마이페이지 이동 안내
          </DialogDescription>
        </DialogHeader>

        <p className="mt-2 text-body text-gray-700 text-center">{descriptionText}</p>

        {errorMessage && (
          <div className="mt-4 rounded-md bg-red-50 px-3 py-2 text-body text-primary">
            {errorMessage}
          </div>
        )}

        {mode === 'confirm' ? (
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
              label={submitting ? '신청 중...' : '신청하기'}
              onClick={handleConfirmClick}
              disabled={submitting}
            />
          </div>
        ) : (
          <div className="mt-[8px] flex items-center justify-center gap-[24px]">
            <TextButton
              variant="white"
              textSize="body"
              label="닫기"
              onClick={onClose}
              disabled={submitting}
            />
            <TextButton
              variant="primary"
              textSize="body"
              label="테스트 하러 가기"
              onClick={handleGoToMyPageClick}
              disabled={submitting}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
