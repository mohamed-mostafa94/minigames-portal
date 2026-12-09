/* Arrow Maze - web port. Engine ported 1:1 from the Android source
   (com.techtopapp.arrowmaze 1.4 / vc36): Config, LevelStore, Board, Economy, GameState rules. */
(function () {
  'use strict';

  var CFG = {
    LIVES: 3,
    START_COINS: 50,
    TIER_MAX_ARROWS: [35, 70],
    WIN_BASE: [10, 15, 20],
    WIN_PER_STAR: [5, 7, 10],
    AD_COINS: [30, 45, 75],
    HINT_COST: [20, 30, 50],
    SKIP_COST: [60, 90, 150],
    GRID_COST: [5, 8, 12],
    GRID_USES_PER_LEVEL: 3,
    GRID_FREE_UPTO: [10],
    GRID_FREE: [1, 0],
    MORE_LIVES_FROM_AD: 2,
    FREE_HINT_UPTO: [10, 25, 60],
    FREE_HINTS: [3, 2, 1, 1],
    MAX_CELL: 56,
    SLIDE_CELLS_PER_SEC: 32,
    SLIDE_MAX_SECONDS: 0.33,
    SHAKE_SECONDS: 0.4,
    VERSION: '1.4'
  };

  var DR = [-1, 1, 0, 0];   // up, down, left, right
  var DC = [0, 0, -1, 1];
  var SNAKE_COLORS = ['#7A4FE0', '#1ED3C0', '#5A54D1', '#00A8B8', '#9A6FF5', '#626A94', '#8A3FFC', '#2BC5B8'];

  /* ---------------- levels.bin ---------------- */
  var Store = {
    dv: null,
    count: 0,
    twists: {},
    init: function (buffer, twistText) {
      this.dv = new DataView(buffer);
      this.count = this.dv.getUint16(0, false);   // Java ByteBuffer is big-endian
      this.twists = {};
      String(twistText || '').split('\n').forEach(function (line) {
        var p = line.trim().split(' ');
        if (p.length !== 3) return;
        var id = parseInt(p[0], 10), kind = p[1], param = parseInt(p[2], 10);
        if (!isFinite(id) || !isFinite(param)) return;
        if (kind === 'cube') return;                    // cube levels play their plain board on the web build
        var t = kind === 'moves' ? 1 : kind === 'time' ? 2 : kind === 'fog' ? 3 : 0;
        if (t) Store.twists[id] = { t: t, param: param };
      });
    },
    get: function (id) {
      var idx = Math.min(Math.max(id - 1, 0), this.count - 1);
      var dv = this.dv, pos = dv.getInt32(2 + 4 * idx, false);
      var rows = dv.getUint8(pos++), cols = dv.getUint8(pos++);
      var n = dv.getUint16(pos, false); pos += 2;
      var paths = [];
      for (var i = 0; i < n; i++) {
        var dir = dv.getInt8(pos); pos += 4;           // dir + 3 unused colour bytes
        var len = dv.getUint16(pos, false); pos += 2;
        var cells = new Uint16Array(len);
        for (var k = 0; k < len; k++) { cells[k] = dv.getUint16(pos, false); pos += 2; }
        paths.push({ cells: cells, dir: dir });
      }
      var tw = this.twists[idx + 1] || null;
      return { id: idx + 1, rows: rows, cols: cols, paths: paths, twist: tw ? tw.t : 0, twistParam: tw ? tw.param : 0 };
    }
  };

  /* ---------------- board ---------------- */
  function Board(level) {
    this.lv = level;
    this.rows = level.rows;
    this.cols = level.cols;
    this.occ = new Int16Array(rows0(level));
    this.alive = [];
    this.aliveCount = level.paths.length;
    var i;
    for (i = 0; i < this.occ.length; i++) this.occ[i] = -1;
    for (i = 0; i < level.paths.length; i++) {
      this.alive.push(true);
      var cells = level.paths[i].cells;
      for (var k = 0; k < cells.length; k++) this.occ[cells[k]] = i;
    }
    function rows0(l) { return l.rows * l.cols; }
  }
  Board.prototype.head = function (p) { var c = this.lv.paths[p].cells; return c[c.length - 1]; };
  Board.prototype.pathAt = function (r, c) {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return -1;
    return this.occ[r * this.cols + c];
  };
  Board.prototype.exposed = function (p) {
    var cells = this.lv.paths[p].cells;
    for (var k = 0; k < cells.length; k++) {
      var r = Math.floor(cells[k] / this.cols), c = cells[k] % this.cols;
      for (var d = 0; d < 4; d++) {
        var rr = r + DR[d], cc = c + DC[d];
        if (rr < 0 || rr >= this.rows || cc < 0 || cc >= this.cols || this.occ[rr * this.cols + cc] === -1) return true;
      }
    }
    return false;
  };
  Board.prototype.isFree = function (p) {
    if (!this.alive[p]) return false;
    var sp = this.lv.paths[p], h = this.head(p);
    var r = Math.floor(h / this.cols) + DR[sp.dir], c = (h % this.cols) + DC[sp.dir];
    while (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
      var o = this.occ[r * this.cols + c];
      if (o >= 0 && o !== p) return false;
      r += DR[sp.dir]; c += DC[sp.dir];
    }
    return true;
  };
  Board.prototype.blocker = function (p) {
    var sp = this.lv.paths[p], h = this.head(p);
    var r = Math.floor(h / this.cols) + DR[sp.dir], c = (h % this.cols) + DC[sp.dir];
    while (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
      var o = this.occ[r * this.cols + c];
      if (o >= 0 && o !== p) return o;
      r += DR[sp.dir]; c += DC[sp.dir];
    }
    return -1;
  };
  Board.prototype.remove = function (p) {
    if (!this.alive[p]) return;
    this.alive[p] = false;
    this.aliveCount--;
    var cells = this.lv.paths[p].cells;
    for (var k = 0; k < cells.length; k++) if (this.occ[cells[k]] === p) this.occ[cells[k]] = -1;
  };
  Board.prototype.pick = function (x, y) {
    var cr = Math.floor(y), cc = Math.floor(x), best = -1, bestD = Infinity;
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      var p = this.pathAt(cr + dr, cc + dc);
      if (p < 0) continue;
      var dx = (cc + dc + 0.5) - x, dy = (cr + dr + 0.5) - y;
      var d = dx * dx + dy * dy;
      if (d < bestD && d < 1.1) { bestD = d; best = p; }
    }
    return best;
  };
  Board.prototype.firstFree = function () {
    for (var i = 0; i < this.alive.length; i++) if (this.isFree(i)) return i;
    return -1;
  };
  Board.prototype.exitLength = function (p) {
    var sp = this.lv.paths[p], n = sp.cells.length, h = this.head(p);
    var r = Math.floor(h / this.cols), c = h % this.cols, steps = 0;
    while (r >= 0 && r < this.rows && c >= 0 && c < this.cols) { r += DR[sp.dir]; c += DC[sp.dir]; steps++; }
    return n - 1 + steps + 1;
  };
  /* out[0] = row (y), out[1] = col (x). Index i runs along the snake from tail (0) past the head. */
  Board.prototype.trackPoint = function (p, i, out) {
    var sp = this.lv.paths[p], n = sp.cells.length;
    if (i < n) {
      var k = sp.cells[Math.max(i, 0)];
      out[0] = Math.floor(k / this.cols) + 0.5;
      out[1] = (k % this.cols) + 0.5;
    } else {
      var kk = sp.cells[n - 1], s = i - (n - 1);
      out[0] = Math.floor(kk / this.cols) + 0.5 + DR[sp.dir] * s;
      out[1] = (kk % this.cols) + 0.5 + DC[sp.dir] * s;
    }
  };

  /* ---------------- economy ---------------- */
  var Economy = {
    tier: function (arrows) {
      return arrows < CFG.TIER_MAX_ARROWS[0] ? 0 : arrows < CFG.TIER_MAX_ARROWS[1] ? 1 : 2;
    },
    winReward: function (tier, stars) { return CFG.WIN_BASE[tier] + stars * CFG.WIN_PER_STAR[tier]; },
    replayReward: function (tier, before, stars) {
      var full = this.winReward(tier, stars);
      if (before <= 0) return full;
      var extra = stars > before ? (stars - before) * CFG.WIN_PER_STAR[tier] : 0;
      return Math.max(extra, Math.floor(full / 4));
    },
    adCoins: function (tier) { return CFG.AD_COINS[tier]; },
    hintCost: function (tier) { return CFG.HINT_COST[tier]; },
    freeHints: function (levelId) {
      var i = -1;
      for (var k = 0; k < CFG.FREE_HINT_UPTO.length; k++) if (levelId <= CFG.FREE_HINT_UPTO[k]) { i = k; break; }
      return CFG.FREE_HINTS[i < 0 ? CFG.FREE_HINTS.length - 1 : i];
    },
    skipCost: function (tier) { return CFG.SKIP_COST[tier]; },
    gridCost: function (tier) { return CFG.GRID_COST[tier]; },
    freeGrid: function (levelId) {
      var i = -1;
      for (var k = 0; k < CFG.GRID_FREE_UPTO.length; k++) if (levelId <= CFG.GRID_FREE_UPTO[k]) { i = k; break; }
      return CFG.GRID_FREE[i < 0 ? CFG.GRID_FREE.length - 1 : i];
    }
  };

  /* ---------------- backdrop rules (Backdrop.kt) ---------------- */
  function isVarietyLevel(id) { return id >= 17 && id % 10 === 7; }
  function isCreatureLevel(id) { return id % 10 === 5 || isVarietyLevel(id); }
  function isSeaLevel(id) { return id % 5 === 0 || isVarietyLevel(id); }

  window.AM = {
    CFG: CFG, DR: DR, DC: DC, SNAKE_COLORS: SNAKE_COLORS,
    Store: Store, Board: Board, Economy: Economy,
    isCreatureLevel: isCreatureLevel, isSeaLevel: isSeaLevel, isVarietyLevel: isVarietyLevel
  };
})();
