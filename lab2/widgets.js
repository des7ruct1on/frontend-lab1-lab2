function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(text, label, action, className = 'icon') {
  const b = el('button', className, text);
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label', label);
  b.onclick = action;
  return b;
}

function cardFor(w) {
  const card = el('article', 'card ' + w.type);
  card.dataset.id = w.id;
  const head = el('div', 'head');
  const handle = button('⠿', 'Переместить стрелками или перетаскиванием', () => {}, 'icon grip');
  handle.draggable = true;
  const title = el('h2', '', w.title);
  const edit = () => openEditor(w);
  title.ondblclick = edit;
  const content = el('div', 'content');
  const toggle = button('', 'Свернуть', () => {
    w.collapsed = !w.collapsed;
    sync();
    save();
  });
  function sync() {
    content.hidden = w.collapsed;
    toggle.textContent = w.collapsed ? '＋' : '−';
    toggle.title = w.collapsed ? 'Развернуть' : 'Свернуть';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-expanded', String(!w.collapsed));
  }
  sync();
  head.append(handle, title, button('✎', 'Редактировать', edit), toggle,
    button('×', 'Удалить виджет', () => {
      state.widgets.splice(state.widgets.indexOf(w), 1);
      card.remove();
      updateBoard();
      toast('Виджет удалён');
      save();
    }));
  card.append(head, content);
  if (w.type === 'note') {
    content.append(el('p', 'noteText', w.text || 'Двойной клик для редактирования'));
    content.ondblclick = edit;
  }
  if (w.type === 'counter') renderCounter(w, content);
  if (w.type === 'tasks') renderTasks(w, content);
  if (w.type === 'chart') {
    if (w.values) drawChart(w, content);
    else loadChart(w, content);
  }
  return card;
}

function renderCounter(w, box) {
  const value = el('output', '', w.value);
  const controls = el('div', 'controls');
  function change(sign) {
    const next = w.value + sign * w.step;
    if (!Number.isFinite(next)) return toast('Слишком большое число');
    w.value = Number(next.toPrecision(15));
    if (!Number.isFinite(w.value)) w.value = next;
    value.textContent = w.value;
    save();
  }
  controls.append(button('−', 'Уменьшить', () => change(-1)), value,
    button('+', 'Увеличить', () => change(1)));
  const label = el('label', 'step', 'Шаг');
  const input = el('input');
  input.type = 'number';
  input.step = 'any';
  input.value = w.step;
  input.onchange = () => {
    if (input.valueAsNumber > 0) {
      w.step = input.valueAsNumber;
      save();
    } else {
      input.value = w.step;
      toast('Шаг должен быть больше нуля');
    }
  };
  label.append(input);
  box.append(controls, label);
}

function renderTasks(w, box) {
  const form = el('form', 'actions');
  const input = el('input');
  input.placeholder = 'Новая задача';
  input.setAttribute('aria-label', input.placeholder);
  const add = el('button', 'primary', '+');
  add.setAttribute('aria-label', 'Добавить задачу');
  const list = el('ul');
  function appendTask(task) {
    const li = el('li');
    const label = el('label');
    const check = el('input');
    check.type = 'checkbox';
    check.checked = task.done;
    check.onchange = () => {
      task.done = check.checked;
      save();
    };
    label.append(check, el('span', '', task.text));
    li.append(label, button('×', 'Удалить задачу', () => {
      w.items.splice(w.items.indexOf(task), 1);
      li.remove();
      save();
    }));
    list.append(li);
  }
  form.onsubmit = event => {
    event.preventDefault();
    if (!input.value.trim()) return toast('Введите задачу');
    const task = { text: input.value.trim(), done: false };
    w.items.push(task);
    appendTask(task);
    input.value = '';
    input.focus();
    save();
  };
  form.append(input, add);
  w.items.forEach(appendTask);
  box.append(form, list);
}

async function loadChart(w, box) {
  box.replaceChildren(el('p', 'loading', 'Загрузка данных…'));
  try {
    const values = await new Promise((resolve, reject) => {
      setTimeout(() => {
        if (Math.random() < 0.15) reject(new Error('Ошибка загрузки'));
        else resolve([35, 60, 42, 87, 54, 72, 96]);
      }, 750);
    });
    // Результат устарел, если карточку удалили или заменили при редактировании.
    if (!box.isConnected) return;
    w.values = values;
    drawChart(w, box);
    save();
  } catch {
    box.replaceChildren(el('p', '', 'Не удалось загрузить данные'),
      button('Повторить', 'Повторить', () => loadChart(w, box), 'retry'));
  }
}

function drawChart(w, box) {
  const plot = el('div', 'plot');
  const scale = Math.max(...w.values.map(Math.abs)) || 1;
  const normalized = w.values.map(n => n / scale);
  const top = Math.max(0, ...normalized);
  const range = top - Math.min(0, ...normalized) || 1;
  const zero = 100 * top / range;
  plot.style.setProperty('--zero', zero + '%');
  normalized.forEach((v, i) => {
    const col = el('div', 'column');
    const bar = el('div', 'bar');
    bar.style.top = (zero - Math.max(0, v) * 100 / range) + '%';
    bar.style.height = Math.abs(v) * 100 / range + '%';
    col.title = String(w.values[i]);
    col.append(bar, el('span', '', col.title));
    plot.append(col);
  });
  box.replaceChildren(plot, button('Изменить данные', 'Изменить данные', () => openEditor(w), 'retry'));
}
