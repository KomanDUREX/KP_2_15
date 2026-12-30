<script setup>
import { ref, computed, onMounted, nextTick } from 'vue';
import TaskCard from '../components/TaskCard.vue';
import KanbanPage from './KanbanPage.vue';
import * as api from '../services/secureApi.js';
import { useAuthStore } from '../stores/auth.js';
const auth = useAuthStore();
const kind = ref('tasks'), rows = ref([]), projects = ref([]);
const editing = ref(null), title = ref(''), description = ref('');
const status = ref('todo'), priority = ref('medium'), projectId = ref(null);
const busy = ref(false), error = ref('');
const tab = ref('home'), showForm = ref(false), formAnchor = ref(null);
const taskRows = ref([]);
const completed = computed(() => taskRows.value.filter(t => t.status === 'done').length);
const inProgress = computed(() => taskRows.value.filter(t => t.status === 'in_progress').length);
const rank = { high: 3, medium: 2, low: 1 };
const active = computed(() => taskRows.value.filter(t => t.status !== 'done').sort((a,b) => rank[b.priority] - rank[a.priority] || b.id - a.id).slice(0, 3));
const displayTask = row => ({ ...row, status: row.status === 'in_progress' ? 'progress' : row.status, dueDate: row.due_date ?? row.dueDate ?? null });
const projectName = row => projects.value.find(p => p.id === row.project_id)?.name ?? 'Без проєкту';
function openTab(value) {
  tab.value = value;
  kind.value = value === 'projects' ? 'projects' : 'tasks';
  reset(); showForm.value = false;
  return run(load);
}
async function openForm(row) {
  if (row) edit(row); else reset();
  showForm.value = true;
  await nextTick();
  formAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function changeTask(id, key, value) {
  return run(async () => {
    const row = taskRows.value.find(t => t.id === id);
    if (!row) return;
    await api.updateTask(id, {
      title: row.title, description: row.description ?? '', status: row.status,
      priority: row.priority, project_id: row.project_id ?? null,
      [key]: value === 'progress' ? 'in_progress' : value,
    });
    await load();
  });
}
function reset() {
  editing.value = null; title.value = ''; description.value = '';
  status.value = 'todo'; priority.value = 'medium'; projectId.value = null;
}
async function load() {
  projects.value = await api.getProjects();
  taskRows.value = await api.getTasks();
  rows.value = kind.value === 'projects' ? projects.value : taskRows.value;
}
async function run(action) {
  if (busy.value) return;
  busy.value = true; error.value = '';
  try { await action(); } catch (e) { error.value = e.message; }
  finally { busy.value = false; }
}
function edit(row) {
  editing.value = row.id; title.value = row.title ?? row.name;
  description.value = row.description ?? ''; status.value = row.status ?? 'todo';
  priority.value = row.priority ?? 'medium'; projectId.value = row.project_id ?? null;
}
function save() { return run(async () => {
  if (kind.value === 'projects') {
    if (editing.value === null) await api.createProject(title.value);
    else await api.updateProject(editing.value, title.value);
  } else {
    const data = { title: title.value, description: description.value, status: status.value, priority: priority.value, project_id: projectId.value };
    if (editing.value === null) await api.createTask(data);
    else await api.updateTask(editing.value, data);
  }
  reset(); showForm.value = false; await load();
}); }
function remove(id) { return run(async () => {
  if (kind.value === 'projects') await api.deleteProject(id);
  else await api.deleteTask(id);
  reset(); showForm.value = false; await load();
}); }
onMounted(() => run(load));
</script>
<template>
  <div class="tf3-container">
    <section class="tf3-hero">
      <div class="tf3-eyebrow">TASKFLOW / {{ tab === 'home' ? 'DASHBOARD' : tab === 'about' ? 'ABOUT' : 'TASK MANAGER' }}</div>
      <div class="account">
        <h1>{{ tab === 'home' ? 'Панель керування' : tab === 'projects' ? 'Мої проєкти' : tab === 'about' ? 'Про TaskFlow' : 'Керування завданнями і проєктами' }}</h1>
        <button class="tf5-btn" :disabled="busy" @click="run(() => auth.signOut())">Вийти</button>
      </div>
      <p>{{ auth.user.email }}</p>
      <p>Приватний робочий простір. Дані з Cloudflare D1 доступні тільки власнику.</p>
      <div v-if="tab === 'tasks' || tab === 'projects'" class="tf5-actions tf5-new">
        <button type="button" class="tf5-btn tf5-btn--primary" :disabled="busy" @click="openForm()">{{ tab === 'tasks' ? '+ Додати завдання' : '+ Створити проєкт' }}</button>
        <button type="button" class="tf5-btn" :disabled="busy" @click="run(load)">Оновити список</button>
      </div>
    </section>
    <p v-if="error" class="tf5-error" role="alert">{{ error }}</p>
    <template v-if="tab === 'home'">
      <section class="tf3-stat-grid">
        <div class="tf3-stat"><span class="tf3-stat-label">Усього завдань</span><strong>{{ taskRows.length }}</strong></div>
        <div class="tf3-stat"><span class="tf3-stat-label">У роботі</span><strong>{{ inProgress }}</strong></div>
        <div class="tf3-stat"><span class="tf3-stat-label">Виконано</span><strong>{{ completed }}</strong></div>
      </section>
      <KanbanPage :owner="auth.user.id" @confirmed="run(load)" />
      <section class="tf3-section">
        <div class="tf3-section-heading"><div><div class="tf3-eyebrow">PRIORITY TASKS</div><h2>Актуальні завдання</h2></div><button class="tf5-btn" @click="openTab('tasks')">Переглянути всі</button></div>
        <div v-if="active.length" class="tf3-task-grid"><TaskCard v-for="row in active" :key="row.id" :task="displayTask(row)" :project-title="projectName(row)" :show-management-actions="false" @status-change="changeTask(row.id, 'status', $event.status)" @priority-change="changeTask(row.id, 'priority', $event.priority)" /></div>
        <div v-else class="tf3-empty">Немає активних завдань.</div>
      </section>
    </template>
    <template v-else-if="tab === 'tasks' || tab === 'projects'">
      <section v-if="tab === 'tasks'" class="tf5-panel">
        <div class="tf3-section-heading"><h2>Мої проєкти</h2><button class="tf5-btn" @click="openTab('projects')">Керувати проєктами</button></div>
        <div class="tf6-project-list"><span v-for="p in projects" :key="p.id" class="tf6-project-pill">{{ p.name }} <strong>{{ taskRows.filter(t => t.project_id === p.id).length }}</strong></span><span v-if="!projects.length">Немає проєктів</span></div>
      </section>
      <div v-if="showForm" ref="formAnchor" class="tf5-panel">
        <h2>{{ editing === null ? (tab === 'tasks' ? 'Нове завдання' : 'Новий проєкт') : 'Редагування' }}</h2>
        <form class="tf5-form" @submit.prevent="save">
          <label>Назва<input v-model="title" required :maxlength="kind === 'projects' ? 120 : 160" /></label>
          <template v-if="kind === 'tasks'">
            <label>Опис<textarea v-model="description" maxlength="2000"></textarea></label>
            <div class="tf5-form-grid">
              <label>Статус<select v-model="status"><option value="todo">Нове</option><option value="in_progress">У роботі</option><option value="done">Виконано</option></select></label>
              <label>Пріоритет<select v-model="priority"><option value="low">Низький</option><option value="medium">Середній</option><option value="high">Високий</option></select></label>
              <label>Проєкт<select v-model="projectId"><option :value="null">Без проєкту</option><option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option></select></label>
            </div>
          </template>
          <div class="tf5-actions"><button class="tf5-btn tf5-btn--primary" type="submit" :disabled="busy">{{ editing === null ? 'Створити' : 'Зберегти' }}</button><button class="tf5-btn" type="button" @click="reset(); showForm = false">Скасувати</button></div>
        </form>
      </div>
      <section class="tf3-section">
        <div class="tf3-section-heading"><div><div class="tf3-eyebrow">{{ tab === 'tasks' ? 'TASK LIST' : 'PROJECT LIST' }}</div><h2>{{ tab === 'tasks' ? 'Список завдань' : 'Список проєктів' }}</h2></div><div class="tf3-counter">Показано: {{ rows.length }}</div></div>
        <div v-if="!rows.length && !busy" class="tf3-empty">Немає записів</div>
        <div v-else-if="tab === 'tasks'" class="tf3-task-grid"><TaskCard v-for="row in rows" :key="row.id" :task="displayTask(row)" :project-title="projectName(row)" @edit="openForm(row)" @delete="remove(row.id)" @status-change="changeTask(row.id, 'status', $event.status)" @priority-change="changeTask(row.id, 'priority', $event.priority)" /></div>
        <div v-else class="tf3-task-grid"><section v-for="row in rows" :key="row.id" class="tf5-panel"><h2>{{ row.name }}</h2><div class="tf5-actions"><button class="tf5-btn" @click="openForm(row)">Редагувати</button><button class="tf5-btn tf5-danger" @click="remove(row.id)">Видалити</button></div></section></div>
      </section>
    </template>
    <section v-else class="tf5-panel"><h2>TaskFlow</h2><p>Прогресивний вебзастосунок для організації завдань.</p><div class="tf6-project-list"><span class="tf6-project-pill" v-for="tech in ['Vue 3','Framework7','Vite','PWA','Cloudflare D1']" :key="tech">{{ tech }}</span></div></section>
  </div>
  <f7-toolbar bottom tabbar class="app-tabbar">
    <f7-link v-for="item in [{id:'home',label:'Головна',icon:'house_fill'},{id:'tasks',label:'Завдання',icon:'square_list_fill'},{id:'projects',label:'Проєкти',icon:'folder_fill'},{id:'about',label:'Про застосунок',icon:'info_circle_fill'}]" :key="item.id" :class="{'app-link-active': tab === item.id}" @click="openTab(item.id)"><f7-icon :f7="item.icon" /><span class="app-tab-label">{{ item.label }}</span></f7-link>
  </f7-toolbar>
</template>
<style scoped>
.account { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.account h1 { overflow-wrap:anywhere; }
.tf5-btn { width:auto; flex-shrink:0; }
.app-tabbar { position:fixed; left:0; right:0; bottom:0; z-index:10; }
.app-tabbar { --f7-toolbar-bg-color:#142237; --taskflow-primary:#58c7ef; }
.app-tabbar :deep(.toolbar-inner) { left:50%; transform:translateX(-50%); width:100%; }
.tf3-task-grid :deep(.tf3-action) { width:auto; }
.app-tabbar .link { color:#adbed3; }
.app-tabbar .app-link-active { color:#58c7ef; }
</style>
