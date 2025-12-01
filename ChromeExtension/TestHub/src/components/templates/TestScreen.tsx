import { useEffect, useRef, useState } from "react";
import TextButton from "@/components/common/TextButton";
import logo from "@/assets/TestHub.svg";
import { dataUrlToBlob } from "@/lib/utils";
import ImageEditor from "@/components/common/ImageEditor";

type ErrorRecord = {
  comment: string;
  mediaIdx: number[];
  durations: number[];
};

type TestScreenProps = {
  onNext?: (data: { files: Blob[]; errors: ErrorRecord[] }) => void;
  isDomainMatching: boolean;
};

interface FinalizedRecording {
  blob: Blob | null;
  durationS: number;
}

export default function TestScreen({
  onNext,
  isDomainMatching,
}: TestScreenProps) {
  const [feedback, setFeedback] = useState("");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [files, setFiles] = useState<Blob[]>([]);
  const [errorRecords, setErrorRecords] = useState<ErrorRecord[]>([]);
  const [pendingImage, setPendingImage] = useState<Blob | null>(null);
  const [hasPendingVideo, setHasPendingVideo] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [showEditor, setShowEditor] = useState(false);

  const screenStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const chunksTimes = useRef<Date[]>([]);
  const initChunkRef = useRef<Blob | null>(null);
  const initChunkTimes = useRef<Date | null>(null);
  const mimeTypeRef = useRef("video/webm");
  const videoRef = useRef<HTMLVideoElement>(null);
  const pendingVideoRef = useRef<FinalizedRecording | null>(null);
  const isMatchingRef = useRef(isDomainMatching);
  
  const TIME_SLICE_MS = 1000;
  const MAX_SECONDS = parseInt(import.meta.env.VITE_MAX_SECONDS);
  const MARGIN_SECONDS = parseInt(import.meta.env.VITE_MARGIN_SECONDS);
  const MAX_SECONDS_WITH_MARGIN = MAX_SECONDS + MARGIN_SECONDS;
  
  const isSaveDisabled = !feedback || !pendingImage || !hasPendingVideo;
  const isBlocked = !isScreenSharing;
  const [isSubmitCooling, setIsSubmitCooling] = useState(false); //로딩스피너용
  const submitCoolingTimerRef = useRef<number | null>(null);
  /* ---------------- 녹화 chunk 처리 ---------------- */
  const handleDataAvailable = (e: BlobEvent) => {
    if (!isMatchingRef.current) return;
    if (!e.data || e.data.size === 0) return;

    const now = new Date();

    if (!initChunkRef.current) {
      initChunkRef.current = e.data;
      initChunkTimes.current = now;
    } else {
      chunksRef.current.push(e.data);
      chunksTimes.current.push(now);

      const cutoff = now.getTime() - MAX_SECONDS_WITH_MARGIN;
      while (
        chunksRef.current.length > 0 &&
        chunksTimes.current[0].getTime() < cutoff
      ) {
        chunksRef.current.shift();
        chunksTimes.current.shift();
      }
    }
  };

  /* ---------------- Recorder 시작 ---------------- */
  const startRecorder = (stream: MediaStream) => {
    let mime = "video/webm;codecs=vp8,opus";
    if (!MediaRecorder.isTypeSupported(mime))
      mime = "video/webm;codecs=vp9,opus";
    if (!MediaRecorder.isTypeSupported(mime)) mime = "video/webm";

    mimeTypeRef.current = mime;

    const recorder = new MediaRecorder(stream, { mimeType: mime });
    recorderRef.current = recorder;
    recorder.ondataavailable = handleDataAvailable;
    recorder.start(TIME_SLICE_MS);
  };

  /* ---------------- Recorder 초기화 ---------------- */
  const resetRecorder = () => {
    const recorder = recorderRef.current;
    const stream = screenStreamRef.current;

    if (!stream) return;

    if (recorder && recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.stop();
    }

    chunksRef.current = [];
    chunksTimes.current = [];
    initChunkRef.current = null;
    initChunkTimes.current = null;

    startRecorder(stream);
  };

  /* ---------------- 화면 공유 시작 ---------------- */
  const handleStartScreenSharing = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { mediaSource: "screen" } as any,
        audio: true,
      });

      screenStreamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;

      startRecorder(stream);
      setIsScreenSharing(true);

      stream.getVideoTracks()[0].onended = () => {
        handleStopScreenSharing();
      };
    } catch (err) {
      // console.error("화면 공유 권한 오류:", err);
      setIsScreenSharing(false);
    }
  };

  /* ---------------- 화면 공유 중지 ---------------- */
  const handleStopScreenSharing = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    screenStreamRef.current = null;
    recorderRef.current = null;
    setIsScreenSharing(false);
  };

  useEffect(() => {
    return () => {
      if (isScreenSharing) handleStopScreenSharing();
    };
  }, [isScreenSharing]);

  /* ---------------- 도메인 이탈/복귀 처리 ---------------- */
  useEffect(() => {
    isMatchingRef.current = isDomainMatching;
    resetRecorder();
  }, [isDomainMatching]);

  /* ---------------- 비디오 blob 생성 ---------------- */
  const buildRecording = (): FinalizedRecording => {
    if (!initChunkRef.current || chunksRef.current.length === 0)
      return { blob: null, durationS: 0 };

    const finalChunks = [initChunkRef.current, ...chunksRef.current];
    const blob = new Blob(finalChunks, { type: mimeTypeRef.current });

    let durationS = 0;
    if (!!initChunkTimes.current) {
      const elapsedMs = Date.now() - initChunkTimes.current.getTime();
      durationS = Math.floor(elapsedMs / 1000);
    }

    return { blob, durationS };
  };

  /* ---------------- 기록 저장 ---------------- */
  const handleSaveRecord = async () => {
    const currentComment = feedback;
    const currentImageBlob = pendingImage;
    const currentVideoRecording = pendingVideoRef.current;

    if (!currentComment || !currentImageBlob || !currentVideoRecording?.blob) {
      alert("화면을 캡처하고 코멘트를 작성해주세요.\n그래도 안되면 재캡처 해주세요.");
      return;
    }

    // try {
    //   const videoBlob = currentVideoRecording.blob;
    //   const videoUrl = URL.createObjectURL(videoBlob);
    //   const a = document.createElement('a');
    //   a.style.display = 'none';
    //   a.href = videoUrl;
    //   a.download = 'captured_video.webm';
    //   document.body.appendChild(a);
    //   a.click();
      
    //   document.body.removeChild(a);
    //   URL.revokeObjectURL(videoUrl);
    //   // console.log("비디오 다운로드 시작");

    // } catch (downloadError) {
    //   // console.error("비디오 다운로드 중 오류 발생:", downloadError);
    // }

    let currentFiles = [...files];
    const duration: number[] = [];
    const mediaIdx: number[] = [];

    const imageIdx = currentFiles.length;
    currentFiles.push(currentImageBlob);
    duration.push(-1);
    mediaIdx.push(imageIdx);

    const videoIdx = currentFiles.length;
    currentFiles.push(currentVideoRecording.blob);
    duration.push(currentVideoRecording.durationS);
    mediaIdx.push(videoIdx);

    const newRecord: ErrorRecord = {
      comment: currentComment,
      mediaIdx,
      durations: duration,
    };

    setFiles(currentFiles);
    setErrorRecords([...errorRecords, newRecord]);

    setFeedback("");
    setCapturedImage(null);
    setPendingImage(null);
    pendingVideoRef.current = null;
    setHasPendingVideo(false);

    resetRecorder();
  };

  /* ---------------- 화면 캡처 ---------------- */
  const handleExtensionCapture = async () => {
    if (!videoRef.current || !videoRef.current.srcObject || videoRef.current.readyState < 3) {
    return;
  }

  try {
    const videoElement = videoRef.current;

    const canvas = document.createElement('canvas');
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    }

    const dataUrl = canvas.toDataURL('image/png');
    if (dataUrl) {
      const blob = dataUrlToBlob(dataUrl);
      setCapturedImage(dataUrl);
      setPendingImage(blob);

      if (submitCoolingTimerRef.current) {
        clearTimeout(submitCoolingTimerRef.current);
      }

      setIsSubmitCooling(true);
      submitCoolingTimerRef.current = setTimeout(() => {
        const currentRecording = buildRecording();

        pendingVideoRef.current = currentRecording;
        setHasPendingVideo(!!currentRecording.blob);
        setIsSubmitCooling(false);
      }, 3000);
    }
  } catch (error) {
    // console.error("캔버스 캡처 오류:", error);
  }
  };
 

 /* ---------------- UI ---------------- */
  return (
    <div className="flex flex-col h-full bg-gray-100">
      <header className="flex justify-center h-[64px] border-b border-gray-300">
        <img src={logo} alt="Testhub logo" className="w-[120px] h-auto" />
      </header>

      {showEditor && capturedImage && (
        <ImageEditor
          src={capturedImage}
          onClose={() => setShowEditor(false)}
          onSave={(blob, dataUrl) => {
            setCapturedImage(dataUrl);
            setPendingImage(blob);
            setShowEditor(false);
          }}
        />
      )}

      <main className="flex-1 flex flex-col items-center px-[36px] py-[24px] overflow-y-auto">
        <div className="w-full max-w-[340px] flex flex-col gap-[16px]">

          {/* 안내카드 + 화면공유 버튼 (한 줄) */}
          {!isScreenSharing && (
            <div className="w-full flex items-center justify-between gap-[12px]">
              <div className="flex-1 h-[40px] flex items-center justify-center bg-white border border-gray-300 rounded-[8px] text-gray-700 text-sm">
                화면 공유를 먼저 해주세요
              </div>

              <TextButton
                label="화면 공유"
                onClick={handleStartScreenSharing}
                className="!text-[#F4511E] !bg-white border !border-[#F4511E] px-[12px] py-[6px] rounded-[8px] font-medium"
              />
            </div>
          )}

          {/* 화면 공유 중 → 화면 캡처 버튼만 */}
          {isScreenSharing && (
            <div className="flex justify-end items-center gap-[8px] w-full">
              <TextButton
                label="화면 캡처"
                variant="primary"
                className="!text-body px-[12px] py-[6px] rounded-[8px] font-medium"
                onClick={handleExtensionCapture}
              />
            </div>
          )}

          {/* 비디오 스트림 hidden */}
          <div className="w-[1px] h-[1px] overflow-hidden opacity-0 absolute">
            <video ref={videoRef} autoPlay muted playsInline />
          </div>

          {/* 캡처 preview */}
          <div
            className={`border border-gray-300 rounded-[8px] bg-white shadow-sm h-[220px] flex items-center justify-center ${
              isBlocked ? "opacity-40 pointer-events-none" : ""
            }`}
          >
            {capturedImage ? (
              <img
                src={capturedImage}
                alt="화면 캡처 미리보기"
                className="w-full h-full object-contain"
              />
            ) : (
              <p className="text-gray-400 text-sm">캡처한 화면이 여기에 표시됩니다.</p>
            )}
          </div>

          {/* textarea */}
          <div className="border border-gray-300 rounded-[8px] bg-white w-full overflow-hidden">
            <textarea
              value={feedback}
              disabled={isBlocked}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="오류 내용을 입력해주세요"
              className={`block w-full h-[80px] text-body p-[12px] resize-none bg-transparent outline-none
                ${isBlocked ? "bg-gray-100 text-gray-400 pointer-events-none" : ""}
              `}
            />
          </div>

          {/* 사진 편집 + 기록 제출 */}
          <div className="flex justify-end gap-[8px] w-full">
            <TextButton
              label="사진 편집"
              disabled={isBlocked || !capturedImage}
              className={`px-[12px] py-[6px] rounded-[6px] font-medium
                ${isBlocked ? "!bg-gray-200 !text-gray-400 !border-none cursor-not-allowed" : ""}
              `}
              onClick={() =>
                capturedImage
                  ? setShowEditor(true)
                  : alert("먼저 화면을 캡처해주세요.")
              }
            />

            <TextButton
              label={
                isSubmitCooling ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full"></div>
                    영상 생성 중...
                  </div>
                ) : (
                  "기록 제출"
                )
              }
              disabled={isBlocked || isSaveDisabled}
              className={`px-[12px] py-[6px] rounded-[8px] font-medium
                ${isBlocked || isSaveDisabled || isSubmitCooling ? "!bg-gray-300 cursor-not-allowed" : "!bg-[#FFA94D]"}
              `}
              onClick={handleSaveRecord}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-gray-300 p-[20px] flex justify-center">
        <TextButton
          label="테스트 완료"
          variant="primary"
          className="!w-full h-[48px] rounded-[8px] text-body font-semibold"
          onClick={() => onNext?.({ files, errors: errorRecords })}
        />
      </footer>
    </div>
  );
}
