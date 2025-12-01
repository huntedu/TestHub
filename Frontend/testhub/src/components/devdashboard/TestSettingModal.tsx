// src/components/devdashboard/TestSettingModal.tsx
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
  onCloseModal: () => void;
  onClickDelete: () => void;
  onClickClose: () => void;
  onClickEdit: () => void;
  submitting?: boolean;
  className?: string;
};

/** 테스트 설정 모달 (shadcn/ui Dialog + 디자인 토큰 적용) */
export default function TestSettingModal({
  open,
  onCloseModal,
  onClickDelete,
  onClickClose,
  onClickEdit,
  submitting = false,
  className,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCloseModal()}>
      <DialogContent
        className={cn(
          'rounded-[10px] bg-white p-[24px] md:p-[32px]',
          'w-[min(62vw,480px)] md:w-[min(50vw,480px)]',
          className,
        )}
      >
        <DialogHeader className="mb-2">
          <DialogTitle
            className="mt-[0px] mb-[0px] text-left text-title text-black"
            style={{ fontWeight: 700 }}
          >
            테스트 설정
          </DialogTitle>
          <DialogDescription className="sr-only">
            테스트 기본 정보를 수정합니다.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-6.5 px-4 mt-2">
          <div className="flex flex-col gap-2">
            <TextButton
              label="공고 수정"
              variant="white"
              onClick={onClickEdit}
              disabled={submitting}
              className="px-4 py-2"
            />
          </div>
          <p className="ml-[6px] m-[3px] text-caption text-black">
            *공고 수정 페이지로 이동합니다.
          </p>
        </div>

        <div className="flex items-center gap-6.5 px-4 mb-4">
          <div className="flex flex-col gap-2">
            <TextButton
              label="공고 마감"
              variant="white"
              onClick={onClickClose}
              disabled={submitting}
              className="px-4 py-2"
            />
          </div>
          <div className="ml-[3px] flex-1">
            <p className="m-[3px] text-caption text-black">
              *테스트는 지금 마감되지 않습니다.
            </p>
            <p className="m-[3px] text-caption text-black">
              *이미 신청한 테스터는 계속 테스트를 진행할 수 있습니다.
            </p>
          </div>
        </div>

        <div className="rounded-md bg-orange-50 p-4">
          <div className="flex items-center gap-4">
            <div className="flex flex-col gap-2">
              <TextButton
                label="테스트 삭제"
                variant="primary"
                onClick={onClickDelete}
                disabled={submitting}
                className="px-4 py-2"
              />
            </div>
            <div className="ml-[3px] flex-1">
              <p className="m-[3px] text-caption text-primary">
                *테스트 삭제 시 해당 테스트와 리포트가 전부 삭제됩니다.
              </p>
              <p className="m-[3px] text-caption text-primary">
                *삭제 이후에는 복구가 불가능합니다.
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
