// src/components/devdashboard/ProjectDeleteModal.tsx
import { AlertTriangle, Bookmark, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import TextButton from '@/components/common/TextButton';

type Props = {
  open: boolean;
  projectTitle: string;
  testCount: number | null;
  reportCount: number | null;
  isCounting?: boolean;
  confirmSentence: string;
  confirmText: string;
  onChangeConfirmText: (v: string) => void;
  canDelete: boolean;
  onDelete: () => void;
  onClose: () => void;
  deleting?: boolean;
  errorMessage?: string | null;
  className?: string;
};

/** 프로젝트 삭제 모달 (shadcn/ui Dialog + 디자인 토큰 적용) */
export default function ProjectDeleteModal({
  open,
  projectTitle,
  testCount,
  reportCount,
  isCounting = false,
  confirmSentence,
  confirmText,
  onChangeConfirmText,
  canDelete,
  onDelete,
  onClose,
  deleting = false,
  errorMessage,
  className
}: Props) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className={cn(
          'bg-white rounded-[10px] p-[24px] md:p-[32px]',
          'w-[min(62vw,480px)] md:w-[min(50vw,480px)]',
          className
        )}
      >
        <DialogHeader className="mb-[8px]">
          <DialogTitle
            className="text-title text-black mt-[0px] mb-[0px] text-left"
            style={{ fontWeight: 700 }}
          >
            프로젝트 삭제
          </DialogTitle>
          <DialogDescription className="sr-only">
            프로젝트를 삭제하면 연결된 테스트와 리포트가 모두 삭제됩니다.
          </DialogDescription>
        </DialogHeader>

        {/* 아이콘 + 프로젝트명 */}
        <div className="flex flex-col items-center justify-center text-center gap-[6px]">
          <div className="flex items-center justify-center gap-[6px]">
            <AlertTriangle className="w-[28px] h-[28px] text-orange-600" />
            <span className="text-title text-black" style={{ fontWeight: 700 }}>
              {isCounting ? '불러오는 중...' : projectTitle}
            </span>
          </div>

          {!isCounting && (
            <>
              <div className="mt-[8px] flex items-center justify-center gap-[16px] text-body text-gray-700">
                <span className="inline-flex items-center gap-[6px]">
                  <Bookmark className="w-[16px] h-[16px] text-gray-500" />
                  테스트 {`${testCount ?? 0}개`}
                </span>
                <span className="inline-flex items-center gap-[6px]">
                  <FileText className="w-[16px] h-[16px] text-gray-500" />
                  리포트 {`${reportCount ?? 0}개`}
                </span>
              </div>
              {/* 회색 구분선 */}
              <div className="w-full h-[1px] bg-gray-700 mt-[12px]" />
            </>
          )}
        </div>

        {/* 확인 문구 입력 */}
        <p className="text-[15px] text-gray-900 mb-[0px]">“{confirmSentence}” 를 입력</p>
        <input
          type="text"
          value={confirmText}
          onChange={(e) => onChangeConfirmText(e.target.value)}
          placeholder={confirmSentence}
          className="mb-[0px] h-[36px] w-full rounded-[6px] border border-primary px-[12px] text-body outline-none transition-colors focus:border-[#c63a13] disabled:opacity-60"
          disabled={deleting || isCounting}
        />
        {errorMessage && <p className="mb-[16px] text-caption text-primary">{errorMessage}</p>}

        {/* 액션 */}
        <div className="flex items-center justify-between">
          <TextButton
            label="취소"
            onClick={onClose}
            disabled={deleting}
            className="px-[16px] py-[8px]"
            textSize="caption"
          />
          <TextButton
            label={deleting ? '삭제 중...' : '프로젝트 삭제'}
            variant="primary"
            onClick={onDelete}
            disabled={!canDelete || deleting || isCounting}
            className="px-[16px] py-[8px]"
            textSize="caption"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
