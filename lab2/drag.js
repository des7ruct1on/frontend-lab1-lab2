let moving = null;
let target = null;

function startMove(handle) {
  moving = handle.closest('.card');
  moving.classList.add('moving');
}

function mark(card) {
  target?.classList.remove('before', 'after');
  target = card === moving ? null : card;
  if (target) {
    const forward = moving.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING;
    target.classList.add(forward ? 'after' : 'before');
  }
}

function finishMove(commit) {
  if (!moving) return;
  if (commit && target) {
    const cards = Array.from(board.children);
    const from = cards.indexOf(moving);
    const to = cards.indexOf(target);
    const [item] = state.widgets.splice(from, 1);
    state.widgets.splice(to, 0, item);
    if (from < to) target.after(moving);
    else target.before(moving);
    save();
  }
  mark(null);
  moving.classList.remove('moving');
  moving = null;
}

board.ondragstart = event => {
  if (!event.target.matches('.grip')) return event.preventDefault();
  startMove(event.target);
  event.dataTransfer.setData('text/plain', moving.dataset.id);
  event.dataTransfer.effectAllowed = 'move';
};
board.ondragover = event => {
  if (!moving) return;
  event.preventDefault();
  mark(event.target.closest('.card'));
};
board.ondrop = event => {
  event.preventDefault();
  if (!moving) return;
  mark(event.target.closest('.card'));
  finishMove(true);
};
board.ondragend = () => finishMove(false);

board.addEventListener('touchstart', event => {
  if (!event.target.matches('.grip') || event.touches.length !== 1) return;
  event.preventDefault();
  startMove(event.target);
}, { passive: false });

board.addEventListener('touchmove', event => {
  if (!moving) return;
  event.preventDefault();
  const { clientX, clientY } = event.touches[0];
  if (clientY < 60) window.scrollBy(0, -18);
  if (clientY > innerHeight - 60) window.scrollBy(0, 18);
  mark(document.elementFromPoint(clientX, clientY)?.closest('.card'));
}, { passive: false });
board.ontouchend = () => finishMove(true);
board.ontouchcancel = () => finishMove(false);

board.onkeydown = event => {
  if (!event.target.matches('.grip')) return;
  const columns = getComputedStyle(board).gridTemplateColumns.split(' ').length;
  const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
  if (!delta) return;
  event.preventDefault();
  startMove(event.target);
  mark(board.children[Array.from(board.children).indexOf(moving) + delta]);
  finishMove(true);
  event.target.focus();
};
