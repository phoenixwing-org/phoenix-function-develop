<template>
  <div class="login-container">
    <el-card class="login-card">
      <template #header>
        <div class="card-header">
          <h2>{{ systemTitle }}</h2>
        </div>
      </template>
      
      <el-form :model="loginForm" :rules="rules" ref="loginFormRef" label-width="0">
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入姓名（必填）"
            size="large"
            @keyup.enter="handleLogin"
            autocomplete="username"
          >
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            @keyup.enter="handleLogin"
            show-password
            autocomplete="current-password"
          >
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            style="width: 100%;"
            :loading="loading"
            @click="handleLogin"
          >
            登录
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { FormInstance, FormRules } from 'element-plus';
import { message } from '../utils/message';
import { Lock, User } from '@element-plus/icons-vue';
import { useAuthStore } from '../stores/authStore';
import { useConfigStore } from '../stores/configStore';
import { authApi } from '../api/auth';

const router = useRouter();
const authStore = useAuthStore();
const configStore = useConfigStore();
const loginFormRef = ref<FormInstance>();
const loading = ref(false);

// 系统标题（使用公司名）
const systemTitle = computed(() => {
  const companyName = configStore.config.company?.name || '';
  return companyName ? `${companyName}软件开发评估系统` : '';
});

const loginForm = reactive({
  username: '',
  password: '',
});

const rules = reactive<FormRules>({
  username: [
    { required: true, message: '请输入姓名', trigger: 'blur' },
    { min: 1, max: 50, message: '姓名长度在1到50个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
  ],
});

// 恢复上次输入的用户名并加载配置
onMounted(async () => {
  if (authStore.username) {
    loginForm.username = authStore.username;
  }
  // 加载配置
  await configStore.loadConfig();
});

const handleLogin = async () => {
  if (!loginFormRef.value) return;
  
  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true;
      try {
        // 验证姓名不能为空
        if (!loginForm.username.trim()) {
          message.error('请输入姓名');
          return;
        }
        
        const res = await authApi.login(loginForm.username.trim(), loginForm.password);
        if (res.data.code === 200 && res.data.data) {
          // 保存token和用户名
          authStore.setToken(res.data.data.token);
          authStore.setUsername(loginForm.username.trim());
          message.success('登录成功');
          // 跳转到主页面
          router.push('/');
        } else {
          message.error(res.data.message || '登录失败');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || '登录失败';
        message.error(errorMessage);
      } finally {
        loading.value = false;
      }
    }
  });
};
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-card {
  width: 400px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.card-header {
  text-align: center;
}

.card-header h2 {
  margin: 0;
  color: #303133;
  font-size: 24px;
  font-weight: 600;
}
</style>

