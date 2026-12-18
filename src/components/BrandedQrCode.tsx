"use client";

import React, { useEffect, useState } from "react";
import { DEFAULT_QR_LOGO, renderBrandedQrCanvas } from "@/lib/qr-export";

interface BrandedQrCodeProps {
  value: string;
  logoDataUrl?: string | null;
  size?: number;
  caption?: string;
}

export function BrandedQrCode({
  value,
  logoDataUrl = DEFAULT_QR_LOGO,
  size = 160,
  caption = "Scan to Verify Authenticity",
}: BrandedQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    renderBrandedQrCanvas({
      url: value,
      logoDataUrl,
      transparentBg: true,
      includeCaption: Boolean(caption),
      caption,
      size: 480,
    })
      .then((canvas) => {
        if (active) setDataUrl(canvas.toDataURL("image/png"));
      })
      .catch((err) => {
        console.error("QR preview error:", err);
      });

    return () => {
      active = false;
    };
  }, [value, logoDataUrl, caption]);

  return (
    <div className="flex items-center justify-center select-none">
      {dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={dataUrl}
          alt={`QR Code for ${value}`}
          style={{ width: size }}
          className="block h-auto object-contain"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="bg-neutral-100 animate-pulse rounded"
        />
      )}
    </div>
  );
}
