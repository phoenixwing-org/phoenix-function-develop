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
// 全局标记：是否正在处理飞书登录（防止同时处理多个不同的授权码）
const isProcessingFeishuLogin = ref(false);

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
  
  // 检查是否是飞书回调（URL中有code参数）
  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get('code');
  if (code && allowFeishuLogin.value) {
    // 全局检查：如果正在处理其他授权码，等待或跳过
    if (isProcessingFeishuLogin.value) {
      console.log('[飞书登录] 正在处理其他授权码，跳过当前code');
      // 清除URL参数，避免刷新时重复处理
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }
    
    // 检查是否已经处理过这个code（避免重复处理）
    const processedCodeKey = `feishu_code_processed_${code}`;
    const isProcessed = sessionStorage.getItem(processedCodeKey);
    
    if (isProcessed) {
      // 已经处理过，直接清除URL参数
      console.log('[飞书登录] 检测到已处理的code，跳过重复处理');
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }
    
    // 标记code正在处理
    sessionStorage.setItem(processedCodeKey, 'true');
    // 设置过期时间（5分钟后自动清除标记，允许重新使用）
    setTimeout(() => {
      sessionStorage.removeItem(processedCodeKey);
    }, 5 * 60 * 1000);
    
    // 设置全局处理标记
    isProcessingFeishuLogin.value = true;
    
    try {
      // 飞书回调，自动完成登录
      await handleFeishuCallback(code);
    } finally {
      // 清除全局处理标记
      isProcessingFeishuLogin.value = false;
    }
    
    // 清除URL中的code参数，避免刷新时重复处理
    window.history.replaceState({}, '', window.location.pathname);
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
    // 从后端获取权限列表（强制刷新，清除缓存）
    await (authStore as any).fetchPermissions(true);
  } else {
    // 兼容旧代码
    (authStore as any).setUsername(user.username || loginForm.username.trim());
    // 如果没有用户信息，也尝试获取权限（可能只有 username）（强制刷新）
    await (authStore as any).fetchPermissions(true);
  }

  // 根据用户状态跳转
  if (user.user?.status === 'pending') {
    // 待审批用户跳转到待审批页面，由页面本身展示待审批提示，不再弹出气泡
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

// 飞书登录 - 跳转到飞书授权页面
const handleFeishuLogin = async () => {
  // 防止重复点击：如果正在处理中，直接返回
  if (feishuLoading.value) {
    console.log('[飞书登录] 正在处理中，忽略重复点击');
    return;
  }
  
  feishuLoading.value = true;
  try {
    // 获取飞书应用ID（从环境变量或后端配置获取）
    // 注意：飞书应用ID需要配置在飞书开放平台，这里暂时从环境变量读取
    // 如果环境变量没有配置，可以从后端获取（需要新增接口）
    const appId = import.meta.env.VITE_FEISHU_APP_ID;
    
    if (!appId) {
      message.error('飞书应用ID未配置，请联系管理员');
      feishuLoading.value = false;
      return;
    }
    
    // 构建回调地址
    // 如果配置了 VITE_FEISHU_REDIRECT_URI，使用配置的值；否则使用当前页面的完整URL
    const redirectUri = import.meta.env.VITE_FEISHU_REDIRECT_URI 
      ? encodeURIComponent(import.meta.env.VITE_FEISHU_REDIRECT_URI)
      : encodeURIComponent(window.location.origin + window.location.pathname);
    
    // 生成随机state用于防止CSRF攻击
    const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    sessionStorage.setItem('feishu_oauth_state', state);
    
    // 跳转到飞书授权页面
    const authUrl = `https://open.feishu.cn/open-apis/authen/v1/index?app_id=${appId}&redirect_uri=${redirectUri}&state=${state}`;
    window.location.href = authUrl;
    
    // 注意：这里不会执行到 finally，因为页面会跳转
    // 但如果跳转失败，会在 catch 中处理
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '飞书登录失败';
    message.error(errorMessage);
    feishuLoading.value = false;
  }
};

// 处理飞书回调（从URL参数中获取code并完成登录）
const handleFeishuCallback = async (code: string) => {
  // 防止重复处理：如果正在处理中，直接返回
  if (feishuLoading.value) {
    console.log('[飞书登录] 回调处理中，忽略重复调用');
    return;
  }
  
  feishuLoading.value = true;
  try {
    // 验证state（防止CSRF攻击）
    const urlParams = new URLSearchParams(window.location.search);
    const state = urlParams.get('state');
    const savedState = sessionStorage.getItem('feishu_oauth_state');
    
    if (state && savedState && state !== savedState) {
      message.error('授权验证失败，请重试');
      sessionStorage.removeItem('feishu_oauth_state');
      // 清除URL中的code参数
      window.history.replaceState({}, '', window.location.pathname);
      feishuLoading.value = false;
      return;
    }
    
    // 清除state
    sessionStorage.removeItem('feishu_oauth_state');
    
    // 调用后端接口完成登录
    const res = await authApi.feishuLogin(code);
    if (res.data.code === 200 && res.data.data) {
      await handleLoginSuccess({
        token: res.data.data.token,
        user: res.data.data.user,
      });
      // 清除URL中的code参数（成功时）
      window.history.replaceState({}, '', window.location.pathname);
    } else {
      const errorMsg = res.data.message || '飞书登录失败';
      // 检查是否是授权码过期
      if (errorMsg.includes('过期') || errorMsg.includes('expired') || errorMsg.includes('invalid') || errorMsg.includes('无效')) {
        message.error('授权码已过期，请重新点击飞书登录');
      } else {
        message.error(errorMsg);
      }
      // 清除URL中的code参数（失败时也要清除，避免重复使用）
      window.history.replaceState({}, '', window.location.pathname);
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || '飞书登录失败';
    
    // 检查是否是授权码过期或网络错误
    if (errorMessage.includes('过期') || errorMessage.includes('expired') || errorMessage.includes('invalid') || errorMessage.includes('无效')) {
      message.error('授权码已过期，请重新点击飞书登录');
    } else if (errorMessage.includes('网络') || errorMessage.includes('timeout') || errorMessage.includes('网络连接异常')) {
      message.error('网络连接异常，请稍后重试');
    } else {
      message.error(errorMessage);
    }
    
    // 清除URL中的code参数（失败时也要清除，避免重复使用）
    window.history.replaceState({}, '', window.location.pathname);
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

