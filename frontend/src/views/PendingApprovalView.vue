<template>
  <div class="pending-approval-container">
    <el-card class="info-card">
      <template #header>
        <div class="card-header">
          <h2>账号待审批</h2>
        </div>
      </template>
      
      <div class="content">
        <el-result
          icon="warning"
          title="您的账号正在等待管理员审批"
          sub-title="请耐心等待，审批通过后即可使用系统"
        >
          <template #extra>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="用户名">
                {{ authStore.user?.username || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="真实姓名">
                {{ authStore.user?.realName || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="当前状态">
                <el-tag type="warning">待审批</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="角色">
                <el-tag type="info">待审批</el-tag>
              </el-descriptions-item>
            </el-descriptions>
            
            <div class="actions">
              <el-button type="primary" @click="handleLogout">退出登录</el-button>
            </div>
          </template>
        </el-result>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/authStore';
import { message } from '../utils/message';

const router = useRouter();
const authStore = useAuthStore();

const handleLogout = () => {
  authStore.logout();
  message.success('已退出登录');
  router.push('/login');
};
</script>

<style scoped>
.pending-approval-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.info-card {
  width: 100%;
  max-width: 600px;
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

.content {
  padding: 20px 0;
}

.actions {
  margin-top: 30px;
  text-align: center;
}
</style>

