<template>
  <div class="function-list">
    <el-card class="list-card">
      <template #header>
        <div class="card-header">
          <span>功能列表</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            添加
          </el-button>
        </div>
      </template>
      
      <div class="list-content">
        <!-- 搜索和筛选 -->
        <div class="toolbar">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索功能名称"
            style="width: 300px; margin-right: 10px;"
            clearable
            @input="loadData"
          />
          <el-select v-model="filters.clientGroup" placeholder="自定义分组" clearable style="width: 150px; margin-right: 10px;" @change="loadData">
            <el-option
              v-for="item in clientGroupOptions"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
          <el-select v-model="filters.competitor" placeholder="对标软件" clearable style="width: 150px; margin-right: 10px;" @change="loadData">
            <el-option
              v-for="item in competitorOptions"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
          <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchDelete">
            批量删除
          </el-button>
        </div>
        
        <!-- 表格容器 -->
        <div class="table-container">
          <el-table
            :data="tableData"
            style="width: 100%;"
            @selection-change="handleSelectionChange"
            v-loading="loading"
            height="100%"
          >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="function" label="功能名称" width="200" fixed="left" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="competitor" label="对标软件" width="150" />
        <el-table-column prop="competitorMore" label="多个竞争方" width="180" />
        <el-table-column prop="targetYear" label="目标年份" width="100" />
        <el-table-column prop="personMonths" label="人月" width="100">
          <template #default="{ row }">
            {{ row.personMonths ?? '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="clientGroup" label="自定义分组" width="120" />
        <el-table-column prop="tag" label="标签" width="100" />
        <el-table-column prop="developGroup" label="开发分组" width="120" />
        <el-table-column prop="phase" label="阶段" width="100" />
        <el-table-column prop="fatherFunction" label="父功能" width="150" />
        <el-table-column prop="fatherFunctionId" label="父功能ID" width="100" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
          </el-table>
        </div>
        
        <!-- 分页栏 -->
        <div class="pagination-container">
          <el-pagination
            v-model:current-page="pagination.page"
            v-model:page-size="pagination.pageSize"
            :total="pagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="loadData"
            @current-change="loadData"
          />
        </div>
      </div>
    </el-card>
    
    <!-- 添加/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
    >
      <el-form :model="formData" label-width="100px">
        <el-form-item label="功能名称">
          <el-input v-model="formData.function" />
        </el-form-item>
        <el-form-item label="对标软件">
          <el-select v-model="formData.competitor" filterable allow-create placeholder="请选择或输入">
            <el-option
              v-for="item in configOptions.competitors"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="多个竞争方">
          <el-input v-model="formData.competitorMore" placeholder="多个竞争方，用逗号分隔" />
        </el-form-item>
        <el-form-item label="目标年份">
          <el-input-number v-model="formData.targetYear" :min="2000" :max="2100" />
        </el-form-item>
        <el-form-item label="人月数">
          <el-input-number v-model="formData.personMonths" :min="0" :precision="1" placeholder="人月数" style="width: 100%;" />
        </el-form-item>
        <el-form-item label="自定义分组">
          <el-select v-model="formData.clientGroup" filterable allow-create placeholder="请选择或输入">
            <el-option
              v-for="item in configOptions.clientGroups"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="标签">
          <el-select v-model="formData.tag" filterable allow-create placeholder="请选择或输入">
            <el-option
              v-for="item in configOptions.tags"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="开发分组">
          <el-select v-model="formData.developGroup" filterable allow-create placeholder="请选择或输入">
            <el-option
              v-for="item in configOptions.developGroups"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="阶段">
          <el-select v-model="formData.phase" filterable allow-create placeholder="请选择或输入">
            <el-option
              v-for="item in configOptions.phases"
              :key="item"
              :label="item"
              :value="item"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="父功能ID">
          <el-input-number v-model="formData.fatherFunctionId" :min="0" placeholder="父功能ID" />
        </el-form-item>
        <el-form-item label="父功能名称">
          <el-input v-model="formData.fatherFunction" placeholder="父功能名称" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { useFunctionStore } from '../stores/functionStore';
import { useConfigStore } from '../stores/configStore';
// TODO: 后续功能 - 从后端加载数据
// import { dataApi } from '../api/data';
import type { FunctionItem } from '../api/data';

const functionStore = useFunctionStore();
const configStore = useConfigStore();
const loading = ref(false);
const searchKeyword = ref('');
const selectedIds = ref<number[]>([]);
const dialogVisible = ref(false);
const dialogTitle = ref('添加功能');
const editingId = ref<number | null>(null);

// 从Pinia store获取配置选项（确保响应式）
const configOptions = computed(() => ({
  clientGroups: configStore.config.clientGroups || [],
  competitors: configStore.config.competitors || [],
  tags: configStore.config.tags || [],
  developGroups: configStore.config.developGroups || [],
  phases: configStore.config.phases || [],
}));

const filters = ref({
  clientGroup: '',
  competitor: '',
});

const pagination = ref({
  page: 1,
  pageSize: 20,
  total: 0,
});

const formData = ref<Partial<FunctionItem>>({
  function: '',
  competitor: '',
  competitorMore: '',
  targetYear: new Date().getFullYear(),
  clientGroup: '',
  tag: '',
  developGroup: '',
  phase: '',
  fatherFunctionId: undefined,
  fatherFunction: '',
  personMonths: undefined,
});

const tableData = computed(() => {
  let data = functionStore.functionList;
  
  // 搜索
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    data = data.filter(item => item.function?.toLowerCase().includes(keyword));
  }
  
  // 筛选
  if (filters.value.clientGroup) {
    data = data.filter(item => item.clientGroup === filters.value.clientGroup);
  }
  if (filters.value.competitor) {
    data = data.filter(item => item.competitor === filters.value.competitor);
  }
  
  // 分页
  pagination.value.total = data.length;
  const start = (pagination.value.page - 1) * pagination.value.pageSize;
  const end = start + pagination.value.pageSize;
  return data.slice(start, end);
});

const clientGroupOptions = computed(() => {
  return [...new Set(functionStore.functionList.map(item => item.clientGroup).filter(Boolean))];
});

const competitorOptions = computed(() => {
  return [...new Set(functionStore.functionList.map(item => item.competitor).filter(Boolean))];
});

// TODO: 后续功能 - 从后端加载数据
const loadData = async () => {
  // 数据从store中获取，这里主要是触发计算属性更新
  // 如果需要从后端重新加载，可以在这里调用API
  // loading.value = true;
  // try {
  //   const res = await dataApi.getJsonData();
  //   if (res.data.code === 200 && res.data.data && res.data.data.length > 0) {
  //     (functionStore as any).setFunctionList(res.data.data);
  //   }
  // } catch (error) {
  //   console.error('加载数据失败', error);
  // } finally {
  //   loading.value = false;
  // }
};

// 刷新视图（重新渲染）
const refresh = () => {
  // 触发计算属性重新计算，强制视图更新
  // 由于使用了 computed，数据变化应该自动更新，这里主要是确保更新
  searchKeyword.value = searchKeyword.value; // 触发响应式更新
};

// 暴露方法供父组件调用
defineExpose({
  loadData,
  refresh,
});

const handleAdd = () => {
  dialogTitle.value = '添加功能';
  editingId.value = null;
  formData.value = {
    function: '',
    competitor: '',
    competitorMore: '',
    targetYear: new Date().getFullYear(),
    clientGroup: '',
    tag: '',
    developGroup: '',
    phase: '',
    fatherFunctionId: undefined,
    fatherFunction: '',
    personMonths: undefined,
  };
  dialogVisible.value = true;
};

const handleEdit = (row: FunctionItem) => {
  dialogTitle.value = '编辑功能';
  editingId.value = row.id || null;
  formData.value = { ...row };
  dialogVisible.value = true;
};

const handleDelete = async (row: FunctionItem) => {
  try {
    await ElMessageBox.confirm('确定要删除这条记录吗？', '提示', {
      type: 'warning',
    });
    (functionStore as any).deleteFunction(row.id!);
    ElMessage.success('删除成功');
  } catch {
    // 用户取消
  }
};

const handleBatchDelete = async () => {
  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedIds.value.length} 条记录吗？`, '提示', {
      type: 'warning',
    });
    (functionStore as any).deleteFunctions(selectedIds.value);
    selectedIds.value = [];
    ElMessage.success('删除成功');
  } catch {
    // 用户取消
  }
};

const handleSelectionChange = (selection: FunctionItem[]) => {
  selectedIds.value = selection.map(item => item.id!).filter(Boolean);
};

const handleSubmit = () => {
  if (!formData.value.function) {
    ElMessage.warning('请输入功能名称');
    return;
  }
  
  if (editingId.value) {
    (functionStore as any).updateFunction(editingId.value, formData.value);
    ElMessage.success('更新成功');
  } else {
    (functionStore as any).addFunction(formData.value as FunctionItem);
    ElMessage.success('添加成功');
  }
  
  dialogVisible.value = false;
};

onMounted(() => {
  // 配置已从FunctionView的onMounted中加载到Pinia，这里直接使用
  // TODO: 后续功能 - 从后端加载数据
  // 如果 store 中没有数据，才从后端加载
  // 否则使用 localStorage 中缓存的数据
  // if (functionStore.functionList.length === 0) {
  //   loadData();
  // }
});
</script>

<style scoped>
.function-list {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.list-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.list-card :deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 20px;
}

.list-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  flex-shrink: 0;
  margin-bottom: 20px;
}

.table-container {
  flex: 1;
  overflow: hidden;
  min-height: 0;
}

.table-container :deep(.el-table) {
  height: 100%;
}

.table-container :deep(.el-table__body-wrapper) {
  overflow-y: auto;
}

.pagination-container {
  flex-shrink: 0;
  padding-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>

