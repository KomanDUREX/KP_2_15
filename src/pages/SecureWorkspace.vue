<script setup>
import { ref, onMounted } from 'vue';
import * as api from '../services/secureApi.js';
import { useAuthStore } from '../stores/auth.js';
const auth = useAuthStore();
const kind = ref('tasks'), rows = ref([]), projects = ref([]);
const editing = ref(null), title = ref(''), description = ref('');
const status = ref('todo'), priority = ref('medium'), projectId = ref(null);
const busy = ref(false), error = ref('');
function reset() {
  editing.value = null; title.value = ''; description.value = '';
  status.value = 'todo'; priority.value = 'medium'; projectId.value = null;
}
async function load() {
  projects.value = await api.getProjects();
  rows.value = kind.value === 'projects' ? projects.value : await api.getTasks();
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
  reset(); await load();
}); }
function remove(id) { return run(async () => {
  if (kind.value === 'projects') await api.deleteProject(id);
  else await api.deleteTask(id);
  reset(); await load();
}); }
onMounted(() => run(load));
</script>
<template>
  <f7-block strong>
    <div class="account"><strong>{{ auth.user.email }}</strong><f7-button outline :disabled="busy" @click="run(() => auth.signOut())">Вийти</f7-button></div>
    <p>Приватний робочий простір. Дані з Cloudflare D1 доступні тільки власнику.</p>
    <label>Розділ<select v-model="kind" :disabled="busy" @change="reset(); run(load)"><option value="tasks">Завдання</option><option value="projects">Проєкти</option></select></label>
    <form @submit.prevent="save"><fieldset :disabled="busy">
      <p><label>Назва<input v-model="title" required :maxlength="kind === 'projects' ? 120 : 160" /></label></p>
      <template v-if="kind === 'tasks'">
        <p><label>Опис<textarea v-model="description" maxlength="2000"></textarea></label></p>
        <p><label>Статус<select v-model="status"><option value="todo">Нове</option><option value="in_progress">У процесі</option><option value="done">Виконано</option></select></label></p>
        <p><label>Пріоритет<select v-model="priority"><option value="low">Низький</option><option value="medium">Середній</option><option value="high">Високий</option></select></label></p>
        <p><label>Проєкт<select v-model="projectId"><option :value="null">Без проєкту</option><option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option></select></label></p>
      </template>
      <button class="button button-fill" type="submit">{{ editing === null ? 'Створити' : 'Зберегти' }}</button>
      <button class="button" type="button" @click="reset">Скасувати</button>
    </fieldset></form>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="!rows.length && !busy">Немає записів</p>
    <f7-button :disabled="busy" @click="run(load)">Оновити список</f7-button>
  </f7-block>
  <f7-list>
    <f7-list-item v-for="row in rows" :key="row.id" :title="row.title ?? row.name" :subtitle="kind === 'tasks' ? row.status + ' / ' + row.priority : undefined">
      <template #after><f7-button :disabled="busy" @click="edit(row)">Ред.</f7-button><f7-button :disabled="busy" @click="remove(row.id)">Вид.</f7-button></template>
    </f7-list-item>
  </f7-list>
</template>
<style scoped>
.account {display:flex;align-items:center;justify-content:space-between;gap:12px;}
fieldset {border:0;padding:0;margin:0;} input,textarea,select {display:block;width:100%;border:1px solid #999;padding:8px;border-radius:6px;box-sizing:border-box;}
</style>
