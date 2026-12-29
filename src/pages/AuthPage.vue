<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../stores/auth.js';
const auth = useAuthStore();
const mode = ref('login'), email = ref(''), password = ref('');
async function submit() {
  try { await auth.authenticate(mode.value, email.value, password.value); }
  catch { /* повідомлення у сховищі */ }
  finally { password.value = ''; }
}
</script>
<template>
  <div class="tf3-container">
    <section class="tf3-hero">
      <div class="tf3-eyebrow">TASKFLOW / ACCOUNT</div>
      <h1>{{ mode === 'login' ? 'Вхід' : 'Реєстрація' }}</h1>
      <p>Увійдіть у свій робочий простір для керування завданнями й проєктами.</p>
    </section>
    <section class="tf5-panel auth-panel">
      <p v-if="auth.notice" class="tf5-feedback" role="status">{{ auth.notice }}</p>
      <form class="tf5-form" @submit.prevent="submit">
        <label>Email<input v-model="email" type="email" autocomplete="email" required maxlength="254" /></label>
        <label>Пароль<input v-model="password" type="password" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" required minlength="12" maxlength="128" /></label>
        <p v-if="auth.error" class="tf5-error" role="alert">{{ auth.error }}</p>
        <div class="tf5-actions">
          <button class="tf5-btn tf5-btn--primary" type="submit" :disabled="auth.loading">{{ auth.loading ? 'Зачекайте...' : mode === 'login' ? 'Увійти' : 'Створити акаунт' }}</button>
          <button class="tf5-btn" type="button" :disabled="auth.loading" @click="mode = mode === 'login' ? 'register' : 'login'; auth.error = ''">{{ mode === 'login' ? 'Реєстрація' : 'Вже маю акаунт' }}</button>
        </div>
      </form>
    </section>
  </div>
</template>
<style scoped>
.auth-panel { max-width: 540px; }
</style>
