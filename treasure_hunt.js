
// 宝探しゲームのJavaScriptコード
const GAME_ROWS = 7, GAME_COLS = 7; // ゲームエリアは7x7のマス
const initialStock = 50; // 初期所持金
const preSurveyCostOfDiamond = 6; // ダイヤモンドの事前調査コスト
const preSurveyCostOfGold = 3; // 金塊の事前調査コスト
const digCost = 2; // 発掘コスト
const diamondToAsset = 15; // ダイヤモンドを発掘したときの資産増加量
const goldToAsset = 5; // 金塊を発掘したときの資産増加量

// DOM要素の取得
const table = document.getElementById('grid-table');
const posEl = document.getElementById('pos');
const msgEl = document.getElementById('msg');
const statusEl = document.getElementById('status');
const gameEl = document.getElementById('game');

// ゲーム状態の変数
let treasureIdxs = [];
let curStock = initialStock;
let dug = new Set();
let foundCount = 0;
let dugCount = 0;
let curR = 0, curC = 0;

// ゲーム初期化
function initGame() {
  treasureIdxs = placeTreasures();
  curStock = initialStock;
  dug.clear();
  foundCount = 0;
  dugCount = 0;
  curR = 0;
  curC = 0;

  buildTable();
  render();
  gameEl.focus();
  msgEl.textContent = '';
}

// 列番号（1〜7）→ アルファベット（A〜G）
// String.fromCharCode(65)='A', (66)='B', ... (71)='G'
// c=1 → 64+1=65='A', c=7 → 64+7=71='G'
function colLabel(c) {
  return String.fromCharCode(64 + c);
}

// [r,c] → 配列インデックス（0〜48）配列の順変換
function cellIndex(r, c) {
  return (r - 1) * 7 + (c - 1);
}

// -------------------------------------------------------
// 【変更②】Fisher-Yatesシャッフルで宝の位置を決定する関数
//
//   手順:
//   1. 0〜48 の連番配列を作る
//   2. Fisher-Yates で全体をシャッフル
//   3. 先頭5要素を宝の位置として採用
//      → [0]番 = ダイヤモンド、[1〜4]番 = 金塊
// -------------------------------------------------------
function placeTreasures() {
  // ステップ1: 0〜48 の連番配列
  const arr = [];
  for (let i = 0; i < 49; i++) {
    arr.push(i);
  }

  // ステップ2: Fisher-Yates シャッフル
  // 末尾から順に、それより前のランダムな位置と交換していく
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)); // 0〜i のランダムな整数
    const temp = arr[i];  // 一時退避
    arr[i] = arr[j];      // 交換
    arr[j] = temp;
  }

  // ステップ3: 先頭5要素を宝の位置として返す
  return arr.slice(0, 5);
}
// テーブルのDOM構築
function buildTable() {
  table.innerHTML = '';
  for (let r = 0; r <= GAME_ROWS; r++) {
    const tr = document.createElement('tr');
    for (let c = 0; c <= GAME_COLS; c++) {
      const td = document.createElement('td');
      td.id = `c${r}_${c}`;

      if (r === 0 && c === 0) {
        // 左上コーナー
        td.className = 'corner';
      } else if (r === 0) {
        // 列見出し（上端の行）A〜G
        td.className = 'header';
        td.textContent = colLabel(c);
      } else if (c === 0) {
        // 行見出し（左端の列）
        td.className = 'header';
        td.textContent = r;
      } else {
        // ゲームエリアの座標表示（例: A1, B3 など）
        td.className = 'game';
        td.textContent = `${colLabel(c)}${r}`;
      }

      // クリックでカーソル移動
      td.addEventListener('click', () => {
        curR = r; curC = c;
        render();
        gameEl.focus();
      });

      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
}

// -------------------------------------------------------
// 【変更③】render() — 宝セルの判定を複数対応に修正
//
//   旧: idx === treasureIdx で1個と比較
//   新: treasureIdxs に含まれるか確認し、種類も判定
// -------------------------------------------------------
function render() {
  // 全セルのクラスをリセット
  for (let r = 0; r <= GAME_ROWS; r++) {
    for (let c = 0; c <= GAME_COLS; c++) {
      const td = document.getElementById(`c${r}_${c}`);
      if (!td) continue;

      if (r === 0 && c === 0) {
        td.className = 'corner';
      } else if (r === 0 || c === 0) {
        td.className = 'header';
      } else {
        const idx = cellIndex(r, c);
        if (dug.has(idx)) {
          // 発掘済み → 宝かどうか判定
          if (idx === treasureIdxs[0]) {
            // ダイヤモンド
            td.className = 'treasure';
            td.textContent = '💎';
          } else if (treasureIdxs.indexOf(idx) >= 1) {
            // 金塊（インデックス1〜4）
            td.className = 'treasure';
            td.textContent = '💰';
          } else {
            td.className = 'dug';
            td.textContent = `${colLabel(c)}${r}`;
          }
        } else {
          td.className = 'game';
          td.textContent = `${colLabel(c)}${r}`;
        }
      }
    }
  }

  // ハイライト処理（見出しにカーソルがあるとき）
  if (curR === 0 && curC > 0) {
    // 列見出し → その列（c=curC の r=1〜7）をハイライト
    for (let r = 1; r <= GAME_ROWS; r++) {
      const td = document.getElementById(`c${r}_${curC}`);
      if (td && !td.classList.contains('treasure')) {
        td.classList.add('highlight');
      }
    }
  } else if (curC === 0 && curR > 0) {
    // 行見出し → その行（r=curR の c=1〜7）をハイライト
    for (let c = 1; c <= GAME_COLS; c++) {
      const td = document.getElementById(`c${curR}_${c}`);
      if (td && !td.classList.contains('treasure')) {
        td.classList.add('highlight');
      }
    }
  }

  // カーソルセルにcursorクラスを付与
  const curTd = document.getElementById(`c${curR}_${curC}`);
  if (curTd) curTd.classList.add('cursor');

  // 位置表示（例: 列見出しなら "A列", ゲームセルなら "A1"）
  if (curR === 0 && curC === 0) {
    posEl.textContent = '';
  } else if (curR === 0) {
    posEl.textContent = `${colLabel(curC)}列`;
  } else if (curC === 0) {
    posEl.textContent = `${curR}行`;
  } else {
    posEl.textContent = `${colLabel(curC)}${curR}`;
  }
  showStatus(); // ステータス表示を更新
  /*
  statusEl.textContent = `発掘数: ${dugCount} / 49　宝: ${foundCount} / 5　所持金: ${curStock}`;
  */
}

// --------------------------------------------------------
// ヒント機能（ダイヤ・金塊共通）
//   type: 'diamond' または 'gold'
// --------------------------------------------------------
function survey(type) {

  // 見出し以外はヒント対象外
  if (curR !== 0 && curC !== 0) {
    msgEl.textContent = '行または列の見出しを選んでください';
    return;
  }
  if (curR === 0 && curC === 0) return; // 左上コーナーは無視

  // 事前調査コストの支払い（ダイヤモンドと金塊でコストが異なるため、typeで分岐）
  const cost = (type === 'diamond') ? preSurveyCostOfDiamond : preSurveyCostOfGold;

  if (curStock < cost) {
    msgEl.style.color = '#c0392b';
    msgEl.textContent = '所持金が足りません！';
    gameOver(); // ゲームオーバー判定を呼び出す
    return;
  }

  curStock -= cost;

  // ── ここが核心 ──────────────────────────────────────────
  let hasDiamond = false;
  let hasGold = false;

  if (curR === 0) {
    // 列見出し → この「列」に宝があるか調べる (配列の逆変換)
    const targetCol = curC;
    hasDiamond = (treasureIdxs[0] % 7) + 1 === targetCol;
    hasGold = treasureIdxs.slice(1).some(idx => (idx % 7) + 1 === targetCol);

  } else {
    // 行見出し → この「行」に宝があるか調べる (配列の逆変換)
    const targetRow = curR;
    hasDiamond = Math.floor(treasureIdxs[0] / 7) + 1 === targetRow;
    hasGold = treasureIdxs.slice(1).some(idx => Math.floor(idx / 7) + 1 === targetRow);
  }
  // ────────────────────────────────────────────────────────


  // メッセージ表示（調査の種類によって分岐）
  const place = (curR === 0) ? `${colLabel(curC)}列` : `${curR}行`;

  if (type === 'diamond') {
    msgEl.style.color = hasDiamond ? '#1a6bba' : '#740a0a';
    msgEl.textContent = hasDiamond
      ? `💎 ${place}のどこかにダイヤモンドがあります！`
      : `${place}にダイヤモンドはありません`;
  } else {
    msgEl.style.color = hasGold ? '#BA7517' : '#740a0a';
    msgEl.textContent = hasGold
      ? `💰 ${place}のどこかに金塊があります！`
      : `${place}に金塊はありません`;
  }

  showStatus();
}

// -------------------------------------------------------
// dig() — 宝の判定・メッセージを複数対応に修正
// -------------------------------------------------------
function dig() {
  // 見出しは発掘不可
  if (curStock < digCost) {
    msgEl.style.color = '#c0392b';
    msgEl.textContent = '所持金が足りません！';
    gameOver(); // ゲームオーバー判定を呼び出す
    return;
  }
  curStock = curStock - digCost;
  msgEl.style.color = '#27ae60';
  msgEl.textContent = `発掘コスト: ${digCost}ポイント支払いました`;
  msgEl.textContent = `現在の所持金: ${curStock}ポイント`;
  showStatus(); // ステータス表示を更新

  if (curR === 0 || curC === 0) {
    msgEl.style.color = '#888';
    msgEl.textContent = '見出しは発掘できません';
    return;
  }

  const idx = cellIndex(curR, curC);

  // 発掘済みチェック
  if (dug.has(idx)) {
    msgEl.style.color = '#888';
    msgEl.textContent = 'すでに発掘済みです';
    return;
  }

  dug.add(idx);
  dugCount++;

  const td = document.getElementById(`c${curR}_${curC}`);

  if (idx === treasureIdxs[0]) {
    // ダイヤモンド発見！
    foundCount++;
    td.className = 'treasure cursor';
    td.textContent = '💎';
    msgEl.style.color = '#1a6bba';
    msgEl.textContent =
      `💎 ダイヤモンド発見！ ${colLabel(curC)}${curR}（インデックス[${idx}]）/ ${dugCount}回目`;

    //diamondを資金に変える
    curStock = curStock + diamondToAsset;
    showStatus();

  } else if (treasureIdxs.indexOf(idx) >= 1) {
    // 金塊発見！
    foundCount++;
    td.className = 'treasure cursor';
    td.textContent = '💰';　// Unicodeの金塊絵文字
    msgEl.style.color = '#BA7517';
    msgEl.textContent =
      `💰 金塊発見！ ${colLabel(curC)}${curR}（インデックス[${idx}]）/ ${dugCount}回目`;

    // 発掘した金塊を資産に変える
    curStock = curStock + goldToAsset;
    showStatus();

  } else {
    // ハズレ

    td.className = 'dug cursor';
    td.textContent = `${colLabel(curC)}${curR}`;
    msgEl.style.color = '#888';
    msgEl.textContent =
      `${colLabel(curC)}${curR} → 何もなし（インデックス[${idx}]）`;
  }

  showStatus(); // ステータス表示を更新

  // 全宝発見でゲームクリア
  if (foundCount === 5) {
    msgEl.style.color = '#c0392b';
    msgEl.textContent = `🎉 全宝発見！ ${dugCount}回でコンプリート！`;
  }
}

/* ステータス表示を更新する関数 */
function showStatus() {
  statusEl.textContent = `発掘数: ${dugCount} / 49　宝: ${foundCount} / 5`;
  statusEl.textContent += `　所持金: ${curStock}`;
}


// キーボード操作（変更なし）
gameEl.addEventListener('keydown', e => {
  const move = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1]
  };

  if (move[e.key]) {
    e.preventDefault();
    const [dr, dc] = move[e.key];
    curR = Math.max(0, Math.min(GAME_ROWS, curR + dr));
    curC = Math.max(0, Math.min(GAME_COLS, curC + dc));
    render();
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    dig();
  }
});

function payPreSurveyCost() {
  // 事前調査コストの計算

  // 1回の事前調査コストは、ダイヤモンドと金塊で異なるため、survey関数内で呼び出す際に引数で区別
  // コスト支払いのロジック（例: 所持金から差し引くなど）
  if (surveyType === 'diamond') {
    curStock = curStock - preSurveyCostOfDiamond;
    if (curStock < preSurveyCostOfDiamond) {
      msgEl.style.color = '#c0392b';
      msgEl.textContent = '所持金が足りません！';
      return;
    }
    msgEl.style.color = '#27ae60';
    msgEl.textContent = `ダイヤモンド事前調査コスト: ${preSurveyCostOfDiamond}ポイント支払いました`;
    msgEl.textContent = `現在の所持金: ${curStock}ポイント`;
  } else if (surveyType === 'gold') {
    curStock = curStock - preSurveyCostOfGold;
    if (curStock < preSurveyCostOfGold) {
      msgEl.style.color = '#c0392b';
      msgEl.textContent = '所持金が足りません！';
      return;
    }
    msgEl.style.color = '#27ae60';
    msgEl.textContent = `金塊事前調査コスト: ${preSurveyCostOfGold}ポイント支払いました`;
    msgEl.textContent = `現在の所持金: ${curStock}ポイント`;
    showStatus(); // ステータス表示を更新
  }

  if (curStock < 0) {
    msgEl.style.color = '#c0392b';
    msgEl.textContent = '所持金が足りません！';
    return;
  }

  msgEl.style.color = '#27ae60';
  msgEl.textContent = `事前調査コスト: ${PresurveyCost}ポイント支払いました`;
  msgEl.textContent = `現在の所持金: ${curStock}ポイント`;
  showStatus(); // ステータス表示を更新
}

function gameOver() {
  if (curStock < digCost && foundCount < 5) {
    msgEl.style.color = '#c0392b';
    msgEl.textContent = 'ゲームオーバー！所持金が尽きました。';
  }
}

function resetGame() {
  if (confirm('ゲームをリセットしますか？')) {
    initGame();
  }
}

// 初期化実行
initGame();
