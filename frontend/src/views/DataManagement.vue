<template>
  <PhoenixPage 
    title="数据管理" 
    :attributes-expanded="attributesExpanded"
    :attributes-width="320"
    config-key="data-management"
    @update:attributes-expanded="attributesExpanded = $event"
  >
    <template #main>
      <div class="data-management">
        <el-row :gutter="20">
          <!-- 左侧：操作按钮 -->
          <el-col :span="8">
            <el-card>
              <template #header>
                <div class="card-header">
                  <span>数据操作</span>
                </div>
              </template>
              
              <div class="data-actions">
                <el-button type="primary" @click="handleImport" size="large" class="data-action-button">
                  <el-icon><Upload /></el-icon>
                  <span>导入Excel</span>
                </el-button>
                
                <el-button type="success" @click="handleSave" size="large" class="data-action-button">
                  <el-icon><Document /></el-icon>
                  <span>保存数据</span>
                </el-button>
                
                <el-button type="info" @click="handleLoadFromBackend" size="large" class="data-action-button">
                  <el-icon><Download /></el-icon>
                  <span>从后台恢复</span>
                </el-button>
                
                <el-button type="warning" @click="handleExport" size="large" class="data-action-button">
                  <el-icon><Download /></el-icon>
                  <span>导出Excel</span>
                </el-button>
                
                <el-button type="danger" @click="handleClear" size="large" class="data-action-button">
                  <el-icon><Delete /></el-icon>
                  <span>清空数据</span>
                </el-button>
              </div>
            </el-card>
          </el-col>
          
          <!-- 右侧：数据信息 -->
          <el-col :span="16">
            <el-card>
              <template #header>
                <div class="card-header">
                  <span>数据信息</span>
                </div>
              </template>
              
              <div class="data-info">
                <el-descriptions :column="1" border>
                  <el-descriptions-item label="总记录数">
                    {{ functionStore.functionList.length }}
                  </el-descriptions-item>
                  <el-descriptions-item label="最后更新时间">
                    {{ lastUpdateTime }}
                  </el-descriptions-item>
                </el-descriptions>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>
    </template>

    <template #attributes>
      <div class="attributes-panel">
        <h3>数据统计</h3>
        <div class="stat-item">
          <span class="stat-label">总记录数：</span>
          <span class="stat-value">{{ functionStore.functionList.length }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">最后更新：</span>
          <span class="stat-value">{{ lastUpdateTime }}</span>
        </div>
        
        <el-divider />
        
        <h3>快捷操作</h3>
        <el-button type="primary" @click="handleImport" style="width: 100%; margin-bottom: 10px;">
          <el-icon><Upload /></el-icon>
          导入Excel
        </el-button>
        <el-button type="success" @click="handleSave" style="width: 100%; margin-bottom: 10px;">
          <el-icon><Document /></el-icon>
          保存数据
        </el-button>
        <el-button type="warning" @click="handleExport" :disabled="functionStore.functionList.length === 0" style="width: 100%; margin-bottom: 10px;">
          <el-icon><Download /></el-icon>
          导出Excel
        </el-button>
        <el-button type="danger" @click="handleClear" style="width: 100%;">
          <el-icon><Delete /></el-icon>
          清空数据
        </el-button>
      </div>
    </template>
  </PhoenixPage>

  <!-- 文件上传隐藏input -->
  <input ref="fileInput" type="file" accept=".xlsx,.xls" style="display: none" @change="handleFileChange" />
  
  <!-- 从后台恢复对话框 -->
  <el-dialog v-model="loadFileDialogVisible" title="从后台恢复数据" width="600px">
    <el-table :data="savedFiles" style="width: 100%">
      <el-table-column prop="name" label="文件名" />
      <el-table-column prop="type" label="类型" width="100">
        <template #default="{ row }">
          <el-tag :type="row.type === 'json' ? 'success' : 'primary'">
            {{ row.type === 'json' ? 'JSON' : 'Excel' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="date" label="日期" width="180">
        <template #default="{ row }">
          {{ formatDate(row.date) }}
        </template>
      </el-table-column>
      <el-table-column prop="size" label="大小" width="100">
        <template #default="{ row }">
          {{ formatFileSize(row.size) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="100">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleSelectFileToLoad(row.name)">加载</el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer>
      <el-button @click="loadFileDialogVisible = false">取消</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Upload, Document, Delete, Download, Refresh } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { dataApi } from '../api/data';
import PhoenixPage from '../components/PhoenixPage.vue';

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const attributesExpanded = ref(true);
const fileInput = ref<HTMLInputElement>();
const loadFileDialogVisible = ref(false);
const savedFiles = ref<Array<{ name: string; type: 'json' | 'xlsx'; date: string; size: number }>>([]);

// 最后更新时间
const lastUpdateTime = ref<string>('暂无数据');

// 更新最后更新时间
const updateLastUpdateTime = () => {
  if (functionStore.functionList.length === 0) {
    lastUpdateTime.value = '暂无数据';
  } else {
    const now = new Date();
    lastUpdateTime.value = now.toLocaleString('zh-CN');
  }
};

const handleImport = () => {
  fileInput.value?.click();
};

const handleFileChange = async (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  
  try {
    const res = await dataApi.importExcel(file);
    if (res.data.code === 200) {
      (functionStore as any).setFunctionList(res.data.data);
      updateLastUpdateTime();
      ElMessage.success('导入成功');
    }
  } catch (error) {
    ElMessage.error('导入失败');
    console.error(error);
  }
  
  target.value = '';
};

const handleSave = async () => {
  try {
    const res = await dataApi.saveData(functionStore.functionList, 'json');
    if (res.data.code === 200) {
      updateLastUpdateTime();
      ElMessage.success('保存成功');
    } else {
      ElMessage.error(res.data.message || '保存失败');
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '保存失败';
    ElMessage.error(errorMessage);
    console.error('保存数据失败:', error);
  }
};

const handleClear = async () => {
  const hasData = functionStore.functionList.length > 0;
  
  try {
    const message = hasData 
      ? `⚠️ 警告：当前有 ${functionStore.functionList.length} 条数据，清空后将无法找回！\n\n请先点击"保存数据"按钮保存当前数据，否则所有数据将永久丢失。\n\n确定要继续清空吗？`
      : '当前没有数据，确定要清空吗？';
    
    await ElMessageBox.confirm(message, '清空数据确认', {
      type: 'warning',
      confirmButtonText: hasData ? '我已保存，继续清空' : '确定',
      cancelButtonText: '取消',
      dangerouslyUseHTMLString: false,
      distinguishCancelAndClose: true,
    });
    
    (functionStore as any).clearAll();
    updateLastUpdateTime();
    ElMessage.success('数据已清空');
  } catch {
    // 用户取消
  }
};

const handleLoadFromBackend = async () => {
  try {
    const res = await dataApi.getSavedFiles();
    if (res.data.code === 200) {
      savedFiles.value = res.data.data;
      loadFileDialogVisible.value = true;
    } else {
      ElMessage.error('获取保存文件列表失败');
    }
  } catch (error) {
    ElMessage.error('获取保存文件列表失败');
    console.error(error);
  }
};

const handleSelectFileToLoad = async (filename: string) => {
  const hasCurrentData = functionStore.functionList.length > 0;
  
  try {
    if (hasCurrentData) {
      const message = `⚠️ 警告：当前有 ${functionStore.functionList.length} 条数据，恢复数据后当前数据将被覆盖且无法找回！\n\n请先点击"保存数据"按钮保存当前数据，否则所有未保存的数据将永久丢失。\n\n确定要从 ${filename} 恢复数据吗？`;
      
      await ElMessageBox.confirm(message, '恢复数据确认', {
        type: 'warning',
        confirmButtonText: '我已保存，继续恢复',
        cancelButtonText: '取消',
        distinguishCancelAndClose: true,
      });
    }
    
    const res = await dataApi.loadSavedFile(filename);
    if (res.data.code === 200) {
      (functionStore as any).setFunctionList(res.data.data);
      updateLastUpdateTime();
      ElMessage.success(`数据已从 ${filename} 恢复`);
      loadFileDialogVisible.value = false;
    } else {
      ElMessage.error('恢复数据失败');
    }
  } catch (error: any) {
    if (error === 'cancel' || error === 'close') {
      return;
    }
    ElMessage.error('恢复数据失败');
    console.error(error);
  }
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) {
    return bytes + ' B';
  } else if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(2) + ' KB';
  } else {
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
};

const formatDate = (dateStr: string): string => {
  if (!dateStr || dateStr.length < 14) {
    return dateStr || '未知';
  }
  const year = dateStr.substring(0, 4);
  const month = dateStr.substring(4, 6);
  const day = dateStr.substring(6, 8);
  const hour = dateStr.substring(8, 10);
  const minute = dateStr.substring(10, 12);
  const second = dateStr.substring(12, 14);
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
};

const handleExport = async () => {
  if (functionStore.functionList.length === 0) {
    ElMessage.warning('没有数据可导出');
    return;
  }
  
  try {
    // 获取列配置（从configStore）
    const columnConfigs = configStore.config?.functionListColumns;
    
    const res = await dataApi.exportExcel(functionStore.functionList, columnConfigs);
    
    const blob = new Blob([res.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const contentDisposition = res.headers['content-disposition'];
    let filename = '功能列表.xlsx';
    if (contentDisposition) {
      const filenameMatch = contentDisposition?.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (filenameMatch && filenameMatch[1]) {
        filename = decodeURIComponent(filenameMatch[1].replace(/['"]/g, ''));
      }
    } else {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      filename = `功能列表_${year}${month}${day}_${hours}${minutes}.xlsx`;
    }
    
    link.href = url;
    link.download = filename;
    link.click();
    
    window.URL.revokeObjectURL(url);
    ElMessage.success('导出成功');
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '导出失败';
    ElMessage.error(errorMessage);
    console.error('导出Excel失败:', error);
  }
};

// 暴露刷新方法
const refresh = () => {
  updateLastUpdateTime();
};

defineExpose({
  refresh,
});

onMounted(() => {
  updateLastUpdateTime();
});
</script>

<style scoped>
.data-management {
  padding: 20px;
  height: 100%;
  overflow-y: auto;
}

.data-actions {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.data-action-button {
  width: 100%;
  padding: 0 !important;
}

.data-action-button :deep(.el-button__inner) {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-start !important;
  width: 100% !important;
  padding: 12px 20px !important;
  padding-left: 0 !important;
}

.data-action-button .el-icon {
  margin-right: 8px;
  flex-shrink: 0;
  margin-left: 0 !important;
}

.data-action-button span {
  flex: 1;
  text-align: left;
  margin-left: 0 !important;
}

.data-info {
  padding: 10px 0;
}

.card-header {
  font-weight: 500;
  font-size: 16px;
}

.attributes-panel h3 {
  margin: 0 0 15px 0;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding: 8px 0;
}

.stat-label {
  font-size: 13px;
  color: #606266;
}

.stat-value {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
}

.attributes-panel .el-button {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 0 !important;
}

.attributes-panel .el-button .el-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.attributes-panel .el-button span {
  flex: 1;
  text-align: left;
}
</style>

