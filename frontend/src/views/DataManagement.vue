<template>
  <PhoenixPage title="数据管理" :attributes-expanded="attributesExpanded" :attributes-width="320"
    config-key="data-management" @update:attributes-expanded="attributesExpanded = $event">
    <template #main>
      <div class="data-management">
        <!-- 数据库已连接但表不存在 -->
        <el-alert v-if="dbStatus.connected && !dbStatus.tableExists" title="数据库已连接，但数据表不存在" type="warning"
          :closable="false" style="margin-bottom: 20px;">
          <template #default>
            <div style="margin-top: 10px;">
              <p><strong>状态：</strong>数据库连接正常，但 functions 表尚未创建。</p>
              <p v-if="dbStatus.database"><strong>数据库：</strong>{{ dbStatus.database }} @ {{ dbStatus.host }}</p>
              <p v-if="dbStatus.error" style="color: #909399; font-size: 12px; margin-top: 5px;">
                <strong>详情：</strong>{{ dbStatus.error }}
              </p>
              <p style="margin-top: 15px; font-weight: 500;">请点击下方按钮初始化数据库，创建数据表：</p>
              <el-button type="primary" @click="handleInitDatabase" size="large" style="margin-top: 10px; width: 100%;">
                <el-icon>
                  <Setting />
                </el-icon>
                <span>初始化数据库（创建表）</span>
              </el-button>
            </div>
          </template>
        </el-alert>

        <!-- 数据库已连接且表存在 -->
        <el-alert v-if="dbStatus.connected && dbStatus.tableExists" title="数据库连接正常" type="success" :closable="false"
          style="margin-bottom: 20px;">
          <template #default>
            <div style="margin-top: 10px;">
              <p><strong>状态：</strong>数据库连接正常，functions 表已存在。</p>
              <p v-if="dbStatus.database"><strong>数据库：</strong>{{ dbStatus.database }} @ {{ dbStatus.host }}</p>
              <p v-if="dbStatus.totalRecords !== undefined"><strong>数据记录数：</strong>{{ dbStatus.totalRecords }} 条</p>
            </div>
          </template>
        </el-alert>

        <!-- 数据库未连接 -->
        <el-alert v-if="!dbStatus.connected" title="数据库未连接" type="info" :closable="false" style="margin-bottom: 20px;">
          <template #default>
            <div style="margin-top: 10px;">
              <p><strong>状态：</strong>无法连接到数据库。</p>
              <p v-if="dbStatus.error"><strong>错误信息：</strong>{{ dbStatus.error }}</p>
              <p style="margin-top: 10px;">当前使用 JSON 文件存储模式。如需使用数据库，请：</p>
              <ul style="margin-top: 5px; padding-left: 20px;">
                <li>检查数据库服务是否运行</li>
                <li>检查后端配置文件（.env）中的数据库连接信息</li>
                <li>确认数据库用户权限是否正确</li>
              </ul>
            </div>
          </template>
        </el-alert>

        <el-card>
          <template #header>
            <div class="card-header">
              <span>数据操作</span>
            </div>
          </template>

          <div class="data-actions">
            <el-button 
              v-if="canImportData" 
              type="primary" 
              @click="handleImport" 
              size="large" 
              class="data-action-button">
              <el-icon>
                <Upload />
              </el-icon>
              <span>导入Excel到数据库</span>
            </el-button>

            <el-button type="warning" @click="handleExport" size="large" class="data-action-button">
              <el-icon>
                <Download />
              </el-icon>
              <span>导出Excel</span>
            </el-button>

            <el-button type="success" @click="handleSave" size="large" class="data-action-button">
              <el-icon>
                <Document />
              </el-icon>
              <span>保存数据 到后台/data目录的json文件</span>
            </el-button>

            <el-button 
              v-if="canImportData"
              type="info" 
              @click="handleLoadFromBackend" 
              size="large" 
              class="data-action-button"
              :disabled="!dbStatus.connected">
              <el-icon>
                <Download />
              </el-icon>
              <span>导入 JSON 到数据库</span>
            </el-button>

          </div>
        </el-card>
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

        <h3>数据库状态</h3>
        <div class="stat-item">
          <span class="stat-label">连接状态：</span>
          <el-tag :type="dbStatus.connected ? 'success' : 'danger'" size="small">
            {{ dbStatus.connected ? '已连接' : '未连接' }}
          </el-tag>
        </div>
        <div class="stat-item" v-if="dbStatus.connected">
          <span class="stat-label">表状态：</span>
          <el-tag :type="dbStatus.tableExists ? 'success' : 'warning'" size="small">
            {{ dbStatus.tableExists ? '表已存在' : '表不存在' }}
          </el-tag>
        </div>
        <div class="stat-item" v-if="dbStatus.connected && dbStatus.database">
          <span class="stat-label">数据库：</span>
          <span class="stat-value">{{ dbStatus.database }}</span>
        </div>
        <div class="stat-item" v-if="dbStatus.connected && dbStatus.host">
          <span class="stat-label">主机：</span>
          <span class="stat-value">{{ dbStatus.host }}</span>
        </div>
        <div class="stat-item" v-if="dbStatus.connected && dbStatus.totalRecords !== undefined">
          <span class="stat-label">数据库记录数：</span>
          <span class="stat-value">{{ dbStatus.totalRecords }}</span>
        </div>

        <el-divider />

        <el-button v-if="!dbStatus.tableExists && dbStatus.connected" type="primary" @click="handleInitDatabase"
          style="width: 100%;">
          <el-icon>
            <Setting />
          </el-icon>
          <span>初始化数据库</span>
        </el-button>
      </div>
    </template>
  </PhoenixPage>

  <!-- 文件上传隐藏input -->
  <input ref="fileInput" type="file" accept=".xlsx,.xls" style="display: none" @change="handleFileChange" />

  <!-- 从后台恢复对话框 -->
  <el-dialog v-model="loadFileDialogVisible" title="导入 JSON 数据到数据库" width="600px">
    <el-alert title="提示" type="info" :closable="false" style="margin-bottom: 15px;">
      <template #default>
        <div>选择 JSON 文件导入到数据库，将执行更新/插入操作（upsert），不会删除已有数据。</div>
      </template>
    </el-alert>
    <el-table :data="savedFiles.filter(f => f.type === 'json')" style="width: 100%">
      <el-table-column prop="name" label="文件名" />
      <el-table-column prop="type" label="类型" width="100">
        <template #default>
          <el-tag type="success">JSON</el-tag>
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
      <el-table-column label="操作" width="120">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleSelectFileToLoad(row.name)">导入</el-button>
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
import { Upload, Document, Download, Setting } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { dataApi } from '../api/data';
import { authApi } from '../api/auth';
import PhoenixPage from '../components/PhoenixPage.vue';

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const attributesExpanded = ref(true);
const fileInput = ref<HTMLInputElement>();
const loadFileDialogVisible = ref(false);
const savedFiles = ref<Array<{ name: string; type: 'json' | 'xlsx'; date: string; size: number }>>([]);

// 最后更新时间
const lastUpdateTime = ref<string>('暂无数据');

// 数据库状态
const dbStatus = ref<{
  connected: boolean;
  database?: string;
  host?: string;
  totalRecords?: number;
  tableExists: boolean;
  error?: string;
  message?: string;
}>({
  connected: false,
  tableExists: false,
});

// 是否允许导入数据
const canImportData = ref(false);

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
      const result = res.data.data as any;
      if (result.total !== undefined) {
        // 新格式：返回导入结果
        ElMessage.success(`导入成功: 总计 ${result.total} 条，新增 ${result.inserted} 条，更新 ${result.updated} 条`);
        
        // 从后端重新加载数据，更新前端缓存
        try {
          await (functionStore as any).loadFromBackend();
          updateLastUpdateTime();
        } catch (loadError) {
          console.error('从后端加载数据失败:', loadError);
          ElMessage.warning('数据已导入到数据库，但前端缓存更新失败，请刷新页面');
        }
      } else {
        // 旧格式：返回数据列表（兼容性处理）
        (functionStore as any).setFunctionList(res.data.data);
        updateLastUpdateTime();
        ElMessage.success('导入成功');
      }
    } else {
      ElMessage.error(res.data.message || '导入失败');
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '导入失败';
    ElMessage.error(errorMessage);
    console.error(error);
  }

  target.value = '';
};

const handleSave = async () => {
  try {
    const res = await dataApi.saveData(functionStore.functionList, 'json');
    if (res.data.code === 200) {
      updateLastUpdateTime();
      const result = res.data.data as any;
      const filePath = result.jsonPath || `backend/data/${result.jsonFile}` || '未知路径';
      const dataCount = result.count || functionStore.functionList.length;
      ElMessage.success({
        message: `保存成功！\n\n文件路径：${filePath}\n数据条数：${dataCount} 条`,
        duration: 6000,
        showClose: true,
      });
    } else {
      ElMessage.error(res.data.message || '保存失败');
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '保存失败';
    ElMessage.error(errorMessage);
    console.error('保存数据失败:', error);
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
  // 只允许导入 JSON 文件
  if (!filename.endsWith('.json')) {
    ElMessage.warning('只能导入 JSON 格式的文件');
    return;
  }

  try {
    const message = `确定要从后端文件 ${filename} 导入数据到数据库吗？\n\n这将执行更新/插入操作（upsert）：\n- 如果数据已存在（根据 ID），将更新\n- 如果数据不存在，将新增\n- 不会删除已有数据`;

    await ElMessageBox.confirm(message, '导入数据确认', {
      type: 'info',
      confirmButtonText: '确定导入',
      cancelButtonText: '取消',
      distinguishCancelAndClose: true,
    });

    // 显示加载提示
    const loadingMessage = ElMessage({
      message: '正在导入数据到数据库...',
      type: 'info',
      duration: 0, // 不自动关闭
    });

    try {
      // 调用导入接口，更新到数据库
      const res = await dataApi.importFromJson(filename);
      loadingMessage.close();

      if (res.data.code === 200 && res.data.data) {
        const result = res.data.data;
        ElMessage.success(`导入成功：总计 ${result.total} 条，新增 ${result.inserted} 条，更新 ${result.updated} 条`);

        // 从后端重新加载数据，更新前端缓存
        try {
          await (functionStore as any).loadFromBackend();
          updateLastUpdateTime();
          ElMessage.success('前端缓存已更新');
        } catch (loadError) {
          console.error('从后端加载数据失败:', loadError);
          ElMessage.warning('数据已导入到数据库，但前端缓存更新失败，请刷新页面');
        }

        loadFileDialogVisible.value = false;
      } else {
        ElMessage.error(res.data.message || '导入数据失败');
      }
    } catch (importError: any) {
      loadingMessage.close();
      throw importError;
    }
  } catch (error: any) {
    if (error === 'cancel' || error === 'close') {
      return;
    }
    const errorMessage = error.response?.data?.message || error.message || '导入数据失败';
    ElMessage.error(errorMessage);
    console.error('导入数据失败:', error);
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

// 加载数据库状态
const loadDbStatus = async () => {
  try {
    const res = await dataApi.getDbStatus();
    if (res.data.code === 200 && res.data.data) {
      dbStatus.value = {
        connected: res.data.data.connected || false,
        database: res.data.data.database,
        host: res.data.data.host,
        totalRecords: res.data.data.totalRecords,
        tableExists: res.data.data.tableExists || false,
        error: (res.data.data as any).error,
        message: (res.data.data as any).message,
      };
      // console.log('数据库状态:', dbStatus.value);
    } else {
      dbStatus.value = {
        connected: false,
        tableExists: false,
        error: res.data.message || '获取数据库状态失败',
      };
    }
  } catch (error: any) {
    // 静默处理数据库状态获取失败
    if (import.meta.env.DEV) {
      console.warn('获取数据库状态失败:', error);
    }
    dbStatus.value = {
      connected: false,
      tableExists: false,
      error: error.response?.data?.message || error.message || '无法连接到后端服务',
    };
  }
};

// 初始化数据库
const handleInitDatabase = async () => {
  try {
    const message = `确定要初始化数据库吗？\n\n这将执行 init.sql 脚本创建 functions 数据表及其索引、触发器等。\n\n注意：如果表已存在，将不会执行初始化。`;

    await ElMessageBox.confirm(message, '初始化数据库确认', {
      type: 'warning',
      confirmButtonText: '确定初始化',
      cancelButtonText: '取消',
      distinguishCancelAndClose: true,
    });

    // 显示加载提示
    const loadingMessage = ElMessage({
      message: '正在初始化数据库，创建数据表...',
      type: 'info',
      duration: 0,
    });

    try {
      const res = await dataApi.initializeDatabase();
      loadingMessage.close();

      if (res.data.code === 200) {
        ElMessage.success(res.data.message || '数据库初始化成功');
        // 等待一下让数据库操作完成
        await new Promise(resolve => setTimeout(resolve, 500));
        // 重新加载数据库状态
        await loadDbStatus();
      } else {
        ElMessage.warning(res.data.message || '数据库初始化失败');
        if (res.data.data?.errors && res.data.data.errors.length > 0) {
          console.warn('初始化过程中的错误:', res.data.data.errors);
          ElMessage.warning(`部分操作失败，请查看控制台了解详情`);
        }
        // 即使有错误，也重新加载状态，可能表已经创建了
        await loadDbStatus();
      }
    } catch (initError: any) {
      loadingMessage.close();
      const errorMessage = initError.response?.data?.message || initError.message || '初始化数据库失败';
      ElMessage.error(errorMessage);
      console.error('初始化数据库失败:', initError);
      // 即使失败，也重新加载状态
      await loadDbStatus();
    }
  } catch (error: any) {
    if (error === 'cancel' || error === 'close') {
      return;
    }
    const errorMessage = error.response?.data?.message || error.message || '初始化数据库失败';
    ElMessage.error(errorMessage);
    console.error('初始化数据库失败:', error);
  }
};

// 暴露刷新方法
const refresh = () => {
  updateLastUpdateTime();
  loadDbStatus();
};

defineExpose({
  refresh,
});

// 检查是否允许导入数据
const checkCanImportData = async () => {
  try {
    const res = await authApi.canImportData();
    if (res.data.code === 200 && res.data.data) {
      canImportData.value = res.data.data.canImport || false;
    }
  } catch (error) {
    // 静默处理，默认不允许导入
    canImportData.value = false;
    if (import.meta.env.DEV) {
      console.warn('检查导入权限失败:', error);
    }
  }
};

onMounted(() => {
  updateLastUpdateTime();
  loadDbStatus();
  checkCanImportData();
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
