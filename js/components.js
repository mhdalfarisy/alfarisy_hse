// Komponen dan fungsi yang dipakai di beberapa halaman.

import { nextTick } from '../vendor/vue.js'
import { KINDS, byKind } from './rules.js'

export const ZONES = ['Pit / front tambang', 'Jalan hauling', 'Workshop', 'Crusher']

const ICONS = {
  pick: 'M14 4l6 6M17 7L5 19M10 3c3 0 7 1.5 11 5.5',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  up: 'M12 16V4M7 9l5-5 5 5',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7',
  paste: 'M9 3h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4',
  lock: 'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2M8 11V7a4 4 0 0 1 8 0v4',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM9 12l2 2 4-4',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5M12 8h.01',
  image: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M9 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4M21 16l-5-5-8 8',
  full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  download: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  close: 'M6 6l12 12M18 6 6 18',
  play: 'M7 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  reset: 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
}
export const Icon = {
  props: { name: String },
  setup: () => ({ ICONS }),
  template: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="ICONS[name]"/></svg>',
}

export const ToolButton = {
  components: { Icon },
  props: { icon: String, label: String },
  template: '<button type="button" class="tool" :title="label" :aria-label="label"><icon :name="icon"/></button>',
}

/** Kepala halaman dengan garis kontur tambang. Isi slot tampil di kanan bawah. */
export const Hero = {
  props: { eyebrow: String, title: String, text: String },
  template: `
    <section class="hero">
      <svg aria-hidden="true" viewBox="0 0 600 240" preserveAspectRatio="none"><path d="M0 200C100 130 150 40 320 44S540 80 600 12M20 240C140 180 180 80 330 78S530 120 600 50M80 240C180 200 220 120 340 110S520 160 600 90M140 240C220 210 260 150 350 140S510 180 600 130M200 240C260 220 300 180 360 172S500 200 600 170"/></svg>
      <div class="hero__text"><span class="eyebrow">{{ eyebrow }}</span><h1>{{ title }}</h1><p>{{ text }}</p></div>
      <div v-if="$slots.default" class="hero__side"><slot/></div>
    </section>`,
}

export const ZonePicker = {
  props: { modelValue: String, label: String },
  emits: ['update:modelValue'],
  setup: () => ({ ZONES }),
  template: `
    <fieldset class="field"><legend>{{ label }}</legend>
      <div class="zones"><button v-for="z in ZONES" :key="z" type="button" class="option" :aria-pressed="z === modelValue" @click="$emit('update:modelValue', z)">{{ z }}</button></div>
    </fieldset>`,
}

export const ConfSlider = {
  props: { modelValue: Number },
  emits: ['update:modelValue'],
  template: `
    <label class="field">
      <span class="field__head">Confidence threshold<output class="badge-value">{{ modelValue.toFixed(2) }}</output></span>
      <input type="range" min="0.05" max="0.95" step="0.05" :value="modelValue" :style="{ '--fill': (modelValue - 0.05) / 0.9 * 100 + '%' }"
             @input="$emit('update:modelValue', Math.round($event.target.valueAsNumber * 100) / 100)">
      <span class="field__ends" aria-hidden="true"><span>0.05</span><span>0.95</span></span>
    </label>`,
}

/** Tempat label yang belum terpakai: di atas kotak, di bawah, atau di dalam. Kalau semua penuh, pakai yang pertama muat. */
function freeSpot([x1, y1, x2, y2], w, h, used, { width, height }) {
  const spots = [y1 - h, y2, y1, y2 - h].flatMap((y) => [x1, x2 - w].map((x) => [Math.min(Math.max(0, x), Math.max(0, width - w)), y]))
    .filter(([, y]) => y >= 0 && y + h <= height)
  const hits = ([x, y]) => used.some(([a, b, c, d]) => x < a + c && x + w > a && y < b + d && y + h > b)
  const spot = spots.find((s) => !hits(s)) ?? spots[0] ?? [Math.max(0, x1), Math.max(0, y1)]
  used.push([...spot, w, h])
  return spot
}

/** Gambar kotak dan label ke canvas. Pelanggaran digambar belakangan supaya selalu terlihat. */
export function drawBoxes(ctx, dets, { width, height }) {
  const unit = Math.min(width, height)
  const size = Math.max(11, Math.round(unit / 46))
  const line = Math.max(2, Math.round(unit / 260))
  ctx.font = `500 ${size}px "JetBrains Mono", monospace`
  ctx.textBaseline = 'middle'
  const order = [...dets].sort((a, b) => byKind(a.kelas, b.kelas) || a.conf - b.conf)
  ctx.lineWidth = line
  for (const { kind, box: [x1, y1, x2, y2] } of order) {
    ctx.strokeStyle = KINDS[kind].color
    ctx.beginPath()
    ctx.roundRect(x1, y1, x2 - x1, y2 - y1, line * 1.5)
    ctx.stroke()
  }
  const used = []
  for (const d of order) {
    const text = `${d.short}${d.kind === 'pekerja' ? ' ' + d.worker : ''} ${d.conf.toFixed(2)}`
    const w = ctx.measureText(text).width + size * 0.9
    const h = size * 1.6
    const [x, y] = freeSpot(d.box, w, h, used, { width, height })
    ctx.fillStyle = KINDS[d.kind].color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, size * 0.25)
    ctx.fill()
    ctx.fillStyle = d.kind === 'apd' || d.kind === 'lain' ? '#0F1419' : '#fff'
    ctx.fillText(text, x + size * 0.45, y + h / 2 + 1)
  }
}
/** Canvas tidak menunggu font halaman, jadi font label dimuat dulu. */
export const labelFont = () => document.fonts.load('500 16px "JetBrains Mono"').catch(() => {})

export function download(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

/** Nyalakan kamera dan pasang ke elemen video. source: 'environment', 'user', atau id perangkat. */
export async function openCamera(video, source = 'environment') {
  if (!navigator.mediaDevices) throw new Error('Kamera hanya bisa dipakai lewat alamat https atau localhost.')
  const which = ['environment', 'user'].includes(source) ? { facingMode: source } : { deviceId: { exact: source } }
  const ask = () => navigator.mediaDevices.getUserMedia({ video: { ...which, width: { ideal: 1280 } } })
  let stream
  try {
    stream = await ask().catch(async (err) => {
      // Kamera yang baru saja ditutup kadang belum siap dibuka lagi, jadi coba sekali lagi.
      if (!['NotReadableError', 'AbortError'].includes(err.name)) throw err
      await new Promise((done) => setTimeout(done, 800))
      return ask()
    })
  } catch (err) {
    throw new Error(err.name === 'NotAllowedError'
      ? 'Izin kamera ditolak. Izinkan kamera lewat ikon di sebelah alamat situs, lalu coba lagi.'
      : 'Kamera tidak ditemukan atau sedang dipakai aplikasi lain.')
  }
  await nextTick()
  const el = video.value
  if (!el) { closeCamera(stream); return null }        // pengguna sudah menutup kamera atau pindah halaman
  el.srcObject = stream
  await el.play()
  return stream
}
export const closeCamera = (stream) => stream?.getTracks().forEach((t) => t.stop())
