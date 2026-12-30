import { defineStore } from 'pinia';
import { register, login, logout, getCurrentUser, getToken, clearToken } from '../services/secureApi.js';
export const useAuthStore = defineStore('auth', {
  state: () => ({ user: null, loading: false, initialized: false, error: '', notice: '', retrySession: false }),
  getters: { isAuthenticated: state => Boolean(state.user) },
  actions: {
    expire() { this.retrySession = false; clearToken(); this.user = null; this.notice = 'Сесія завершилася. Увійдіть повторно.'; },
    async restoreSession() {
      this.loading = true;
      try { this.error = ""; if (getToken()) this.user = await getCurrentUser(); this.retrySession = false; }
      catch (e) { if (e.status === 401) this.expire(); else { this.user = null; this.retrySession = true; this.error = 'Не вдалося перевірити сесію. Повторіть після відновлення мережі.'; }; }
      finally { this.initialized = true; this.loading = false; }
    },
    async authenticate(mode, email, password) {
      this.loading = true; this.error = '';
      try { this.user = await (mode === 'register' ? register : login)(email, password); this.notice = ''; }
      catch (e) { this.error = e.message; throw e; }
      finally { this.loading = false; this.initialized = true; }
    },
    async signOut() {
      try { await logout(); }
      catch (e) { if (e.status !== 401) throw new Error('Сервер не підтвердив вихід. Повторіть після відновлення зв’язку.'); }
      clearToken(); this.user = null; this.notice = 'Ви вийшли з акаунта.';
    },
  },
});
