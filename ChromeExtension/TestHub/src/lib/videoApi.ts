const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function uploadVideo(blob: Blob, label: string, mimeType = "video/webm") {
  const formData = new FormData();
  const filename = `${label}_${Date.now()}.webm`;
  formData.append("video", new File([blob], filename, { type: mimeType }));

  const res = await fetch(`${BASE_URL}/api/auth/video`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upload failed (${res.status}): ${text}`);
  }
}
