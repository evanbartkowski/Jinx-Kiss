import QRCode from 'qrcode';

/**
 * Generates an offline QR code PNG data URL without calling any third-party service.
 */
export async function generateQRCodeDataURL(
  text: string,
  size = 200,
  darkColor = '#09090B',
  lightColor = '#FFFFFF'
): Promise<string> {
  return QRCode.toDataURL(text, {
    width: size,
    margin: 2,
    color: { dark: darkColor, light: lightColor },
    errorCorrectionLevel: 'M',
  });
}
