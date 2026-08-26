export function resizeBounds(
  width: number,
  height: number,
  maxSide: number,
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxSide) return { width, height };
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Always resize to maxSide, then JPEG-compress under maxBytes. */
export async function readImageAsDataUrl(
  file: File,
  options?: { maxSide?: number; maxBytes?: number },
): Promise<{ ok: true; dataUrl: string } | { ok: false; reason: string }> {
  const maxSide = options?.maxSide ?? 512;
  const maxBytes = options?.maxBytes ?? 180_000;

  if (!file.type.startsWith("image/")) {
    return { ok: false, reason: "이미지 파일만 가능" };
  }
  if (file.size > 12 * 1024 * 1024) {
    return { ok: false, reason: "이미지는 12MB 이하" };
  }

  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
  if (!raw.startsWith("data:image/")) {
    return { ok: false, reason: "이미지를 읽을 수 없음" };
  }

  try {
    const dataUrl = await resizeToJpegDataUrl(raw, maxSide, maxBytes);
    if (!dataUrl) {
      return { ok: false, reason: "사진 리사이즈 실패. 다른 사진을 고르세요." };
    }
    return { ok: true, dataUrl };
  } catch {
    return { ok: false, reason: "사진 처리 실패" };
  }
}

async function resizeToJpegDataUrl(
  dataUrl: string,
  maxSide: number,
  maxBytes: number,
): Promise<string | null> {
  const img = await loadImage(dataUrl);
  const size = resizeBounds(img.width, img.height, maxSide);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, size.width, size.height);

  for (const quality of [0.82, 0.7, 0.58, 0.45, 0.32, 0.22]) {
    const out = canvas.toDataURL("image/jpeg", quality);
    if (out.length <= maxBytes) return out;
  }
  return canvas.toDataURL("image/jpeg", 0.18);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}
