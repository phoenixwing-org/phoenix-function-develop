<template>
  <div class="login-container">
    <el-card class="login-card">
      <template #header>
        <div class="card-header">
          <h2>{{ systemTitle }}</h2>
        </div>
      </template>
      
      <!-- 普通登录表单 -->
      <el-form v-if="allowNormalLogin" :model="loginForm" :rules="rules" ref="loginFormRef" label-width="0">
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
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

      <!-- 登录方式分隔线 -->
      <div v-if="allowNormalLogin && allowFeishuLogin" class="divider">
        <span>或</span>
      </div>

      <!-- 飞书登录按钮 -->
      <div v-if="allowFeishuLogin" class="feishu-login">
        <el-button
          type="default"
          size="large"
          style="width: 100%;"
          :loading="feishuLoading"
          @click="handleFeishuLogin"
        >
          <el-icon style="margin-right: 8px;"><Link /></el-icon>
          飞书登录
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import type { FormInstance, FormRules } from 'element-plus';
import { message } from '../utils/message';
import { Lock, User, Link } from '@element-plus/icons-vue';
import { useAuthStore } from '../stores/authStore';
import { useConfigStore } from '../stores/configStore';
import { authApi } from '../api/auth';

const router = useRouter();
const authStore = useAuthStore();
const configStore = useConfigStore();
const loginFormRef = ref<FormInstance>();
const loading = ref(false);
const feishuLoading = ref(false);
const allowedMethods = ref<string[]>(['normal']); // 默认允许普通登录

// 系统标题（使用公司名）
const systemTitle = computed(() => {
  const companyName = configStore.config.company?.name || '';
  return companyName ? `${companyName}软件开发评估系统` : '';
});

// 是否允许普通登录
const allowNormalLogin = computed(() => allowedMethods.value.includes('normal'));

// 是否允许飞书登录
const allowFeishuLogin = computed(() => allowedMethods.value.includes('feishu'));

const loginForm = reactive({
  username: '',
  password: '',
});

const rules = reactive<FormRules>({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 1, max: 50, message: '用户名长度在1到50个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
  ],
});

// 恢复上次输入的用户名并加载配置
onMounted(async () => {
  if (authStore.user?.username) {
    loginForm.username = authStore.user.username;
  }
  // 加载配置
  await configStore.loadConfig();
  // 获取允许的登录方式
  await loadLoginMethods();
  // 清除表单验证状态，避免页面加载时显示验证错误
  if (loginFormRef.value) {
    loginFormRef.value.clearValidate();
  }
});

// 加载允许的登录方式
const loadLoginMethods = async () => {
  try {
    const res = await authApi.getLoginMethods();
    if (res.data.code === 200 && res.data.data?.methods) {
      allowedMethods.value = res.data.data.methods;
    }
  } catch (error: any) {
    // 如果是网络错误（后端未运行），静默处理，不显示错误
    if (error.request && !error.response) {
      // 后端未运行，使用默认登录方式
      allowedMethods.value = ['normal'];
      if (import.meta.env.DEV) {
        console.warn('后端服务未运行，使用默认登录方式');
      }
    } else {
      // 其他错误（如 500 等），记录但不影响使用
      console.error('获取登录方式失败:', error);
      allowedMethods.value = ['normal'];
    }
  }
};

// 处理登录后的跳转
const handleLoginSuccess = async (user: any) => {
  // 保存token和用户信息
  (authStore as any).setToken(user.token);
  if (user.user) {
    (authStore as any).setUser(user.user);
    // 从后端获取权限列表
    await (authStore as any).fetchPermissions();
  } else {
    // 兼容旧代码
    (authStore as any).setUsername(user.username || loginForm.username.trim());
    // 如果没有用户信息，也尝试获取权限（可能只有 username）
    await (authStore as any).fetchPermissions();
  }

  // 根据用户状态跳转
  if (user.user?.status === 'pending') {
    // 待审批用户跳转到待审批页面
    message.warning('您的账号正在等待管理员审批');
    router.push('/pending-approval');
  } else {
    message.success('登录成功');
    router.push('/');
  }
};

const handleLogin = async () => {
  if (!loginFormRef.value) return;
  
  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true;
      try {
        // 验证用户名不能为空
        if (!loginForm.username.trim()) {
          message.error('请输入用户名');
          return;
        }
        
        const res = await authApi.login(loginForm.username.trim(), loginForm.password);
        if (res.data.code === 200 && res.data.data) {
          handleLoginSuccess({
            token: res.data.data.token,
            user: res.data.data.user,
            username: loginForm.username.trim(),
          });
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

// 飞书登录
const handleFeishuLogin = async () => {
  feishuLoading.value = true;
  try {
    // TODO: 实现飞书 OAuth 流程
    // 1. 跳转到飞书授权页面
    // 2. 获取 code
    // 3. 调用后端接口
    message.warning('飞书登录功能待实现');
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '飞书登录失败';
    message.error(errorMessage);
  } finally {
    feishuLoading.value = false;
  }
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

.divider {
  display: flex;
  align-items: center;
  margin: 20px 0;
  text-align: center;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #dcdfe6;
}

.divider span {
  padding: 0 16px;
  color: #909399;
  font-size: 14px;
}

.feishu-login {
  margin-top: 10px;
}
</style>

