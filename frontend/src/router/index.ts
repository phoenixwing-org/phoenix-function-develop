import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/authStore';
import HomeView from '../views/HomeView.vue';
import LoginView from '../views/LoginView.vue';
import PMSView from '../views/PMSView.vue';
import PendingApprovalView from '../views/PendingApprovalView.vue';

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
    meta: { requiresAuth: false },
  },
  {
    path: '/pending-approval',
    name: 'PendingApproval',
    component: PendingApprovalView,
    meta: { requiresAuth: true },
  },
  {
    path: '/',
    name: 'Home',
    component: HomeView,
    meta: { requiresAuth: true },
  },
  {
    path: '/pms',
    name: 'PMS',
    component: PMSView,
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// 将router暴露到全局，供authStore使用
if (typeof window !== 'undefined') {
  (window as any).__ROUTER__ = router;
}

// 路由守卫
router.beforeEach(async (to, _from, next) => {
  try {
    // 确保路径不为空
    const targetPath = to.path || '/';
    console.log(`[路由守卫] 导航到: ${targetPath}`, { from: _from?.path || '/', requiresAuth: to.meta?.requiresAuth })
    
    const authStore = useAuthStore();
    
    // 检查token是否过期
    if (authStore.token) {
      const isExpired = (authStore as any).checkAndHandleTokenExpired();
      if (isExpired) {
        console.log(`[路由守卫] Token已过期，重定向到登录页`)
        // 如果不在登录页，跳转到登录页
        if (to.path !== '/login') {
          next('/login');
          return;
        }
      }
    }
    
    const isAuthenticated = !!authStore.token && !(authStore as any).isTokenExpired();
    
    console.log(`[路由守卫] 认证状态: ${isAuthenticated ? '已登录' : '未登录'}`)
    
    if (to.meta.requiresAuth) {
      // 需要登录的页面
      if (isAuthenticated) {
        // 如果权限列表为空，尝试从后端获取
        if (authStore.permissions.length === 0 && authStore.user) {
          console.log(`[路由守卫] 权限列表为空，从后端获取权限`)
          await (authStore as any).fetchPermissions();
        }
        
        const userStatus = (authStore as any).userStatus;
        
        // 如果是待审批用户，重定向到待审批页面
        if (userStatus === 'pending' && targetPath !== '/pending-approval') {
          console.log(`[路由守卫] 待审批用户，重定向到待审批页面`)
          next('/pending-approval');
          return;
        }
        
        // 如果已激活用户访问待审批页面，重定向到首页
        if (userStatus === 'active' && targetPath === '/pending-approval') {
          console.log(`[路由守卫] 已激活用户，重定向到首页`)
          next('/');
          return;
        }
        
        console.log(`[路由守卫] 允许访问: ${targetPath}`)
        next();
      } else {
        console.log(`[路由守卫] 未登录，重定向到登录页`)
        next('/login');
      }
    } else {
      // 登录页面
      if (to.path === '/login' && isAuthenticated) {
        // 如果已登录，跳转到首页
        console.log(`[路由守卫] 已登录，重定向到首页`)
        next('/');
      } else {
        console.log(`[路由守卫] 允许访问: ${to.path}`)
        next();
      }
    }
  } catch (error) {
    console.error('[路由守卫] 错误:', error)
    // 如果路由守卫出错，至少允许访问登录页
    if (to.path === '/login') {
      next();
    } else {
      next('/login');
    }
  }
});

export default router;

