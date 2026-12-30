# TaskFlow — КП 2-15
Продовження КП 2-14: Kanban, офлайн-черга IndexedDB та синхронізація статусу з D1. Початкові кольори, компоненти й список завдань попередніх КП збережено. Облікові записи та приватні дані не зберігаються в Git.

## Запуск
- Встановити залежності: npm ci.
- Зібрати клієнт: npm run build.
- У сусідньому каталозі server встановити залежності, застосувати локальні міграції: npx wrangler d1 migrations apply DB --local.
- Запустити Worker: npm run local. Відкрити http://127.0.0.1:8787.
- Реліз: https://taskflow-novikov-2-15.novikov-vlad09743.workers.dev

API: https://github.com/KomanDUREX/KP_2_15_API
