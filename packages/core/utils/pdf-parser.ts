/*
 * @Description: PDF解析工具 - 提取PDF中的条码图片
 */

import * as pdfjsLib from 'pdfjs-dist';

// 配置PDF.js worker
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
}

export interface BarcodeImage {
  pageNumber: number;
  imageData: string; // base64 data URL
  width: number;
  height: number;
}

/**
 * 解析PDF文件，提取每页的条码图片
 * @param file PDF文件
 * @param dpi 分辨率，默认150
 * @returns 条码图片列表
 */
export async function parsePDFToBarcodes(file: File, dpi = 150): Promise<BarcodeImage[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const barcodeImages: BarcodeImage[] = [];

  // 遍历每一页
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: dpi / 72 });

    // 创建canvas渲染PDF页面
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('无法获取canvas context');
    }

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    // 渲染PDF页面到canvas
    await page.render({
      canvasContext: context,
      viewport: viewport,
    }).promise;

    // 转换为base64
    const imageData = canvas.toDataURL('image/png');

    barcodeImages.push({
      pageNumber: pageNum,
      imageData,
      width: viewport.width,
      height: viewport.height,
    });
  }

  return barcodeImages;
}

/**
 * 从文件选择器读取PDF文件
 */
export async function selectPDFFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,application/pdf';

    input.onchange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      resolve(file || null);
    };

    input.click();
  });
}

/**
 * 批量解析PDF获取条码图片
 */
export async function uploadAndParsePDF(dpi = 150): Promise<BarcodeImage[]> {
  const file = await selectPDFFile();
  if (!file) {
    throw new Error('未选择文件');
  }

  return parsePDFToBarcodes(file, dpi);
}
