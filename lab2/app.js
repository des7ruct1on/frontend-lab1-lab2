const $ = selector => document.querySelector(selector);
const board = $('#board');
const dialog = $('dialog');
const fields = $('#fields');
let toastTimer;

function toast(message) {
  const box = $('#toast');
  clearTimeout(toastTimer);
  box.textContent = message;
  toastTimer = setTimeout(() => box.textContent = '', 3000);
}

function updateBoard() {
  const count = state.widgets.length;
  $('#count').textContent = count;
  $('#empty').hidden = count > 0;
  $('#reset').disabled = count === 0;
}

function applyTheme() {
  document.documentElement.classList.toggle('dark', state.dark);
  $('#theme').setAttribute('aria-pressed', String(state.dark));
  $('#theme').textContent = state.dark ? '☀ Светлая тема' : '☾ Тёмная тема';
  $('#theme').setAttribute('aria-label', 'Тёмная тема');
}

$('#theme').onclick = () => {
  state.dark = !state.dark;
  applyTheme();
  save();
};

function showModal(title, submit, action) {
  $('#heading').textContent = title;
  $('#submit').textContent = submit;
  $('#editor').onsubmit = event => {
    event.preventDefault();
    if (action() === false) return;
    dialog.close();
    updateBoard();
    save();
  };
  dialog.showModal();
  (fields.querySelector('input, select') || $('#cancel')).focus();
}

$('#close').onclick = $('#cancel').onclick = () => dialog.close();
dialog.onclick = event => {
  if (event.target === dialog) dialog.close();
};
// Нативный dialog обрабатывает Escape. Замыкаем Tab на элементах формы.
dialog.onkeydown = event => {
  if (event.key !== 'Tab') return;
  const focusable = dialog.querySelectorAll('button, input, textarea, select');
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
};

function field(label, tag, value) {
  const wrapper = el('label', '', label);
  const control = el(tag);
  control.value = value;
  control.oninput = () => control.setCustomValidity('');
  wrapper.append(control);
  fields.append(wrapper);
  return control;
}

function invalid(input, message) {
  input.setCustomValidity(message);
  input.reportValidity();
  return false;
}

function openEditor(w) {
  fields.replaceChildren();
  let select, text, data;
  if (!w) {
    select = field('Тип виджета', 'select', '');
    for (const [type, name] of Object.entries(types)) select.add(new Option(name, type));
  }
  const title = field('Заголовок', 'input', w?.title || '');
  title.required = true;
  title.maxLength = 90;
  function showExtra() {
    text?.parentElement.remove();
    text = null;
    const type = w?.type || select.value;
    if (type === 'note') text = field('Текст заметки', 'textarea', w?.text || '');
    if (type === 'chart' && w?.values) {
      data = field('От 1 до 12 чисел через запятую', 'input', w.values.join(', '));
    }
  }
  if (select) select.onchange = showExtra;
  showExtra();
  showModal(w ? 'Настройки виджета' : 'Добавить виджет', w ? 'Сохранить' : 'Добавить', () => {
    if (!title.value.trim()) return invalid(title, 'Введите заголовок');
    const item = w || makeWidget(select.value, title.value.trim());
    if (data) {
      const values = data.value.split(',').map(s => s.trim() ? Number(s) : NaN);
      if (!validValues(values)) return invalid(data, 'Пример ввода: 12, 4, 9.5, -2');
      item.values = values;
    }
    item.title = title.value.trim();
    if (text) item.text = text.value;
    if (w) {
      const old = board.children[state.widgets.indexOf(w)];
      if (w.type === 'chart' && !data) old.querySelector('h2').textContent = item.title;
      else old.replaceWith(cardFor(item));
    } else {
      state.widgets.push(item);
      board.append(cardFor(item));
    }
    toast(w ? 'Изменения сохранены' : 'Виджет добавлен');
  });
}

$('#add').onclick = $('#first').onclick = () => openEditor();
$('#reset').onclick = () => {
  fields.replaceChildren(el('p', '', 'Все виджеты и их данные будут удалены. Отменить это действие нельзя.'));
  showModal('Сбросить дашборд?', 'Сбросить', () => {
    state.widgets = [];
    board.replaceChildren();
    toast('Сброс выполнен');
  });
};

applyTheme();
board.append(...state.widgets.map(cardFor));
updateBoard();
