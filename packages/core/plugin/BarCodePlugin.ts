/*
 * @Author: 秦少卫
 * @Date: 2024-06-06 14:12:24
 * @LastEditors: 秦少卫
 * @LastEditTime: 2024-06-07 21:24:56
 * @Description: 条形码生成工具
 */

import { fabric } from 'fabric';
import JsBarcode from 'jsbarcode';
import type { IEditor, IPluginTempl } from '@kuaitu/core';

type IPlugin = Pick<BarCodePlugin, 'addBarcode' | 'setBarcode' | 'getBarcodeTypes' | 'addBarcodePlaceholder'>;

declare module '@kuaitu/core' {
  // eslint-disable-next-line @typescript-eslint/no-empty-interface
  interface IEditor extends IPlugin {}
}

// 条形码生成参数
// https://github.com/lindell/JsBarcode/wiki/Options

enum CodeType {
  CODE128 = 'CODE128',
  EAN8 = 'EAN8',
  EAN13 = 'EAN13',
  ITF14 = 'ITF14',
  codabar = 'codabar',
  pharmacode = 'pharmacode',
}

class BarCodePlugin implements IPluginTempl {
  static pluginName = 'BarCodePlugin';
  static apis = ['addBarcode', 'setBarcode', 'getBarcodeTypes', 'addBarcodePlaceholder'];
  private static isRegistered = false;
  
  constructor(public canvas: fabric.Canvas, public editor: IEditor) {
    // 在fabric.Rect原型上注册自定义属性，确保序列化/反序列化时保留（只注册一次）
    if (!BarCodePlugin.isRegistered) {
      this.registerCustomProperties();
      BarCodePlugin.isRegistered = true;
    }
  }

  private registerCustomProperties() {
    // 保存原始的toObject方法
    const originalToObject = fabric.Rect.prototype.toObject;
    
    // 扩展fabric.Rect的toObject方法，使其包含自定义属性
    fabric.Rect.prototype.toObject = function(propertiesToInclude?: any) {
      const obj = originalToObject.call(this, propertiesToInclude);
      // 如果有extensionType和extension属性，添加到序列化结果中
      if ((this as any).extensionType) {
        obj.extensionType = (this as any).extensionType;
      }
      if ((this as any).extension) {
        obj.extension = (this as any).extension;
      }
      return obj;
    };
  }

  async hookTransform(object: any) {
    if (object.extensionType === 'barcode') {
      const url = await this._getBase64Str(object.extension);
      object.src = url;
    }
  }
  _getBase64Str(option: any) {
    const canvas = document.createElement('canvas');
    JsBarcode(canvas, option.value, {
      ...option,
    });
    const url = canvas.toDataURL('image/png', 1);
    return url;
  }

  _defaultBarcodeOption() {
    return {
      value: '123456',
      format: CodeType.CODE128,
      text: 'hi kuaitu',
      textAlign: 'left',
      textPosition: 'bottom',
      fontSize: 12,
      background: '#fff',
      lineColor: '#000',
      displayValue: false,
    };
  }

  addBarcode() {
    const option = this._defaultBarcodeOption();
    const url = this._getBase64Str(JSON.parse(JSON.stringify(option)));
    fabric.Image.fromURL(
      url,
      (imgEl: any) => {
        imgEl.set({
          extensionType: 'barcode',
          extension: option,
        });
        imgEl.scaleToWidth(this.editor.getWorkspase().getScaledWidth() / 2);
        this.canvas.add(imgEl);
        this.canvas.setActiveObject(imgEl);
        this.editor.position('center');
        this.canvas.renderAll();
        this.editor.saveState();
      },
      { crossOrigin: 'anonymous' }
    );
  }

  setBarcode(option: any) {
    try {
      const url = this._getBase64Str(option);
      const activeObject = this.canvas.getActiveObjects()[0];
      fabric.Image.fromURL(
        url,
        (imgEl: any) => {
          imgEl.set({
            left: activeObject.left,
            top: activeObject.top,
            extensionType: 'barcode',
            extension: { ...option },
          });
          imgEl.scaleToWidth(activeObject.getScaledWidth());
          this.editor.del();
          this.canvas.add(imgEl);
          this.canvas.setActiveObject(imgEl);
        },
        { crossOrigin: 'anonymous' }
      );
    } catch (error) {
      console.log(error);
    }
  }

  getBarcodeTypes() {
    return Object.values(CodeType);
  }

  /**
   * 添加条形码占位符（用于模板定义）
   */
  addBarcodePlaceholder() {
    const placeholderWidth = 200;
    const placeholderHeight = 100;
    
    // 使用单个Rect对象，避免Group序列化问题
    const rect = new fabric.Rect({
      left: this.canvas.width! / 2 - placeholderWidth / 2,
      top: this.canvas.height! / 2 - placeholderHeight / 2,
      width: placeholderWidth,
      height: placeholderHeight,
      fill: 'rgba(200, 200, 200, 0.3)',
      stroke: '#999',
      strokeWidth: 2,
      strokeDashArray: [5, 5],
      rx: 5,
      ry: 5,
      extensionType: 'barcode-placeholder',
      extension: {
        type: 'barcode-placeholder',
        description: '条形码占位符',
      },
    } as any);

    this.canvas.add(rect);
    this.canvas.setActiveObject(rect);
    this.canvas.renderAll();
    this.editor.saveState();
  }

  destroy() {
    console.log('pluginDestroy');
  }
}

export default BarCodePlugin;
