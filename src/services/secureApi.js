
const API_BASE = '/api';
const TOKEN_KEY = 'taskflow_auth_token';

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError('Некоректний токен авторизації.');
  }

  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY);
}

export function isAuthenticated() {
  return Boolean(getToken());
}

async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    authenticated = true, token: expectedToken,
  } = options;

  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json; charset=utf-8';
  }

  if (authenticated) {
    const token = expectedToken ?? getToken();
    if (expectedToken && getToken() !== expectedToken) throw new ApiError('Сесію змінено.', 401);

    if (!token) {
      throw new ApiError('Необхідно увійти в систему.', 401);
    }

    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(
      'Не вдалося підключитися до сервера. Перевірте з’єднання.'
    );
  }

  let data = null;

  try {
    data = await response.json();
  } catch {
    throw new ApiError(
      'Сервер повернув некоректну відповідь.',
      response.status
    );
  }

  if (!response.ok) {
    if (response.status === 401 && authenticated && (!expectedToken || getToken() === expectedToken)) {
      clearToken();
      window.dispatchEvent(new Event('taskflow:unauthorized'));
    }

    throw new ApiError(
      data?.error || `Помилка сервера: ${response.status}`,
      response.status
    );
  }

  return data;
}

// Реєстрація користувача
export async function register(email, password) {
  const result = await apiRequest('/auth/register', {
    method: 'POST',
    authenticated: false,
    body: { email, password },
  });

  setToken(result.token);
  return result.user;
}

// Вхід у систему
export async function login(email, password) {
  const result = await apiRequest('/auth/login', {
    method: 'POST',
    authenticated: false,
    body: { email, password },
  });

  setToken(result.token);
  return result.user;
}

// Перевірка поточної сесії
export function getCurrentUser() {
  return apiRequest('/auth/me');
}

// Вихід із системи
export async function logout() {
  if (getToken()) await apiRequest('/auth/logout', { method: 'POST' });
  clearToken();
}
export function getProjects() {
  return apiRequest('/projects');
}

// Створення проєкту
export function createProject(name) {
  return apiRequest('/projects', {
    method: 'POST',
    body: { name },
  });
}

// Оновлення проєкту
export function updateProject(id, name) {
  return apiRequest(`/projects/${id}`, {
    method: 'PUT',
    body: { name },
  });
}

// Видалення проєкту
export function deleteProject(id) {
  return apiRequest(`/projects/${id}`, {
    method: 'DELETE',
  });
}

// Отримання завдань
export function getTasks() {
  return apiRequest('/tasks');
}

// Отримання одного завдання
export function getTask(id) {
  return apiRequest(`/tasks/${id}`);
}

// Створення завдання
export function createTask(task) {
  return apiRequest('/tasks', {
    method: 'POST',
    body: task,
  });
}

// Оновлення завдання
export function updateTask(id, task) {
  return apiRequest(`/tasks/${id}`, {
    method: 'PUT',
    body: task,
  });
}

// Видалення завдання
export function deleteTask(id) {
  return apiRequest(`/tasks/${id}`, {
    method: 'DELETE',
  });
}

export function api(path, method, body, token) {
  return apiRequest(path, { method, body, token });
}