// src/components/devdashboard/ProjectSettingModal.tsx
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import TextButton from '@/components/common/TextButton';
import { InputBar } from '@/components/common/InputBar';

type Props = {
  open: boolean;
  title: string;
  onChangeTitle: (v: string) => void;
  onSubmit: () => void;
  onClose: () => void;
  onClickDelete: () => void;
  submitting?: boolean;
  errorMessage?: string | null;
  className?: string;
};

/** 프로젝트 설정 모달 (shadcn/ui Dialog + 디자인 토큰 적용) */
export default function ProjectSettingModal({
  open,
  title,
  onChangeTitle,
  onSubmit,
  onClose,
  onClickDelete,
  submitting = false,
  errorMessage,
  className,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className={cn(
          // 1) 적절한 패딩, 2) 흰 배경, 3) 반응형 폭, 4) 5px 라운드
          'bg-white rounded-[10px] p-[24px] md:p-[32px]',
          'w-[min(62vw,480px)] md:w-[min(50vw,480px)]',
          className,
        )}
      >
        <DialogHeader className="mb-2">
          {/* 제목: text-title text-black */}
          <DialogTitle className="text-title text-black mt-[0px] mb-[0px] text-left" style={{ fontWeight: 700 }}>프로젝트 설정</DialogTitle>
          <DialogDescription className="sr-only">
            프로젝트 기본 정보를 수정합니다.
          </DialogDescription>
        </DialogHeader>

        {/* 라벨: text-body text-black semibold */}
        <div>
          <label className="mb-[2px] block text-body text-black" style={{ fontWeight: 600 }}>프로젝트 명</label>

          {/* 공용 InputBar 사용 (textSize=caption) */}
          <div className="flex items-center gap-[8px]">
            <InputBar
              value={title}
              onChange={onChangeTitle}
              placeholder="프로젝트명을 입력하세요"
              textSize="body"
              borderColor="black"
              disabled={submitting}
              className='w-full'
            />

            {/* 수정하기 버튼: 공용 TextButton 사용 */}
            <TextButton
              label="수정하기"
              onClick={onSubmit}
              disabled={submitting}
              // textSize='body'
              // className="border-0"
            />
          </div>

          {/* 안내문: text-body text-gray-300 */}
          <p className="m-[4px] text-caption text-gray-700">*프로젝트 명은 중복될 수 없습니다.</p>
          {errorMessage && <p className="mt-2 text-caption text-primary">{errorMessage}</p>}
        </div>

        {/* 삭제 영역 */}
        <div className="rounded-md bg-orange-50 p-4">
          {/* 4) 버튼 좌측 / 안내문 우측 정렬 */}
          <div className="flex items-center gap-4">
            <TextButton
              label="프로젝트 삭제"
              variant="primary"
              onClick={onClickDelete}
              disabled={submitting}
              className="px-4 py-2"
            />
            <div className="flex-1 ml-[3px]">
              <p className="text-caption text-primary m-[3px]">*테스트와 리포트가 전부 삭제됩니다.</p>
              <p className="text-caption text-primary m-[3px]">*삭제 이후에는 복구가 불가능합니다.</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
