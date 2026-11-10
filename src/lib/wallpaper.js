export const CELL = 26;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;  s >>>= 0;
    return s / 4294967296;
  };
}

export const SKINS = {
  amber: (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, 1.3 + r * 2.2, 0, Math.PI * 2);
    ctx.fill();
  },
  lime: (ctx, x, y, r) => {
    const s = 1.6 + r * 3.4;
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  },
  phosphor: (ctx, x, y, r) => {
    const s = 1.6 + r * 3.6;
    ctx.beginPath();
    ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
    ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
    ctx.stroke();
  },
  azure: (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + r * 2.6, 0, Math.PI * 2);
    ctx.stroke();
  },
  violet: (ctx, x, y, r) => {
    const s = 1.8 + r * 3.8;
    ctx.beginPath();
    ctx.moveTo(x - s, y + s); ctx.lineTo(x + s, y - s);
    ctx.stroke();
  },
  rose: (ctx, x, y, r) => {
    const s = 1.5 + r * 3.2;
    ctx.beginPath();
    ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y);
    ctx.closePath();
    ctx.fill();
  },
};

export const SKIN_NAMES = Object.keys(SKINS);

export class Life {
  constructor(cols, rows, seed) {
    this.cols = cols;
    this.rows = rows;
    this.size = cols * rows;
    this.cur = new Uint8Array(this.size);
    this.next = new Uint8Array(this.size);
    /* Age, so a cell that has been alive a while can be drawn larger than one
       that just turned on. It is what stops the field looking like noise. */
    this.age = new Uint8Array(this.size);
    this.generation = 0;
    this.seed(seed);
  }

  seed(seedValue) {
    const rand = rng(seedValue);
    for (let i = 0; i < this.size; i++) {
      this.cur[i] = rand() < 0.26 ? 1 : 0;
      this.age[i] = this.cur[i];
    }
    this.generation = 0;
  }

  step() {
    const { cols, rows, cur, next, age } = this;
    for (let y = 0; y < rows; y++) {
      const up = ((y - 1 + rows) % rows) * cols;
      const mid = y * cols;
      const down = ((y + 1) % rows) * cols;
      for (let x = 0; x < cols; x++) {
        const l = (x - 1 + cols) % cols;
        const r = (x + 1) % cols;
        const n =
          cur[up + l] + cur[up + x] + cur[up + r] +
          cur[mid + l] +               cur[mid + r] +
          cur[down + l] + cur[down + x] + cur[down + r];
        const i = mid + x;
        const alive = cur[i] === 1 ? (n === 2 || n === 3) : n === 3;
        next[i] = alive ? 1 : 0;
        /* Cap the age so a still life does not keep growing forever. */
        age[i] = alive ? Math.min(age[i] + 1, 8) : 0;
      }
    }
    const swap = this.cur;
    this.cur = this.next;
    this.next = swap;
    this.generation++;
  }

  churn() {
    const { cur, next, size } = this;
    let changed = 0;
    for (let i = 0; i < size; i++) if (cur[i] !== next[i]) changed++;
    return changed / size;
  }
}

const DIRS = [
  [1, 0],  // east
  [0, 1],  // south
  [-1, 0], // west
  [0, -1], // north
];

export class Pipes {
  constructor(cols, rows, count = 3) {
    this.cols = cols;
    this.rows = rows;
    this.pipes = [];
    for (let i = 0; i < count; i++) this.pipes.push(this.spawn());
  }

  spawn() {
    return {
      x: Math.floor(Math.random() * this.cols),
      y: Math.floor(Math.random() * this.rows),
      dir: Math.floor(Math.random() * 4),
      life: 0,
    };
  }

  /* One cell of travel per pipe. Returns the segments to draw so the caller
     owns every canvas call and this stays testable. */
  advance() {
    const segments = [];
    for (let i = 0; i < this.pipes.length; i++) {
      const p = this.pipes[i];
      const from = { x: p.x, y: p.y };

      /* Turn about one step in six, and never straight back on itself. */
      let turned = false;
      if (Math.random() < 0.17) {
        p.dir = (p.dir + (Math.random() < 0.5 ? 1 : 3)) % 4;
        turned = true;
      }

      const [dx, dy] = DIRS[p.dir];
      p.x += dx;
      p.y += dy;
      p.life++;

      /* Off the edge, or old enough: start somewhere else. A pipe that wraps
         would draw a line straight across the screen to rejoin itself. */
      if (p.x < 0 || p.y < 0 || p.x >= this.cols || p.y >= this.rows || p.life > 220) {
        this.pipes[i] = this.spawn();
        continue;
      }

      segments.push({ from, to: { x: p.x, y: p.y }, turned });
    }
    return segments;
  }
}
