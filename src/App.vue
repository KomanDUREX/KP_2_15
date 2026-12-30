<script setup>
import { onMounted, onUnmounted } from 'vue';
import { useAuthStore } from './stores/auth.js';
import AuthPage from './pages/AuthPage.vue';
import SecureWorkspace from './pages/SecureWorkspace.vue';
import './css/task-components.css';
import './css/task-list.css';
const auth = useAuthStore();
const unauthorized = () => auth.expire();
onMounted(async () => {
  window.addEventListener('taskflow:unauthorized', unauthorized);
  await auth.restoreSession();
});
onUnmounted(() => window.removeEventListener('taskflow:unauthorized', unauthorized));
</script>
<template>
  <f7-app name="TaskFlow" theme="auto" dark><f7-view main><f7-page class="tf3-page"><f7-navbar title="TaskFlow" />
    <f7-block v-if="!auth.initialized">Перевірка сесії...</f7-block>
    <SecureWorkspace v-else-if="auth.isAuthenticated" :key="auth.user.id" />
    <div v-else-if="auth.retrySession" class="tf3-container">
      <section class="tf5-panel"><h2>Перевірка сесії</h2><p>{{ auth.error }}</p>
        <button class="tf5-btn tf5-btn--primary" :disabled="auth.loading" @click="auth.restoreSession()">Повторити</button>
      </section>
    </div>
    <AuthPage v-else />
  </f7-page></f7-view></f7-app>
</template>
