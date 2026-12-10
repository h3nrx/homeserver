// Voice to Text: turns the microphone signal into 16 kHz mono PCM, a quarter
// of a second at a time. Runs in the browser's audio thread, so it keeps going
// while the tab is in the background.
const OUT = 16000, TAPS = 32, PHASES = 64;

class Rec extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / OUT;
    // low-pass + resampling in one go: windowed sinc, one row per phase
    const cut = Math.min(1, OUT / sampleRate) * .94, half = TAPS / 2 * Math.max(1, this.step);
    this.len = Math.ceil(half * 2);
    this.rows = Array.from({ length: PHASES }, (_, p) => {
      const row = new Float32Array(this.len);
      let sum = 0;
      for (let i = 0; i < this.len; i++) {
        const x = i - this.len / 2 + 1 - p / PHASES, w = Math.abs(x) >= half ? 0 : .5 + .5 * Math.cos(Math.PI * x / half);
        sum += row[i] = w * (x === 0 ? cut : Math.sin(Math.PI * cut * x) / (Math.PI * x));
      }
      return row.map((v) => v / sum);
    });
    this.buf = new Float32Array(this.len);   // input that is still needed
    this.pos = 0;
    this.out = new Int16Array(OUT / 4);
    this.n = 0;
    this.peak = 0;
    this.paused = this.end = false;
    this.port.onmessage = ({ data }) => {
      if (data === "stop") { this.flush(); this.end = true; this.port.postMessage({ end: true }); }
      else this.paused = data === "pause";
    };
  }
  flush() {
    const pcm = this.out.slice(0, this.n);
    this.port.postMessage({ pcm, peak: this.peak }, [pcm.buffer]);
    this.n = this.peak = 0;
  }
  put(v) {
    v = Math.max(-1, Math.min(1, v));
    this.peak = Math.max(this.peak, Math.abs(v));
    this.out[this.n++] = v * 32767;
    if (this.n === this.out.length) this.flush();
  }
  process(inputs) {
    if (this.end) return false;
    const ch = inputs[0][0];
    if (!ch) return true;
    if (this.paused) {
      this.idle = (this.idle || 0) + ch.length;
      if (this.idle > sampleRate / 4) { this.idle = 0; this.port.postMessage({ idle: true }); }
      return true;
    }
    const all = new Float32Array(this.buf.length + ch.length);
    all.set(this.buf);
    all.set(ch, this.buf.length);
    while (this.pos + this.len < all.length) {
      const i = Math.floor(this.pos), row = this.rows[Math.floor((this.pos - i) * PHASES)];
      let v = 0;
      for (let k = 0; k < this.len; k++) v += all[i + k] * row[k];
      this.put(v);
      this.pos += this.step;
    }
    const used = Math.min(Math.floor(this.pos), all.length);
    this.buf = all.slice(used);
    this.pos -= used;
    return true;
  }
}
registerProcessor("rec", Rec);
