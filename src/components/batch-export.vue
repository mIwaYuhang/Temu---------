<!--
 * @Description: 批量PDF生成组件
-->

<template>
  <div class="batch-export">
    <Button type="primary" @click="showModal = true">批量生成PDF</Button>

    <Modal
      v-model="showModal"
      title="批量生成PDF"
      width="600"
      @on-ok="handleGenerate"
      @on-cancel="handleCancel"
    >
      <div class="batch-content">
        <Alert type="info" show-icon>
          <template #desc>
            <p>1. 上传包含条形码的PDF文件（每页一个条形码）</p>
            <p>2. 系统将提取每页的条形码图片</p>
            <p>3. 使用当前模板批量生成最终PDF</p>
          </template>
        </Alert>

        <div class="upload-section" style="margin-top: 20px">
          <Button type="default" @click="handleUploadPDF" :loading="uploading">
            {{ uploading ? '解析中...' : '上传条形码PDF' }}
          </Button>
          <span style="margin-left: 10px" v-if="barcodeCount > 0">
            已解析 {{ barcodeCount }} 个条形码
          </span>
        </div>

        <div v-if="barcodeImages.length > 0" class="preview-section" style="margin-top: 20px">
          <p>条形码预览（点击×可移除）：</p>
          <div class="barcode-list">
            <div v-for="(barcode, index) in barcodeImages" :key="index" class="barcode-item">
              <Button
                type="error"
                size="small"
                shape="circle"
                icon="md-close"
                class="remove-btn"
                @click="handleRemoveBarcode(index)"
                title="移除此条码"
              ></Button>
              <img :src="barcode.imageData" :alt="'条码' + (index + 1)" />
              <span>第{{ index + 1 }}页</span>
            </div>
          </div>
        </div>

        <div class="options-section" style="margin-top: 20px">
          <Input v-model="filename" placeholder="输入PDF文件名" style="width: 300px">
            <template #append>.pdf</template>
          </Input>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup name="batch-export">
import { ref } from 'vue';
import { Message } from 'view-ui-plus';
import useSelect from '@/hooks/select';

const { canvasEditor } = useSelect();

const showModal = ref(false);
const uploading = ref(false);
const barcodeImages = ref([]);
const barcodeCount = ref(0);
const filename = ref('labels');

/**
 * 上传并解析PDF
 */
const handleUploadPDF = async () => {
  try {
    uploading.value = true;

    // 调用PDF解析插件
    const images = await canvasEditor.uploadPDF(150);
    barcodeImages.value = images;
    barcodeCount.value = images.length;

    Message.success(`成功解析 ${images.length} 个条形码`);
  } catch (error) {
    console.error('PDF解析失败:', error);
    Message.error('PDF解析失败，请检查文件格式');
  } finally {
    uploading.value = false;
  }
};

/**
 * 生成PDF
 */
const handleGenerate = async () => {
  if (barcodeImages.value.length === 0) {
    Message.warning('请先上传条形码PDF');
    return;
  }

  try {
    Message.loading({
      content: '正在生成PDF...',
      duration: 0,
    });

    // 提取base64图片数据
    const imageDataURLs = barcodeImages.value.map((item) => item.imageData);

    // 调用批量导出插件
    await canvasEditor.batchExportPDF(imageDataURLs, `${filename.value}.pdf`);

    Message.destroy();
    Message.success('PDF生成成功');

    // 关闭弹窗
    showModal.value = false;
    handleCancel();
  } catch (error) {
    Message.destroy();
    console.error('PDF生成失败:', error);
    Message.error('PDF生成失败: ' + error.message);
  }
};

/**
 * 移除指定条码
 */
const handleRemoveBarcode = (index) => {
  barcodeImages.value.splice(index, 1);
  barcodeCount.value = barcodeImages.value.length;
  Message.success(`已移除第${index + 1}个条码`);
};

/**
 * 取消操作
 */
const handleCancel = () => {
  barcodeImages.value = [];
  barcodeCount.value = 0;
  filename.value = 'labels';
};
</script>

<style scoped lang="less">
.batch-export {
  display: inline-block;
}

.batch-content {
  padding: 10px 0;
}

.upload-section {
  display: flex;
  align-items: center;
}

.preview-section {
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #ddd;
  padding: 10px;
  border-radius: 4px;

  .barcode-list {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 10px;
  }

  .barcode-item {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 8px;
    border: 1px solid #e8e8e8;
    border-radius: 4px;
    transition: all 0.3s;

    &:hover {
      border-color: #ff4d4f;
      box-shadow: 0 2px 8px rgba(255, 77, 79, 0.15);
    }

    .remove-btn {
      position: absolute;
      top: -8px;
      right: -8px;
      opacity: 0;
      transition: opacity 0.3s;
    }

    &:hover .remove-btn {
      opacity: 1;
    }

    img {
      max-width: 100px;
      max-height: 60px;
      object-fit: contain;
    }

    span {
      margin-top: 5px;
      font-size: 12px;
      color: #666;
    }
  }
}

.options-section {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
