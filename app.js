'use strict';

// Ключи хранилищ
const STORAGE_LIST_KEY   = 'readingList';
const STORAGE_FILTER_KEY = 'readingListFilter';
const STORAGE_DRAFT_KEY  = 'readingListDraft';

// Состояние в памяти
let items = [];
let currentFilter = 'all';

// DOM
const form       = document.getElementById('add-form');
const titleInput = document.getElementById('title-input');
const filtersEl  = document.getElementById('filters');
const listEl     = document.getElementById('list');
const emptyEl    = document.getElementById('empty');
const warningEl  = document.getElementById('warning');

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Валидация одной записи: все поля нужных типов и значений
function isValidItem(obj) {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    typeof obj.id === 'string' && obj.id.length > 0 &&
    typeof obj.title === 'string' &&
    (obj.status === 'unread' || obj.status === 'read')
  );
}

// Валидация всего массива
function isValidList(data) {
  return Array.isArray(data) && data.every(isValidItem);
}

// Загрузка списка: { items, corrupted }
function loadList() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_LIST_KEY);
  } catch (e) {
    console.warn('localStorage недоступен при чтении:', e);
    return { items: [], corrupted: true };
  }

  if (raw === null) return { items: [], corrupted: false };

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    console.warn('JSON повреждён:', e);
    return { items: [], corrupted: true };
  }

  if (!isValidList(parsed)) {
    console.warn('Структура списка некорректна:', parsed);
    return { items: [], corrupted: true };
  }

  return { items: parsed, corrupted: false };
}

// Сохранение списка; при ошибке — предупреждение, работа продолжается
function saveList() {
  try {
    localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(items));
    return true;
  } catch (e) {
    console.warn('Не удалось сохранить список:', e);
    showWarning('Не удалось сохранить список — данные остаются в памяти до перезагрузки.');
    return false;
  }
}

// Загрузка выбранного фильтра
function loadFilter() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_FILTER_KEY);
  } catch (e) {
    return 'all';
  }
  return (raw === 'unread' || raw === 'read') ? raw : 'all';
}

function saveFilter() {
  try {
    localStorage.setItem(STORAGE_FILTER_KEY, currentFilter);
  } catch (e) {
    console.warn('Не удалось сохранить фильтр:', e);
  }
}

// Черновик в sessionStorage
function loadDraft() {
  try {
    return sessionStorage.getItem(STORAGE_DRAFT_KEY) || '';
  } catch (e) {
    return '';
  }
}

function saveDraft(value) {
  try {
    if (value === '') {
      sessionStorage.removeItem(STORAGE_DRAFT_KEY);
    } else {
      sessionStorage.setItem(STORAGE_DRAFT_KEY, value);
    }
  } catch (e) {
    console.warn('Не удалось сохранить черновик:', e);
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(STORAGE_DRAFT_KEY);
  } catch (e) {
    console.warn('Не удалось удалить черновик:', e);
  }
}

function showWarning(message) {
  warningEl.textContent = message;
  warningEl.classList.remove('hidden');
}

function hideWarning() {
  warningEl.textContent = '';
  warningEl.classList.add('hidden');
}

// Отфильтрованный срез массива — исходный items не меняется
function getVisibleItems() {
  if (currentFilter === 'all') return items;
  return items.filter((item) => item.status === currentFilter);
}

// Перерисовка списка по данным массива
function render() {
  const visible = getVisibleItems();

  listEl.textContent = '';

  visible.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'item' + (item.status === 'read' ? ' done' : '');
    li.dataset.id = item.id;

    // Название выводим через textContent — безопасно
    const titleSpan = document.createElement('span');
    titleSpan.className = 'item-title';
    titleSpan.textContent = item.title;

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'item-btn toggle';
    toggleBtn.textContent = item.status === 'read' ? 'Вернуть' : 'Прочитано';
    toggleBtn.addEventListener('click', () => toggleStatus(item.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'item-btn delete';
    deleteBtn.textContent = 'Удалить';
    deleteBtn.addEventListener('click', () => removeItem(item.id));

    li.append(titleSpan, toggleBtn, deleteBtn);
    listEl.appendChild(li);
  });

  emptyEl.classList.toggle('hidden', visible.length > 0);

  filtersEl.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === currentFilter);
  });
}

// Добавление записи; пустой ввод отклоняется
function addItem(rawTitle) {
  const title = rawTitle.trim();

  if (title === '') {
    titleInput.classList.add('error');
    titleInput.focus();
    setTimeout(() => titleInput.classList.remove('error'), 400);
    return false;
  }

  items.push({
    id: generateId(),
    title: title,
    status: 'unread',
  });

  saveList();
  render();
  return true;
}

function toggleStatus(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;

  item.status = item.status === 'read' ? 'unread' : 'read';
  saveList();
  render();
}

function removeItem(id) {
  items = items.filter((i) => i.id !== id);
  saveList();
  render();
}

form.addEventListener('submit', (e) => {
  e.preventDefault();

  if (addItem(titleInput.value)) {
    titleInput.value = '';
    clearDraft();
    titleInput.focus();
  }
});

// Сохраняем незавершённый ввод при каждом изменении
titleInput.addEventListener('input', () => {
  saveDraft(titleInput.value);
});

filtersEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;

  currentFilter = btn.dataset.filter;
  saveFilter();
  render();
});

// Инициализация: список, фильтр, черновик
(function init() {
  const { items: loadedItems, corrupted } = loadList();
  items = loadedItems;

  if (corrupted) {
    showWarning(
      'Сохранённый список повреждён и был сброшен. Можно продолжать работу — новые записи сохранятся.'
    );
  }

  currentFilter = loadFilter();

  const draft = loadDraft();
  if (draft) titleInput.value = draft;

  render();
})();