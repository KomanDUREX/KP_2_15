<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { readBoard, enqueue, dismiss } from '../services/boardDb.js';
import { syncBoard } from '../services/syncBoard.js';
import { getToken } from '../services/secureApi.js';

const props = defineProps({ owner: { type: String, required: true } });
const emit = defineEmits(['confirmed']);
const columns = [{ value: 'todo', title: 'Нові' }, { value: 'in_progress', title: 'У роботі' }, { value: 'done', title: 'Виконано' }];
const label = value => columns.find(c => c.value === value)?.title ?? value;
const cards = ref([]), pending = ref([]), online = ref(navigator.onLine);
const syncing = ref(false), error = ref(''), ready = ref(false);
let disposed = false;
const issues = computed(() => pending.value.filter(e => e.issue));
const edits = computed(() => new Map(pending.value.map(e => [e.taskId, e])));
const visible = computed(() => cards.value.map(card => {
  const edit = edits.value.get(card.id);
  return { ...card, status: edit && !edit.issue ? edit.status : card.status };
}));
async function refresh() {
  const data = await readBoard(props.owner);
  if (disposed) return;
  cards.value = data.cards; pending.value = data.pending; ready.value = true;
}
async function sync() {
  if (disposed || syncing.value || !navigator.onLine || !getToken()) return;
  syncing.value = true; error.value = '';
  try {
    await syncBoard(props.owner, getToken());
    await refresh();
    if (!disposed) emit('confirmed');
  } catch(e) {
    if (!disposed) error.value = e.message;
  } finally { syncing.value = false; }
}
async function choose(card, status) {
  if (edits.value.has(card.id) || card.status === status) return;
  try {
    await enqueue(props.owner, card, status);
    await refresh();
    if (navigator.onLine) await sync();
  } catch(e) { error.value = 'Не вдалося записати зміну: ' + e.message; await refresh(); }
}
async function accept(edit) {
  await dismiss(props.owner, edit);
  await refresh();
  await sync();
}
function networkChanged() {
  online.value = navigator.onLine;
  if (online.value) sync();
}
function focusChanged() { if (navigator.onLine) sync(); }
onMounted(async () => {
  window.addEventListener('online', networkChanged);
  window.addEventListener('offline', networkChanged);
  window.addEventListener('focus', focusChanged);
  await refresh(); await sync();
});
onUnmounted(() => {
  disposed = true;
  window.removeEventListener('online', networkChanged);
  window.removeEventListener('offline', networkChanged);
  window.removeEventListener('focus', focusChanged);
});
</script>
<template>
  <section class="tf3-section kanban">
    <div class="tf3-section-heading">
      <div><div class="tf3-eyebrow">KANBAN BOARD</div><h2>Дошка завдань</h2></div>
      <button class="tf5-btn" :disabled="syncing || !online" @click="sync">{{ syncing ? 'Синхронізація...' : 'Синхронізувати' }}</button>
    </div>
    <div class="tf6-project-list">
      <span class="tf6-project-pill">{{ online ? 'Онлайн' : 'Офлайн' }}</span>
      <span class="tf6-project-pill">Черга: <strong>{{ pending.length }}</strong></span>
    </div>
    <p v-if="error" class="tf5-error" role="alert">{{ error }}</p>
    <div v-for="edit in issues" :key="edit.opId" class="tf5-panel conflict" role="alert">
      <strong>{{ edit.title }}</strong><p>{{ edit.issue }}</p><p>Ваш вибір: {{ label(edit.status) }}</p>
      <button class="tf5-btn" @click="accept(edit)">{{ edit.issue.includes('недоступне') ? 'Прибрати намір' : 'Прийняти стан сервера' }}</button>
    </div>
    <div v-if="ready" class="board-grid">
      <section v-for="col in columns" :key="col.value" class="tf5-panel column">
        <h3>{{ col.title }} <span class="tf3-counter">{{ visible.filter(c => c.status === col.value).length }}</span></h3>
        <article v-for="card in visible.filter(c => c.status === col.value)" :key="card.id" class="tf5-panel board-card">
          <strong>{{ card.title }}</strong>
          <small>ID: {{ card.id }} · Версія: {{ card.status_version }}</small>
          <span v-if="edits.has(card.id)" class="pending-mark">{{ edits.get(card.id).issue ? 'Конфлікт' : 'Очікує' }}</span>
          <label>Статус<select :value="card.status" :disabled="edits.has(card.id)" @change="choose(card, $event.target.value)">
            <option v-for="c in columns" :key="c.value" :value="c.value">{{ c.title }}</option>
          </select></label>
        </article>
        <p v-if="!visible.some(c => c.status === col.value)" class="tf3-empty">Немає завдань</p>
      </section>
    </div>
  </section>
</template>
<style scoped>
.board-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin-top:12px; }
.column { min-width:0; margin:0; padding:12px; }
.column h3 { display:flex; align-items:center; justify-content:space-between; margin:0 0 12px; }
.board-card { margin:8px 0; padding:12px; display:flex; flex-direction:column; gap:8px; }
.board-card small { color:#adbed3; }
.board-card label { display:grid; gap:5px; }
.board-card select { background:#142237; color:#e5edf5; border:1px solid #344b66; border-radius:8px; padding:8px; width:100%; }
.pending-mark { font-weight:bold; color:#f1c36a; }
.conflict { border-color:#f1c36a; margin-top:10px; }
@media(max-width:740px){.board-grid{grid-template-columns:1fr}}
</style>
