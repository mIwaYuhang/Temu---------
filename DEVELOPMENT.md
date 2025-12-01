# 标签编辑器开发说明

基于 vue-fabric-editor 二次开发的标签/条码批量生成工具

## 已完成功能

### 1. PDF处理能力
- ✅ PDF解析：上传PDF文件，提取每页条形码图片（`packages/core/utils/pdf-parser.ts`）
- ✅ PDF生成：批量生成标签PDF文件（`packages/core/utils/pdf-generator.ts`）
- ✅ 依赖库：pdf-lib、pdfjs-dist

### 2. 核心插件

#### PDFParsePlugin (`packages/core/plugin/PDFParsePlugin.ts`)
- 上传并解析PDF文件
- 提取每页的条形码图片
- 存储图片列表供后续使用

#### PDFExportPlugin (`packages/core/plugin/PDFExportPlugin.ts`)
- 单页PDF导出
- 批量PDF生成
- 自动替换模板中的条码占位符

#### BarCodePlugin 增强 (`packages/core/plugin/BarCodePlugin.ts`)
- **新增功能**：`addBarcodePlaceholder()` - 添加条形码占位符
- 占位符用于在模板中标记条码位置
- 批量生成时自动替换为实际条码

### 3. UI组件

#### 批量导出组件 (`src/components/batch-export.vue`)
- 上传条码PDF文件
- 预览解析出的条码
- 批量生成最终PDF

#### 工具栏集成
- 顶部工具栏：批量导出PDF按钮（`src/views/home/components/top/index.vue`）
- 左侧工具栏：条码占位符按钮（`src/components/tools.vue`）

## 使用流程

### 1. 设计模板
1. 使用左侧工具栏添加文字、图片、边框等元素
2. 点击"条码占位符"按钮（虚线框图标）添加占位符
3. 调整占位符位置和大小
4. 保存模板（可选）

### 2. 批量生成PDF
1. 点击顶部"批量生成PDF"按钮
2. 上传包含条码的PDF文件（每页一个条码）
3. 系统自动解析并预览条码
4. 点击确定，生成最终PDF

## 技术架构

```
vue-fabric-editor/
├── packages/core/          # 核心编辑器
│   ├── plugin/
│   │   ├── PDFParsePlugin.ts      # PDF解析插件
│   │   ├── PDFExportPlugin.ts     # PDF导出插件
│   │   └── BarCodePlugin.ts       # 条码插件（已增强）
│   └── utils/
│       ├── pdf-parser.ts          # PDF解析工具
│       └── pdf-generator.ts       # PDF生成工具
└── src/
    ├── components/
    │   └── batch-export.vue       # 批量导出组件
    └── views/home/
        └── components/top/
            └── index.vue          # 顶部工具栏
```

## 待完成功能

### 1. UI简化（可选）
- 移除不需要的复杂功能
- 简化界面布局
- 优化用户体验

### 2. Electron打包
- 安装 electron 和 electron-builder
- 配置打包脚本
- 生成 .exe 可执行文件

## 安装和运行

### 安装依赖
```bash
pnpm install
```

**注意**：TypeScript lint错误是因为未安装依赖，运行 `pnpm install` 后会自动解决。

### 开发模式
```bash
pnpm dev
```

### 构建生产版本
```bash
pnpm build
```

## Electron打包配置（待实施）

### 1. 安装依赖
```bash
pnpm add -D electron electron-builder
```

### 2. 配置 electron-builder
在 `package.json` 中添加：
```json
{
  "main": "electron/main.js",
  "scripts": {
    "electron:dev": "electron .",
    "electron:build": "electron-builder"
  },
  "build": {
    "appId": "com.label.editor",
    "productName": "标签编辑器",
    "directories": {
      "output": "dist-electron"
    },
    "win": {
      "target": ["nsis"],
      "icon": "build/icon.ico"
    }
  }
}
```

### 3. 创建 Electron 主进程
创建 `electron/main.js`：
```javascript
const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  // 开发模式
  if (process.env.NODE_ENV === 'development') {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);
```

## 依赖说明

### 生产依赖
- `pdf-lib`: ^1.17.1 - PDF文件生成和操作
- `pdfjs-dist`: ^3.11.174 - PDF文件解析

### 开发依赖
- `@types/pdfjs-dist`: ^2.10.378 - PDF.js类型定义

## 注意事项

1. **PDF.js Worker配置**：已在 `pdf-parser.ts` 中配置CDN worker，无需额外配置
2. **浏览器兼容性**：需要现代浏览器支持（Chrome 90+, Firefox 88+）
3. **文件大小**：批量生成大量PDF时注意内存占用
4. **类型错误**：安装依赖前会有TypeScript错误，这是正常的

## 下一步建议

1. **立即可做**：
   - 运行 `pnpm install` 安装所有依赖
   - 运行 `pnpm dev` 启动开发服务器
   - 测试模板编辑和批量生成功能

2. **后续优化**：
   - 根据实际需求简化UI
   - 配置Electron打包
   - 添加更多模板示例
   - 优化PDF生成性能

## 联系支持

如有问题，请参考：
- vue-fabric-editor文档：https://ikuaitu.github.io/doc/
- PDF.js文档：https://mozilla.github.io/pdf.js/
- pdf-lib文档：https://pdf-lib.js.org/
