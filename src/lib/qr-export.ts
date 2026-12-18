import QRCode from "qrcode";

export const DEFAULT_QR_LOGO = "/techknots-logo.png";

export interface QrRenderOptions {
  url: string;
  logoDataUrl?: string | null;
  transparentBg?: boolean;
  includeCaption?: boolean;
  caption?: string;
  size?: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Renders a crisp QR code with tight corner viewfinder brackets,
 * a clean cutout in the center QR modules (no dots overlapping the logo,
 * and no white box on transparent PNGs), and optional caption.
 */
export async function renderBrandedQrCanvas({
  url,
  logoDataUrl = DEFAULT_QR_LOGO,
  transparentBg = true,
  includeCaption = true,
  caption = "Scan to Verify Authenticity",
  size = 600,
}: QrRenderOptions): Promise<HTMLCanvasElement> {
  const padding = Math.round(size * 0.06);
  const captionHeight = includeCaption ? Math.round(size * 0.2) : 0;
  const totalWidth = size + padding * 2;
  const totalHeight = size + padding * 2 + captionHeight;

  const canvas = document.createElement("canvas");
  canvas.width = totalWidth;
  canvas.height = totalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  if (!transparentBg) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, totalWidth, totalHeight);
  } else {
    ctx.clearRect(0, 0, totalWidth, totalHeight);
  }

  const qrSize = Math.round(size * 0.86);
  const qrOffset = padding + Math.round((size - qrSize) / 2);

  // Render QR onto an isolated layer so we can cleanly cut out the center modules
  const qrLayer = document.createElement("canvas");
  qrLayer.width = totalWidth;
  qrLayer.height = totalHeight;
  const qrCtx = qrLayer.getContext("2d");
  if (!qrCtx) throw new Error("QR layer 2D context unavailable");

  const qrRaw = document.createElement("canvas");
  await QRCode.toCanvas(qrRaw, url, {
    errorCorrectionLevel: "H",
    margin: 0,
    width: qrSize,
    color: {
      dark: "#111111",
      light: "#00000000",
    },
  });

  qrCtx.drawImage(qrRaw, qrOffset, qrOffset, qrSize, qrSize);

  const cx = totalWidth / 2;
  const cy = padding + size / 2;

  if (logoDataUrl) {
    try {
      const img = await loadImage(logoDataUrl);
      const ratio = img.width / Math.max(1, img.height);
      const isWide = ratio > 1.35;

      // Clear a clean breathing-room zone in the QR modules (within 30% ECC H budget)
      const cutoutW = isWide
        ? Math.round(qrSize * 0.36)
        : Math.round(qrSize * 0.28);
      const cutoutH = isWide
        ? Math.round(qrSize * 0.19)
        : Math.round(qrSize * 0.28);
      const cutoutR = Math.round(Math.min(cutoutW, cutoutH) * 0.22);

      qrCtx.save();
      qrCtx.globalCompositeOperation = "destination-out";
      qrCtx.beginPath();
      qrCtx.roundRect(
        cx - cutoutW / 2,
        cy - cutoutH / 2,
        cutoutW,
        cutoutH,
        cutoutR
      );
      qrCtx.fill();
      qrCtx.restore();

      // Composite QR layer onto main canvas
      ctx.drawImage(qrLayer, 0, 0);

      // Draw logo centered inside the cleared zone (no white box)
      const maxW = cutoutW * 0.84;
      const maxH = cutoutH * 0.8;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;

      ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    } catch (err) {
      console.error("Failed to draw logo into QR:", err);
      ctx.drawImage(qrLayer, 0, 0);
    }
  } else {
    ctx.drawImage(qrLayer, 0, 0);
  }

  // Tight corner viewfinder brackets
  const bLen = Math.round(size * 0.11);
  const bThick = Math.max(4, Math.round(size * 0.012));
  const left = padding;
  const top = padding;
  const right = padding + size;
  const bottom = padding + size;

  ctx.strokeStyle = "#111111";
  ctx.lineWidth = bThick;
  ctx.lineCap = "square";

  const drawBracket = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  };

  drawBracket(left, top + bLen, left, top, left + bLen, top);
  drawBracket(right - bLen, top, right, top, right, top + bLen);
  drawBracket(left, bottom - bLen, left, bottom, left + bLen, bottom);
  drawBracket(right - bLen, bottom, right, bottom, right - bLen, bottom);

  // Crisp caption below QR
  if (includeCaption && caption) {
    const fontSize = Math.round(size * 0.072);
    ctx.fillStyle = "#111111";
    ctx.font = `500 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const words = caption.split(" ");
    if (words.length >= 3) {
      const mid = Math.ceil(words.length / 2);
      const line1 = words.slice(0, mid).join(" ");
      const line2 = words.slice(mid).join(" ");
      const textY = padding + size + Math.round(size * 0.025);
      ctx.fillText(line1, cx, textY);
      ctx.fillText(line2, cx, textY + Math.round(fontSize * 1.18));
    } else {
      ctx.fillText(caption, cx, padding + size + Math.round(size * 0.03));
    }
  }

  return canvas;
}

export async function downloadBrandedQrPng(
  options: QrRenderOptions & { filename: string }
) {
  const canvas = await renderBrandedQrCanvas(options);
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = options.filename.endsWith(".png")
    ? options.filename
    : `${options.filename}.png`;
  a.click();
}

export async function copyBrandedQrToClipboard(options: QrRenderOptions) {
  const canvas = await renderBrandedQrCanvas(options);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );
  if (!blob) throw new Error("Failed to encode QR PNG");
  await navigator.clipboard.write([
    new ClipboardItem({ "image/png": blob }),
  ]);
}
