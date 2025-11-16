import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/authStore';
import FunctionView from '../views/FunctionView.vue';
import LoginView from '../views/LoginView.vue';
import ConfigView from '../views/ConfigView.vue';

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
    meta: { requiresAuth: false },
  },
  {
    path: '/',
    name: 'Home',
    component: FunctionView,
    meta: { requiresAuth: true },
  },
  {
    path: '/config',
    name: 'Config',
    component: ConfigView,
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// 路由守卫
router.beforeEach((to, _from, next) => {
  const authStore = useAuthStore();
  const isAuthenticated = !!authStore.token;
  
  if (to.meta.requiresAuth) {
    // 需要登录的页面
    if (isAuthenticated) {
      next();
    } else {
      next('/login');
    }
  } else {
    // 登录页面
    if (to.path === '/login' && isAuthenticated) {
      // 如果已登录，跳转到首页
      next('/');
    } else {
      next();
    }
  }
});

export default router;

