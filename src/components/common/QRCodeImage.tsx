import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QRCodeImageProps {
  value: string;
  size?: number;
  className?: string;
  alt?: string;
}

/**
 * Renders a crisp, locally generated QR code image with zero external network calls.
 */
export const QRCodeImage: React.FC<QRCodeImageProps> = ({
  value,
  size = 200,
  className = '',
  alt = 'QR code invite link',
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    if (!value) {
      setDataUrl('');
      return;
    }
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#09090b',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 text-xs font-semibold p-4 text-center ${className}`}
        style={{ width: size, height: size }}
      >
        QR unavailable — use the Copy Link button below.
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className={`rounded-xl bg-zinc-200 animate-pulse ${className}`}
        style={{ width: size, height: size }}
        aria-label="Generating QR code"
      />
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={alt}
      className={`rounded-xl bg-white object-contain ${className}`}
    />
  );
};
