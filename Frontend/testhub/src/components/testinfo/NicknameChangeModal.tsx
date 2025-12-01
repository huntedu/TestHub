// src/components/testinfo/NicknameChangeModal.tsx
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import TextButton from '@/components/common/TextButton';
import { InputBar } from '@/components/common/InputBar';
import { changeNickname } from '@/api/auth';
import type { ApiError } from '@/api/client';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialNickname: string;
  onSuccess?: (newNickname: string) => void;
};

/** 닉네임 변경 모달 */
export default function NicknameChangeModal({
  open,
  onOpenChange,
  initialNickname,
  onSuccess,
}: Props) {
  const [nickDraft, setNickDraft] = useState(initialNickname);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setNickDraft(initialNickname);
  }, [open, initialNickname]);

  const submit = async () => {
    const trimmed = nickDraft.trim();
    if (!trimmed) {
      toast.warning('닉네임을 입력하세요');
      return;
    }
    try {
      setSaving(true);
      await changeNickname(trimmed);
      toast.success('닉네임이 변경되었습니다.');
      onSuccess?.(trimmed);
      onOpenChange(false);
    } catch (e) {
      const err = e as ApiError;
      // 백엔드가 보내는 메시지를 그대로 표시 (404: "유저가 존재하지 않습니다")
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* 컨텐츠가 페이지 오버레이보다 위에 오도록 z-index 상향 */}
      <DialogContent
        showCloseButton={false}
        className="bg-white rounded-[10px] sm:max-w-[420px]"
        >
        <DialogHeader>
          <DialogTitle>닉네임 변경</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
           <InputBar
            value={nickDraft}
            onChange={setNickDraft}
            placeholder="새 닉네임"
            textSize="body"
            borderColor="gray-300"
            className="w-full"
          />
        </div>

        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <TextButton
              variant="white"
              textSize="body"
              label={
                <span className="inline-flex items-center gap-[6px]">
                  취소
                </span>
              }
              disabled={saving}
            />
          </DialogClose>
          <TextButton
            variant="primary"
            textSize="body"
            label={
              <span className="inline-flex items-center gap-[6px]">
                  <Check className="w-4 h-4" />
                  {saving ? '저장 중...' : '저장'}
              </span>
            }
            onClick={submit}
            disabled={saving}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
