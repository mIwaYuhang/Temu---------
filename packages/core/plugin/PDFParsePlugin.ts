/*
 * @Description: PDF解析插件 - 上传PDF并提取条码图片
 */

import { fabric } from 'fabric';
import type { IEditor, IPluginTempl } from '@kuaitu/core';
import { uploadAndParsePDF, BarcodeImage } from '../utils/pdf-parser';

type IPlugin = Pick<PDFParsePlugin, 'uploadPDF' | 'getBarcodeImages' | 'clearBarcodeImages'>;

declare module '@kuaitu/core' {
  interface IEditor extends IPlugin {}
}

class PDFParsePlugin implements IPluginTempl {
  static pluginName = 'PDFParsePlugin';
  static apis = ['uploadPDF', 'getBarcodeImages', 'clearBarcodeImages'];
  
  // 存储解析出的条码图片列表
  private barcodeImages: BarcodeImage[] = [];

  constructor(public canvas: fabric.Canvas, public editor: IEditor) {}

  /**
   * 上传并解析PDF文件
   */
  async uploadPDF(dpi = 150): Promise<BarcodeImage[]> {
    try {
      this.barcodeImages = await uploadAndParsePDF(dpi);
      console.log(`成功解析PDF，共${this.barcodeImages.length}页条码`);
      return this.barcodeImages;
    } catch (error) {
      console.error('PDF解析失败:', error);
      throw error;
    }
  }

  /**
   * 获取解析出的条码图片列表
   */
  getBarcodeImages(): BarcodeImage[] {
    return this.barcodeImages;
  }

  /**
   * 清空条码图片列表
   */
  clearBarcodeImages(): void {
    this.barcodeImages = [];
  }

  destroy() {
    this.clearBarcodeImages();
    console.log('PDFParsePlugin destroyed');
  }
}

export default PDFParsePlugin;
