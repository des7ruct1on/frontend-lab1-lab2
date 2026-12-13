const types = { note: 'Заметка', counter: 'Счётчик', tasks: 'Список задач', chart: 'График' };
const key = 'lab2.dashboard';
const blank = () => ({ version: 1, dark: false, widgets: [] });
const hasText = s => typeof s === 'string' && s.trim().length > 0;
const validValues = a => Array.isArray(a) && a.length > 0 && a.length <= 12 && a.every(Number.isFinite);

function validWidget(w) {
  if (!w || !hasText(w.id) || !hasText(w.title) || typeof w.collapsed !== 'boolean') return false;
  switch (w.type) {
    case 'note': return typeof w.text === 'string';
    case 'counter': return Number.isFinite(w.value) && Number.isFinite(w.step) && w.step > 0;
    case 'tasks': return Array.isArray(w.items) && w.items.every(t =>
      t && hasText(t.text) && typeof t.done === 'boolean');
    case 'chart': return w.values === null || validValues(w.values);
    default: return false;
  }
}

function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data?.version === 1 && typeof data.dark === 'boolean' &&
        Array.isArray(data.widgets) && data.widgets.every(validWidget) &&
        new Set(data.widgets.map(w => w.id)).size === data.widgets.length) return data;
  } catch (error) {
    console.warn('Не удалось прочитать дашборд', error);
  }
  return blank();
}

const state = restore();
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    toast('Не удалось сохранить данные в браузере');
  }
}

function makeWidget(type, title) {
  const defaults = {
    note: { text: '' }, counter: { value: 0, step: 1 },
    tasks: { items: [] }, chart: { values: null }
  };
  return { id: crypto.randomUUID(), title, type, collapsed: false, ...defaults[type] };
}
