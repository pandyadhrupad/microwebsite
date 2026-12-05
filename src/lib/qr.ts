import QRCode from "qrcode";

export interface QrSvgData {
  moduleCount: number;
  viewBoxSize: number;
  quietZone: number;
  pathData: string;
}

export function buildQrSvgData(
  value: string,
  quietZone = 2,
): QrSvgData {
  const safeValue = value.trim() || "https://example.com";
  const qr = QRCode.create(safeValue, {
    errorCorrectionLevel: "M",
  });

  const moduleCount = qr.modules.size;
  const viewBoxSize = moduleCount + quietZone * 2;
  const segments: string[] = [];

  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (qr.modules.get(row, col)) {
        const x = col + quietZone;
        const y = row + quietZone;
        segments.push(`M${x},${y}h1v1h-1z`);
      }
    }
  }

  return {
    moduleCount,
    viewBoxSize,
    quietZone,
    pathData: segments.join(""),
  };
}
