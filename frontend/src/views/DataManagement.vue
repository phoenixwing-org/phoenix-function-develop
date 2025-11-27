<template>
  <PhoenixPage title="数据管理" :attributes-expanded="attributesExpanded" :attributes-width="320"
    config-key="data-management" @update:attributes-expanded="attributesExpanded = $event">
    <template #main>
      <div class="data-management">
        <!-- 操作输出信息 -->
        <OutputPanel class="output-panel" />
      </div>
    </template>

    <template #attributes>
      <div class="attributes-panel">
        <h3>数据操作</h3>
        <div class="data-actions">
          <!-- 导入数据（需要后端允许导入 && 具备导入相关权限） -->
          <el-button
            v-if="canImportData && hasPermission('function.import')"
            type="primary"
            @click="handleImport"
            size="default"
            class="data-action-button"
            style="width: 100%; margin-bottom: 10px;"
          >
            <el-icon>
              <Upload />
            </el-icon>
            <span>导入数据（Excel/JSON）</span>
          </el-button>

          <!-- 导出 Excel（需要 excel.export 权限） -->
          <el-button
            v-if="hasPermission('excel.export')"
            type="warning"
            @click="handleExport"
            size="default"
            class="data-action-button"
            style="width: 100%; margin-bottom: 10px;"
          >
            <el-icon>
              <Download />
            </el-icon>
            <span>导出Excel</span>
          </el-button>

          <!-- 保存 JSON（需要 function.update 权限） -->
          <el-button
            v-if="hasPermission('function.update')"
            type="success"
            @click="handleSave"
            size="default"
            class="data-action-button"
            style="width: 100%; margin-bottom: 10px;"
          >
            <el-icon>
              <Document />
            </el-icon>
            <span>保存数据到JSON文件</span>
          </el-button>

          <!-- 初始化数据库按钮（当表不存在时显示，且需要 data.db.init 权限） -->
          <el-button
            v-if="!dbStatus.tableExists && hasPermission('data.db.init')"
            type="primary"
            @click="handleInitDatabase"
            size="default"
            class="data-action-button"
            style="width: 100%; margin-bottom: 10px;"
            :disabled="!dbStatus.connected"
          >
            <el-icon>
              <Setting />
            </el-icon>
            <span>初始化数据库{{ !dbStatus.connected ? '（需要先连接数据库）' : '' }}</span>
          </el-button>
        </div>

        <el-divider />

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
      </div>
    </template>
  </PhoenixPage>

  <!-- 文件上传隐藏input -->
  <input ref="fileInput" type="file" accept=".xlsx,.json" style="display: none" @change="handleFileChange" />
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Upload, Document, Download, Setting } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
import { useOutputStore } from '../stores/outputStore';
import { dataApi } from '../api/data';
import { authApi } from '../api/auth';
import { hasPermission } from '../utils/permission';
import PhoenixPage from '../components/PhoenixPage.vue';
import OutputPanel from '../components/OutputPanel.vue';

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const outputStore = useOutputStore();
const attributesExpanded = ref(true);
const fileInput = ref<HTMLInputElement>();

// 开发环境标识
const isDev = import.meta.env.DEV;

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

// 使用全局输出 store
const addOutput = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
  outputStore.addOutput(message, type);
};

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

  // 验证文件类型
  const fileName = file.name.toLowerCase();
  const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');
  const isJson = fileName.endsWith('.json');

  if (!isExcel && !isJson) {
    addOutput('只支持 .xlsx 和 .json 格式的文件', 'error');
    target.value = '';
    return;
  }

  addOutput(`开始导入 ${isExcel ? 'Excel' : 'JSON'} 文件: ${file.name}`, 'info');

  try {
    let res: any;

    if (isExcel) {
      // Excel 导入
      res = await dataApi.importExcel(file);
    } else {
      // JSON 导入：读取文件内容并发送到后端
      const fileContent = await file.text();
      let jsonData: any[];
      try {
        jsonData = JSON.parse(fileContent);
        addOutput(`JSON 文件解析成功，共 ${jsonData.length} 条数据`, 'info');
      } catch (parseError) {
        addOutput('JSON 文件格式错误，无法解析', 'error');
        target.value = '';
        return;
      }

      // 调用统一的导入接口
      res = await dataApi.importFromData(jsonData);
    }

    if (res.data.code === 200) {
      const result = res.data.data as any;
      if (result.total !== undefined) {
        // 新格式：返回导入结果
        const successMessage = `导入成功: 总计 ${result.total} 条，新增 ${result.inserted} 条，更新 ${result.updated} 条`;
        addOutput(successMessage, 'success');

        // 如果有错误，显示错误信息
        if (result.errors && result.errors.length > 0) {
          const errorDetails = result.errors.join('; ');
          console.error('导入部分失败:', errorDetails);
          addOutput(`部分数据导入失败: ${errorDetails}`, 'warning');
        }

        // 从后端重新加载数据，更新前端缓存
        try {
          await (functionStore as any).loadFromBackend();
          updateLastUpdateTime();
          addOutput('前端数据已刷新', 'success');
        } catch (loadError) {
          console.error('从后端加载数据失败:', loadError);
          addOutput('数据已导入到数据库，但前端缓存更新失败，请刷新页面', 'warning');
        }
      } else {
        // 旧格式：返回数据列表（兼容性处理）
        (functionStore as any).setFunctionList(res.data.data);
        updateLastUpdateTime();
        addOutput('导入成功', 'success');
      }
    } else {
      const errorMessage = res.data.message || '导入失败';
      addOutput(`导入失败: ${errorMessage}`, 'error');
      console.error('导入失败:', errorMessage);
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '导入失败';
    addOutput(`导入失败: ${errorMessage}`, 'error');
    console.error('导入失败:', error);
  }

  target.value = '';
};

// 格式化文件大小
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
};

const handleSave = async () => {
  const dataCount = functionStore.functionList.length;
  // 计算JSON数据大小
  const jsonString = JSON.stringify(functionStore.functionList);
  const jsonSize = new Blob([jsonString]).size;
  const fileSizeStr = formatFileSize(jsonSize);
  
  addOutput(`开始保存数据到后台 JSON 文件...（${dataCount} 条数据，${fileSizeStr}）`, 'info');
  try {
    const res = await dataApi.saveData(functionStore.functionList, 'json');
    if (res.data.code === 200) {
      updateLastUpdateTime();
      const result = res.data.data as any;
      const filePath = result.jsonPath || `backend/data/${result.jsonFile}` || '未知路径';
      const resultCount = result.count || dataCount;
      const resultFileSize = result.fileSize ? formatFileSize(result.fileSize) : fileSizeStr;

      // 检查是否有错误
      if (result.errors && result.errors.length > 0) {
        addOutput(`保存完成，但有部分错误：`, 'warning');
        result.errors.forEach((err: string) => {
          addOutput(`  - ${err}`, 'error');
        });
        addOutput(`成功更新：${result.updated || 0} 条，文件路径：${filePath}，数据条数：${resultCount} 条，文件大小：${resultFileSize}`, 'info');
      } else {
        addOutput(`保存成功！文件路径：${filePath}，数据条数：${resultCount} 条，文件大小：${resultFileSize}，更新：${result.updated || 0} 条`, 'success');
      }
    } else {
      const errorMessage = res.data.message || '保存失败';
      addOutput(`保存失败: ${errorMessage}`, 'error');
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '保存失败';
    addOutput(`保存失败: ${errorMessage}`, 'error');
    console.error('保存数据失败:', error);
  }
};


const handleExport = async () => {
  if (functionStore.functionList.length === 0) {
    addOutput('没有数据可导出', 'warning');
    return;
  }

  const dataCount = functionStore.functionList.length;
  addOutput(`开始导出 Excel 文件...（${dataCount} 条数据）`, 'info');
  try {
    // 获取列配置（从configStore）
    const columnConfigs = configStore.config?.functionListColumns;

    const res = await dataApi.exportExcel(functionStore.functionList, columnConfigs);

    const blob = new Blob([res.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const fileSize = blob.size;
    const fileSizeStr = formatFileSize(fileSize);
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
    addOutput(`导出成功: ${filename}（${dataCount} 条数据，${fileSizeStr}）`, 'success');
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '导出失败';
    addOutput(`导出失败: ${errorMessage}`, 'error');
    console.error('导出Excel失败:', error);
  }
};

// 加载数据库状态
const loadDbStatus = async () => {
  addOutput('正在检查数据库状态...', 'info');
  try {
    const res = await dataApi.getDbStatus();
    if (res.data.code === 200 && res.data.data) {
      dbStatus.value = {
        connected: res.data.data.connected || false,
        database: res.data.data.database,
        host: res.data.data.host,
        totalRecords: res.data.data.totalRecords,
        tableExists: res.data.data.tableExists === true, // 明确转换为布尔值
        error: (res.data.data as any).error,
        message: (res.data.data as any).message,
      };

      // 输出数据库状态信息
      if (dbStatus.value.connected) {
        if (dbStatus.value.tableExists) {
          let statusMsg = `数据库连接正常，function 表已存在`;
          if (dbStatus.value.database) {
            statusMsg += `\n数据库：${dbStatus.value.database} @ ${dbStatus.value.host}`;
          }
          if (dbStatus.value.totalRecords !== undefined) {
            statusMsg += `\n数据记录数：${dbStatus.value.totalRecords} 条`;
          }
          addOutput(statusMsg, 'success');
        } else {
          let statusMsg = `数据库连接正常，但 function 表尚未创建`;
          if (dbStatus.value.database) {
            statusMsg += `\n数据库：${dbStatus.value.database} @ ${dbStatus.value.host}`;
          }
          if (dbStatus.value.error) {
            statusMsg += `\n详情：${dbStatus.value.error}`;
          }
          statusMsg += `\n请点击“属性面板”的“初始化数据库”按钮创建数据表\n提示：如果看不到"初始化数据库"按钮，请检查属性面板是否已展开`;
          addOutput(statusMsg, 'warning');
        }
      } else {
        let statusMsg = `数据库未连接`;
        if (dbStatus.value.error) {
          statusMsg += `\n错误信息：${dbStatus.value.error}`;
        }
        statusMsg += `\n当前使用 JSON 文件存储模式。如需使用数据库，请：`;
        statusMsg += `\n  1. 检查数据库服务是否运行`;
        statusMsg += `\n  2. 检查后端配置文件（.env）中的数据库连接信息`;
        statusMsg += `\n  3. 确认数据库用户权限是否正确`;
        addOutput(statusMsg, 'info');
      }
    } else {
      dbStatus.value = {
        connected: false,
        tableExists: false,
        error: res.data.message || '获取数据库状态失败',
      };
      addOutput(`获取数据库状态失败: ${res.data.message || '未知错误'}`, 'error');
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '无法连接到后端服务';
    dbStatus.value = {
      connected: false,
      tableExists: false,
      error: errorMessage,
    };
    addOutput(`获取数据库状态失败: ${errorMessage}`, 'error');
    if (import.meta.env.DEV) {
      console.warn('获取数据库状态失败:', error);
    }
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
        addOutput(res.data.message || '数据库初始化成功', 'success');
        // 等待一下让数据库操作完成
        await new Promise(resolve => setTimeout(resolve, 500));
        // 重新加载数据库状态
        await loadDbStatus();
      } else {
        addOutput(res.data.message || '数据库初始化失败', 'warning');
        if (res.data.data?.errors && res.data.data.errors.length > 0) {
          console.warn('初始化过程中的错误:', res.data.data.errors);
          addOutput(`部分操作失败: ${res.data.data.errors.join('; ')}`, 'warning');
        }
        // 即使有错误，也重新加载状态，可能表已经创建了
        await loadDbStatus();
      }
    } catch (initError: any) {
      loadingMessage.close();
      const errorMessage = initError.response?.data?.message || initError.message || '初始化数据库失败';
      addOutput(`初始化数据库失败: ${errorMessage}`, 'error');
      console.error('初始化数据库失败:', initError);
      // 即使失败，也重新加载状态
      await loadDbStatus();
    }
  } catch (error: any) {
    if (error === 'cancel' || error === 'close') {
      return;
    }
    const errorMessage = error.response?.data?.message || error.message || '初始化数据库失败';
    addOutput(`初始化数据库失败: ${errorMessage}`, 'error');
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
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 减少卡片内边距 */
.data-management :deep(.el-card) {
  margin-bottom: 12px;
}

.data-management :deep(.el-card__header) {
  padding: 12px 16px;
}

.data-management :deep(.el-card__body) {
  padding: 6px;
}

.output-panel {
  flex: 1;
  min-height: 0;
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
