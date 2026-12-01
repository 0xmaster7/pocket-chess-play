const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(el => [el.id, el]));
const files = 'abcdefgh';
const names = {p:'pawn', n:'knight', b:'bishop', r:'rook', q:'queen', k:'king'};
const glyphs = {p:'♟', n:'♞', b:'♝', r:'♜', q:'♛', k:'♚'};
const game = new Chess();
const storageKey = 'pocket-chess-game-v1';
let side = 'w', selected = null, ready = false, busy = false, turn = 0, engineError = '';
let promotionMoves = [];

function storeGame() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      pgn: game.pgn(), side, difficulty: ui.difficulty.value,
    }));
  } catch {}
}
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (saved) {
    game.loadPgn(saved.pgn);
    side = saved.side === 'b' ? 'b' : 'w';
    ui.color.value = side;
    if (['0','5','12','20'].includes(saved.difficulty)) ui.difficulty.value = saved.difficulty;
  }
} catch {
  game.reset();
}

// Short wooden taps, synthesized locally so the game needs no audio downloads.
let audio;
const sounds = new Map();
function unlockSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ||= new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {}
}
document.addEventListener('pointerdown', unlockSound);
document.addEventListener('keydown', unlockSound);

function moveSound(captured) {
  if (!audio || audio.state === 'closed') return;
  const capture = Boolean(captured);
  if (!sounds.has(capture)) {
    const rate = audio.sampleRate;
    const buffer = audio.createBuffer(1, Math.ceil(rate * (capture ? .14 : .09)), rate);
    const samples = buffer.getChannelData(0);
    let noise = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      noise = .72 * noise + .28 * (Math.random() * 2 - 1);
      const pitch = capture ? 260 : 490;
      const wood = Math.sin(2 * Math.PI * pitch * t) * Math.exp(-t * (capture ? 52 : 83));
      const click = noise * Math.exp(-t * 145);
      const impact = capture && t >= .018
        ? .19 * Math.sin(2 * Math.PI * 174 * (t - .018)) * Math.exp(-(t - .018) * 64)
        : 0;
      samples[i] = Math.min(1, t * 2600) * (.27 * wood + .42 * click + impact);
    }
    sounds.set(capture, buffer);
  }
  const source = audio.createBufferSource();
  source.buffer = sounds.get(capture);
  source.connect(audio.destination);
  source.start();
}

function render() {
  ui['engine-side'].textContent = side === 'w' ? 'Black' : 'White';
  ui['player-side'].textContent = side === 'w' ? 'White' : 'Black';
  const finished = game.isGameOver();
  const checkmate = game.isCheckmate();
  const history = game.history({verbose:true});
  const last = history.at(-1);
  const targets = !finished && selected ? game.moves({square:selected, verbose:true}) : [];
  const rows = side === 'w' ? '87654321' : '12345678';
  const cols = side === 'w' ? files : [...files].reverse().join('');
  const focus = document.activeElement?.dataset?.square;
  ui.board.replaceChildren();
  for (const [line, rank] of [...rows].entries()) {
    for (const [column, file] of [...cols].entries()) {
      const square = file + rank;
      const piece = game.get(square);
      const button = document.createElement('button');
      button.type = 'button';
      button.disabled = finished;
      button.dataset.square = square;
      button.className = 'square ' + ((line+column)%2 ? 'dark' : 'light');
      if (last && (last.from === square || last.to === square)) button.classList.add('last');
      if (!finished && selected === square) button.classList.add('selected');
      if (checkmate && piece?.type === 'k' && piece.color === game.turn()) button.classList.add('mated');
      if (targets.some(move => move.to === square)) button.classList.add('target', ...(piece ? ['capture'] : []));
      button.setAttribute('aria-label', square + (piece ? ', ' + (piece.color==='w' ? 'white ' : 'black ') + names[piece.type] : ''));
      button.setAttribute('aria-pressed', String(!finished && selected === square));
      if (piece) {
        const symbol = document.createElement('span');
        symbol.className = 'piece ' + (piece.color==='w' ? 'white' : 'black');
        symbol.setAttribute('aria-hidden', 'true');
        symbol.textContent = glyphs[piece.type] + '\uFE0E';
        button.append(symbol);
      }
      for (const [kind, char] of [['file', line===7 ? file : ''], ['rank', column===0 ? rank : '']]) {
        if (!char) continue;
        const label = document.createElement('span');
        label.className = 'coord ' + kind;
        label.setAttribute('aria-hidden','true');
        label.textContent = char;
        button.append(label);
      }
      ui.board.append(button);
    }
  }
  if (focus) ui.board.querySelector('[data-square="' + focus + '"]')?.focus();
  ui.moves.replaceChildren();
  for (let i=0; i<history.length; i+=2) {
    const row = document.createElement('li');
    for (const move of history.slice(i,i+2)) {
      const item = document.createElement('span');
      item.textContent = move.san;
      row.append(item);
    }
    ui.moves.append(row);
  }
  ui.moves.scrollTop = ui.moves.scrollHeight;
  ui['empty-moves'].hidden = history.length !== 0;
  ui.undo.disabled = finished || history.length === 0;
  ui.status.classList.toggle('finished', finished);
  ui.status.textContent = checkmate ? (game.turn() === side ? 'Checkmate. You lose.' : 'Checkmate. You win.') :
    game.isDraw() ? (game.isStalemate() ? 'Draw by stalemate.' : 'Draw.') :
    engineError || (!ready ? 'Starting engine…' : busy ? 'Pocket Classic is thinking…' :
    game.isCheck() ? 'Your king is in check.' : 'Your move.');
}

const workerSource = POCKET_ENGINE + `
const engine = PocketModule({print:()=>{}, printErr:()=>{}}).then(module => {
  module._pocket_init();
  return module;
});
engine.then(() => postMessage({ready:true})).catch(error => postMessage({error:String(error)}));
onmessage = async ({data}) => {
  try {
    const module = await engine;
    if (data.reset) { module._pocket_new_game(); return; }
    const play = module.cwrap('pocket_move','string',['string','number','number']);
    postMessage({turn:data.turn, move:play(data.history,data.time,data.level)});
  } catch (error) { postMessage({turn:data.turn,error:String(error)}); }
};
`;
const workerUrl = URL.createObjectURL(new Blob([workerSource], {type:'text/javascript'}));
const worker = new Worker(workerUrl);
worker.onerror = () => {
  engineError = 'The engine could not start. Open Pocket Chess in a browser with WebAssembly support.';
  busy = false;
  render();
};

function reply() {
  if (!ready || busy || game.isGameOver() || game.turn() === side) { render(); return; }
  busy = true;
  render();
  const history = game.history({verbose:true}).map(m => m.from+m.to+(m.promotion||'')).join(' ');
  worker.postMessage({turn:++turn, history, time:100, level:Number(ui.difficulty.value)});
}

worker.onmessage = ({data}) => {
  if (data.ready) { URL.revokeObjectURL(workerUrl); ready = true; reply(); return; }
  if (data.turn !== undefined && data.turn !== turn) return;
  busy = false;
  try {
    if (data.error || !data.move) throw Error();
    const move = game.move({from:data.move.slice(0,2),to:data.move.slice(2,4),promotion:data.move[4]});
    moveSound(move.captured);
    storeGame();
  } catch {
    engineError = 'The engine could not return a legal move. Start a new game to try again.';
  }
  render();
};

function play(move) {
  if (game.isGameOver()) return;
  const played = game.move({from:move.from,to:move.to,promotion:move.promotion});
  moveSound(played.captured);
  selected = null;
  storeGame();
  reply();
}

ui.board.addEventListener('click', ({target}) => {
  const square = target.closest('button')?.dataset.square;
  if (!square || !ready || busy || game.isGameOver() || game.turn() !== side) return;
  const choices = selected ? game.moves({square:selected,verbose:true}).filter(move=>move.to===square) : [];
  if (choices.length > 1) {
    promotionMoves = choices;
    ui.promotion.returnValue = '';
    ui.promotion.showModal();
  } else if (choices.length === 1) {
    play(choices[0]);
  } else {
    selected = game.get(square)?.color === side && selected !== square ? square : null;
    render();
  }
});
ui.promotion.addEventListener('close', () => {
  const move = promotionMoves.find(m=>m.promotion===ui.promotion.returnValue);
  if (move) play(move);
});
function newGame() {
  ++turn;
  busy = false;
  engineError = '';
  selected = null;
  side = ui.color.value;
  game.reset();
  worker.postMessage({reset:true});
  storeGame();
  reply();
}
ui['new-game'].addEventListener('click', newGame);
ui.color.addEventListener('change', () => {
  if (!game.isGameOver()) newGame();
});
ui.difficulty.addEventListener('change', storeGame);
ui.undo.addEventListener('click', () => {
  if (game.isGameOver()) return;
  ++turn;
  busy = false;
  engineError = '';
  selected = null;
  game.undo();
  if (game.turn() !== side && game.history().length) game.undo();
  storeGame();
  reply();
});

if (location.protocol === 'file:' || location.hostname === 'pocket.local') {
  for (const id of ['article','offline-download','android-download','windows-download','source']) ui[id].hidden = true;
} else if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).catch(()=>{});
}
render();
