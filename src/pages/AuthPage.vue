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
  <f7-block-title>{{ mode === 'login' ? 'Вхід' : 'Реєстрація' }}</f7-block-title>
  <f7-block strong>
    <p v-if="auth.notice" role="status">{{ auth.notice }}</p>
    <form @submit.prevent="submit">
      <p><label>Email<input v-model="email" type="email" autocomplete="email" required maxlength="254" /></label></p>
      <p><label>Пароль<input v-model="password" type="password" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" required minlength="12" maxlength="128" /></label></p>
      <p v-if="auth.error" role="alert">{{ auth.error }}</p>
      <button class="button button-fill" type="submit" :disabled="auth.loading">{{ auth.loading ? 'Зачекайте...' : mode === 'login' ? 'Увійти' : 'Створити акаунт' }}</button>
    </form>
    <f7-button :disabled="auth.loading" @click="mode = mode === 'login' ? 'register' : 'login'; auth.error = ''">{{ mode === 'login' ? 'Реєстрація' : 'Вже маю акаунт' }}</f7-button>
  </f7-block>
</template>
<style scoped>
input {display:block;width:100%;border:1px solid #999;padding:10px;border-radius:6px;box-sizing:border-box;}
</style>
