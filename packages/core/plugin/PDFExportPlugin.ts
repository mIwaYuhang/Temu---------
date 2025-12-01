/*
 * @Description: PDF导出插件 - 批量生成PDF文件
 */

import { fabric } from 'fabric';
import type { IEditor, IPluginTempl } from '@kuaitu/core';
import { generateBatchPDF, downloadPDF } from '../utils/pdf-generator';

type IPlugin = Pick<PDFExportPlugin, 'exportPDF' | 'batchExportPDF'>;

declare module '@kuaitu/core' {
  interface IEditor extends IPlugin {}
}

class PDFExportPlugin implements IPluginTempl {
  static pluginName = 'PDFExportPlugin';
  static apis = ['exportPDF', 'batchExportPDF'];

  constructor(public canvas: fabric.Canvas, public editor: IEditor) {}

  /**
   * 导出单页PDF
   */
  async exportPDF(filename = 'label.pdf'): Promise<void> {
    const option = this._getSaveOption();
    const dataURL = this.canvas.toDataURL(option);
    
    // 获取workspace尺寸（mm）
    const workspace = this.canvas.getObjects().find((item: any) => item.id === 'workspace');
    const { width = 1181, height = 1181 } = workspace as fabric.Object;
    
    // 转换像素到mm (300 DPI)
    const widthMM = (width || 1181) * 25.4 / 300;
    const heightMM = (height || 1181) * 25.4 / 300;
    
    const pdfBytes = await generateBatchPDF([dataURL], widthMM, heightMM);
    downloadPDF(pdfBytes, filename);
  }

  /**
   * 批量导出PDF（用于条码批量生成）
   * @param barcodeImages 条码图片列表（base64）
   * @param filename PDF文件名
   */
  async batchExportPDF(barcodeImages: string[], filename = 'labels.pdf'): Promise<void> {
    if (!barcodeImages || barcodeImages.length === 0) {
      throw new Error('没有可导出的条码图片');
    }

    // 获取模板JSON - 需要包含扩展属性
    const extensionKeys = ['id', 'gradientAngle', 'selectable', 'hasControls', 'linkData', 'editable', 'extensionType', 'extension', 'verticalAlign', 'roundValue'];
    const templateJSON = this.canvas.toJSON(extensionKeys);
    if (!templateJSON || !templateJSON.objects) {
      throw new Error('无法获取模板数据，请确保画布已正确初始化');
    }
    
    const canvasDataURLs: string[] = [];

    // 保存当前画布状态
    const currentJSON = this.canvas.toJSON(extensionKeys);

    // 从模板JSON获取workspace尺寸
    const workspaceFromJSON = templateJSON.objects?.find((item: any) => item.id === 'workspace');
    const workspaceWidth = workspaceFromJSON?.width ?? 1181;
    const workspaceHeight = workspaceFromJSON?.height ?? 1181;
    const workspaceLeft = workspaceFromJSON?.left ?? 0;
    const workspaceTop = workspaceFromJSON?.top ?? 0;

    try {
      // 为每个条码生成一页
      for (const barcodeImage of barcodeImages) {
        // 加载模板
        await new Promise<void>((resolve) => {
          this.canvas.loadFromJSON(templateJSON, () => {
            // 恢复自定义属性（fabric.js loadFromJSON后需要手动恢复）
            const objects = this.canvas.getObjects();
            const jsonObjects = templateJSON.objects || [];
            
            objects.forEach((obj: any, index: number) => {
              const jsonObj = jsonObjects[index];
              if (jsonObj && jsonObj.extensionType) {
                obj.extensionType = jsonObj.extensionType;
              }
              if (jsonObj && jsonObj.extension) {
                obj.extension = jsonObj.extension;
              }
            });
            
            const barcodePlaceholder = objects.find(
              (obj: any) => obj.extensionType === 'barcode-placeholder' || 
                           obj.extension?.type === 'barcode-placeholder'
            );

            if (barcodePlaceholder) {
              // 使用实际条码图片替换占位符
              fabric.Image.fromURL(
                barcodeImage,
                (img: any) => {
                  // 计算占位符的实际显示尺寸
                  const placeholderWidth = (barcodePlaceholder.width || 200) * (barcodePlaceholder.scaleX || 1);
                  const placeholderHeight = (barcodePlaceholder.height || 100) * (barcodePlaceholder.scaleY || 1);
                  
                  // 计算条码图片需要的缩放比例，以填充占位符
                  const scaleX = placeholderWidth / img.width;
                  const scaleY = placeholderHeight / img.height;
                  
                  img.set({
                    left: barcodePlaceholder.left,
                    top: barcodePlaceholder.top,
                    scaleX: scaleX,
                    scaleY: scaleY,
                  });
                  this.canvas.remove(barcodePlaceholder);
                  this.canvas.add(img);
                  
                  // 重置视口变换，确保导出原始尺寸
                  this.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
                  this.canvas.renderAll();

                  // 导出为图片 - 直接指定workspace尺寸
                  const option = {
                    format: 'png',
                    quality: 1,
                    width: workspaceWidth,
                    height: workspaceHeight,
                    left: workspaceLeft,
                    top: workspaceTop,
                  };
                  const dataURL = this.canvas.toDataURL(option);
                  canvasDataURLs.push(dataURL);
                  resolve();
                },
                { crossOrigin: 'anonymous' }
              );
            } else {
              // 如果没有占位符，直接导出
              // 重置视口变换，确保导出原始尺寸
              this.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
              this.canvas.renderAll();
              
              const option = {
                format: 'png',
                quality: 1,
                width: workspaceWidth,
                height: workspaceHeight,
                left: workspaceLeft,
                top: workspaceTop,
              };
              const dataURL = this.canvas.toDataURL(option);
              canvasDataURLs.push(dataURL);
              resolve();
            }
          });
        });
      }

      // 生成PDF - 从原始模板获取尺寸
      const workspace = templateJSON?.objects?.find((item: any) => item.id === 'workspace');
      const width = workspace?.width ?? 1181;
      const height = workspace?.height ?? 1181;
      const widthMM = width * 25.4 / 300;
      const heightMM = height * 25.4 / 300;

      const pdfBytes = await generateBatchPDF(canvasDataURLs, widthMM, heightMM);
      downloadPDF(pdfBytes, filename);
    } finally {
      // 恢复原始画布状态
      await new Promise<void>((resolve) => {
        this.canvas.loadFromJSON(currentJSON, () => {
          this.canvas.renderAll();
          resolve();
        });
      });
    }
  }

  private _getSaveOption() {
    const workspace = this.canvas
      .getObjects()
      .find((item: fabric.Object) => item.id === 'workspace') as fabric.Rect;
    
    if (!workspace || !workspace.width || !workspace.height) {
      // 如果没有workspace，使用画布尺寸
      return {
        format: 'png',
        quality: 1,
      };
    }
    
    // 因为已经重置了viewportTransform为[1,0,0,1,0,0]，zoom=1
    // 所以直接使用workspace的原始尺寸和位置
    return {
      format: 'png',
      quality: 1,
      width: workspace.width,
      height: workspace.height,
      left: workspace.left,
      top: workspace.top,
    };
  }

  destroy() {
    console.log('PDFExportPlugin destroyed');
  }
}

export default PDFExportPlugin;
