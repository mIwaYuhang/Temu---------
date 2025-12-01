<!--
 * @Author: 秦少卫
 * @Date: 2022-09-03 19:16:55
 * @LastEditors: 秦少卫
 * @LastEditTime: 2025-03-18 19:01:39
 * @Description: 导入模板
-->

<template>
  <div>
    <div style="padding: 10px 0">
      <Button type="primary" long @click="saveAsTemplate">
        <Icon type="md-add" />
        保存当前为模板
      </Button>
    </div>

    <Divider plain orientation="left" v-if="userTemplates.length > 0">
      <h4>我的模板</h4>
    </Divider>

    <!-- 用户模板列表 -->
    <div class="local-template-list" v-if="userTemplates.length > 0">
      <div v-for="template in userTemplates" :key="template.id" class="template-card user-template">
        <div class="template-preview" @click="loadUserTemplate(template)">
          <div class="template-size">{{ template.width }} × {{ template.height }}</div>
          <div class="template-unit">{{ template.name }}</div>
        </div>
        <div class="template-actions">
          <Button size="small" type="primary" ghost @click="loadUserTemplate(template)">
            加载
          </Button>
          <Button size="small" type="error" ghost @click="deleteTemplate(template.id)">删除</Button>
        </div>
      </div>
    </div>

    <Divider plain orientation="left">
      <h4>快速创建</h4>
    </Divider>

    <!-- 预设模板列表 -->
    <div class="local-template-list">
      <div
        v-for="template in localTemplates"
        :key="template.id"
        class="template-card"
        @click="createFromTemplate(template)"
      >
        <div class="template-preview">
          <div class="template-size">{{ template.width }} × {{ template.height }}</div>
          <div class="template-unit">px</div>
        </div>
        <div class="template-name">{{ template.name }}</div>
      </div>
    </div>

    <Divider plain>
      <span style="font-size: 12px; color: #999">请使用右侧“尺寸设置”自定义尺寸</span>
    </Divider>
  </div>
</template>

<script setup name="ImportTmpl">
import useSelect from '@/hooks/select';
import { Modal, Message } from 'view-ui-plus';

const { canvasEditor } = useSelect();

const LOCAL_TEMPLATE_KEY = 'USER_TEMPLATES';

// 用户自定义模板
const userTemplates = ref([]);

// 预设模板列表（300 DPI）
const localTemplates = ref([
  { id: '1', name: '标签 100×100mm', width: 1181, height: 1181 },
  { id: '2', name: '标签 60×80mm', width: 709, height: 945 },
  { id: '3', name: 'A4纸', width: 2480, height: 3508 },
  { id: '4', name: 'A5纸', width: 1748, height: 2480 },
  { id: '5', name: '名片 90×54mm', width: 1063, height: 638 },
  { id: '6', name: '正方形 500×500', width: 500, height: 500 },
]);

// 加载用户模板
const loadUserTemplates = () => {
  try {
    const saved = localStorage.getItem(LOCAL_TEMPLATE_KEY);
    if (saved) {
      userTemplates.value = JSON.parse(saved);
    }
  } catch (error) {
    console.error('加载模板失败:', error);
  }
};

// 保存为模板
const saveAsTemplate = () => {
  const name = prompt('请输入模板名称：', '我的标签模板');

  if (!name || !name.trim()) {
    if (name !== null) {
      Message.warning('请输入模板名称');
    }
    return;
  }

  try {
    const jsonData = canvasEditor.getJson();
    const workspace = canvasEditor.getWorkspase();

    const newTemplate = {
      id: Date.now().toString(),
      name: name.trim(),
      width: workspace.width,
      height: workspace.height,
      json: jsonData,
      createTime: new Date().toLocaleString(),
    };

    userTemplates.value.unshift(newTemplate);
    localStorage.setItem(LOCAL_TEMPLATE_KEY, JSON.stringify(userTemplates.value));

    Message.success('模板保存成功');
  } catch (error) {
    Message.error('保存失败');
    console.error(error);
  }
};

// 加载用户模板
const loadUserTemplate = (template) => {
  Modal.confirm({
    title: '提示',
    content: `<p>是否加载模板：${template.name}？</p><p style="color: #999; font-size: 12px;">当前画布内容将被替换</p>`,
    okText: '确定',
    cancelText: '取消',
    onOk: () => {
      try {
        canvasEditor.loadJSON(JSON.stringify(template.json));
        Message.success('模板加载成功');
      } catch (error) {
        Message.error('模板加载失败');
        console.error(error);
      }
    },
  });
};

// 删除模板
const deleteTemplate = (id) => {
  Modal.confirm({
    title: '确认删除',
    content: '<p>确定要删除这个模板吗？</p>',
    okText: '删除',
    cancelText: '取消',
    onOk: () => {
      userTemplates.value = userTemplates.value.filter((t) => t.id !== id);
      localStorage.setItem(LOCAL_TEMPLATE_KEY, JSON.stringify(userTemplates.value));
      Message.success('删除成功');
    },
  });
};

// 从预设模板创建
const createFromTemplate = (template) => {
  Modal.confirm({
    title: '提示',
    content: `<p>是否清空画布并创建 ${template.name} 的空白模板？</p>`,
    okText: '确定',
    cancelText: '取消',
    onOk: () => {
      canvasEditor.clear();
      canvasEditor.setSize(template.width, template.height);
    },
  });
};

onMounted(() => {
  loadUserTemplates();
});
</script>

<style scoped lang="less">
.local-template-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  padding: 10px 0;
}

.template-card {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 15px;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
  background: #fff;

  &:hover {
    border-color: #2d8cf0;
    box-shadow: 0 2px 8px rgba(45, 140, 240, 0.2);
    transform: translateY(-2px);
  }

  &.user-template {
    cursor: default;

    &:hover {
      transform: none;
    }
  }
}

.template-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 60px;
  background: #f5f7fa;
  border-radius: 4px;
  margin-bottom: 8px;
}

.template-size {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  margin-bottom: 4px;
}

.template-unit {
  font-size: 12px;
  color: #999;
}

.template-name {
  font-size: 13px;
  color: #666;
  font-weight: 500;
}

.template-actions {
  display: flex;
  gap: 5px;
  margin-top: 8px;

  :deep(.ivu-btn) {
    flex: 1;
    font-size: 12px;
    padding: 2px 8px;
  }
}
</style>
