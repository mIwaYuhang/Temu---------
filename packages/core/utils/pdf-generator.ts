/*
 * @Description: PDF生成工具 - 批量生成标签PDF
 */

import { PDFDocument, rgb } from 'pdf-lib';

export interface TemplateData {
  canvasJSON: any; // fabric canvas JSON
  barcodeImageDataURL: string; // 条码图片base64
}

/**
 * 将base64字符串转换为Uint8Array
 */
function base64ToUint8Array(base64: string): Uint8Array {
  const base64Data = base64.split(',')[1]; // 移除 data:image/png;base64, 前缀
  const binaryString = atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * 批量生成PDF
 * @param templates 模板数据列表
 * @param pageWidth PDF页面宽度（mm）
 * @param pageHeight PDF页面高度（mm）
 * @returns PDF文件的Uint8Array
 */
export async function generateBatchPDF(
  canvasDataURLs: string[],
  pageWidth = 100,
  pageHeight = 100
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  
  // 转换mm到points (1mm = 2.83465 points)
  const widthPoints = pageWidth * 2.83465;
  const heightPoints = pageHeight * 2.83465;

  for (const dataURL of canvasDataURLs) {
    // 将canvas的PNG图片嵌入到PDF
    const imageBytes = base64ToUint8Array(dataURL);
    const image = await pdfDoc.embedPng(imageBytes);
    
    // 获取图片的实际尺寸（像素）
    const { width: imgWidth, height: imgHeight } = image.scale(1);
    
    // 创建与图片实际尺寸对应的PDF页面
    // 假设图片是300 DPI: points = pixels * 72 / 300
    const pageWidthFromImage = imgWidth * 72 / 300;
    const pageHeightFromImage = imgHeight * 72 / 300;
    
    const page = pdfDoc.addPage([pageWidthFromImage, pageHeightFromImage]);
    
    // 直接将图片填充整个PDF页面
    page.drawImage(image, {
      x: 0,
      y: 0,
      width: pageWidthFromImage,
      height: pageHeightFromImage,
    });
  }

  return await pdfDoc.save();
}

/**
 * 下载PDF文件
 */
export function downloadPDF(pdfBytes: Uint8Array, filename = 'labels.pdf'): void {
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
