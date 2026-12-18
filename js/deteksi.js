// Halaman Deteksi: foto, pengaturan, progres enam tahap, dan hasil.

import { computed, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, reactive, ref, shallowRef } from '../vendor/vue.js'
import { ConfSlider, Hero, Icon, ToolButton, ZONES, ZonePicker, closeCamera, openCamera } from './components.js'
import { detect, model } from './engine.js'
import { ClassBars, Explanation, InteractivePlot, ObjectTable, Painted, StepAnimation, WorkerTable, savePhoto } from './results.js'
import { KINDS, analyse } from './rules.js'

const MAX_SIDE = 1920
const SAMPLES = ['Tiga orang di depan forklift', 'Empat pekerja di tepi sungai', 'Tiga pekerja menggali tanah',
  'Tiga pekerja di gerbang proyek', 'Gudang dari kamera pengawas', 'Pekerja di meja perkakas']
  .map((label, i) => ({ label, url: `samples/contoh-${i + 1}.jpg` }))

const STAGES = ['Input gambar', 'Pra-proses', 'Inferensi YOLO11s', 'Pasca-proses', 'Cek kepatuhan', 'Tampilkan hasil']
const PERCENT = [4, 10, 18, 88, 94, 97, 100]       // progres saat tiap tahap dimulai
const STAGE_OF = { pra: 1, inferensi: 2, pasca: 3 }
const duration = (ms) => (ms < 1 ? '< 1 ms' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} detik`)

async function readPhoto(blob, name) {
  let bitmap
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('File ini tidak bisa dibuka sebagai gambar. Gunakan JPG, PNG, atau WebP.')
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const preview = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.92))
  return { canvas, name, url: URL.createObjectURL(preview) }
}

const PhotoInput = {
  components: { Icon, ToolButton },
  props: { photo: Object },
  emits: ['pick', 'clear', 'error'],
  setup(props, { emit }) {
    const over = ref(false)
    const live = ref(false)
    const input = ref(null)
    const video = ref(null)
    let stream = null

    const pick = (blob, name) => { if (blob) { stop(); emit('pick', blob, name) } }
    const onFile = (e) => { const f = e.target.files[0]; pick(f, f?.name); e.target.value = '' }
    const onDrop = (e) => { over.value = false; const f = e.dataTransfer.files[0]; pick(f, f?.name) }
    const onPaste = (e) => pick([...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/')), 'Foto tempelan')
    async function paste() {
      try {
        for (const entry of await navigator.clipboard.read()) {
          const type = entry.types.find((t) => t.startsWith('image/'))
          if (type) return pick(await entry.getType(type), 'Foto tempelan')
        }
        emit('error', 'Tidak ada gambar di clipboard. Salin gambar dulu, lalu coba lagi.')
      } catch {
        emit('error', 'Browser tidak mengizinkan akses clipboard. Tekan Ctrl+V sebagai gantinya.')
      }
    }
    const upload = () => { stop(); input.value.click() }
    async function start() {
      live.value = true
      emit('error', '')
      try { stream = await openCamera(video) } catch (err) { live.value = false; emit('error', err.message) }
    }
    function snap() {
      const c = document.createElement('canvas')
      Object.assign(c, { width: video.value.videoWidth, height: video.value.videoHeight })
      c.getContext('2d').drawImage(video.value, 0, 0)
      c.toBlob((blob) => pick(blob, 'Foto kamera'), 'image/jpeg', 0.95)
    }
    function stop() { closeCamera(stream); stream = null; live.value = false }
    const enter = () => addEventListener('paste', onPaste)
    const leave = () => { removeEventListener('paste', onPaste); stop() }
    onMounted(enter)
    onActivated(enter)
    onDeactivated(leave)
    onBeforeUnmount(leave)
    return { over, live, input, video, onFile, onDrop, paste, upload, start, snap, stop }
  },
  template: `
    <section class="card card--stack">
      <header class="card__head"><h2>1. Foto area tambang</h2><span class="note-mono">JPG · PNG</span></header>
      <div class="photo" :class="{ 'is-over': over, 'is-empty': !photo && !live }" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="onDrop">
        <template v-if="live"><video ref="video" muted playsinline></video><button type="button" class="btn photo__snap" @click="snap"><icon name="camera"/>Ambil foto</button></template>
        <template v-else-if="photo"><img :src="photo.url" :alt="photo.name"><tool-button icon="close" label="Hapus foto" @click="$emit('clear')"/></template>
        <button v-else type="button" class="photo__drop" @click="upload"><span class="photo__icon"><icon name="upload"/></span><b>Letakkan foto di sini</b><span>atau <em>klik untuk unggah</em></span></button>
      </div>
      <input ref="input" type="file" accept="image/*" hidden @change="onFile">
      <div class="photo__bar">
        <button type="button" class="option" @click="upload"><icon name="up"/>Unggah</button>
        <button type="button" class="option" :aria-pressed="live" @click="live ? stop() : start()"><icon name="camera"/>{{ live ? 'Tutup' : 'Kamera' }}</button>
        <button type="button" class="option" @click="paste"><icon name="paste"/>Tempel</button>
      </div>
    </section>`,
}

/** Enam tahap deteksi. at = tahap yang sedang berjalan, -1 = belum mulai, 6 = selesai. */
const ProgressPanel = {
  props: { at: Number, times: Array, failed: Boolean },
  setup(props) {
    const percent = computed(() => {
      if (props.at < 0) return 0
      const base = PERCENT[props.at]
      return Math.round(props.at === 2 && model.loading ? base + model.progress * 62 : base)
    })
    const chip = computed(() => {
      if (props.at < 0) return 'Menunggu foto'
      if (props.at >= STAGES.length) return 'Selesai'
      return `Tahap ${props.at + 1} dari 6: ${STAGES[props.at]}`
    })
    const steps = computed(() => STAGES.map((name, i) => {
      if (i < props.at) return { name, state: 'done', note: `Selesai · ${duration(props.times[i])}` }
      if (i > props.at) return { name, state: 'wait', note: 'Menunggu' }
      if (props.failed) return { name, state: 'fail', note: 'Gagal' }
      if (i !== 2 || !model.loading) return { name, state: 'now', note: 'Sedang berjalan…' }
      return { name, state: 'now', note: model.progress < 1 ? `Unduh model ${Math.round(model.progress * 100)}%` : 'Menyiapkan model…' }
    }))
    return { percent, chip, steps }
  },
  template: `
    <section class="card card--stack progress" :class="{ 'is-done': at >= 6, 'is-failed': failed }">
      <header class="card__head"><span class="card__title"><h2>Progres deteksi</h2><span class="chip" aria-live="polite">{{ chip }}</span></span><span class="mono">{{ percent }}%</span></header>
      <div class="progress__bar" role="progressbar" aria-label="Progres deteksi" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="percent"><i :style="{ width: percent + '%' }"></i></div>
      <ol class="progress__steps"><li v-for="(s, i) in steps" :key="s.name" :class="'is-' + s.state"><span><i>{{ s.state === 'done' ? '✓' : s.state === 'fail' ? '!' : i + 1 }}</i><b>{{ s.name }}</b></span><small>{{ s.note }}</small></li></ol>
    </section>`,
}

const VIEWS = ['Gambar', 'Animasi', 'Interaktif']

export const DetectView = {
  components: { ClassBars, ConfSlider, Explanation, Hero, Icon, InteractivePlot, ObjectTable, Painted, PhotoInput, ProgressPanel, StepAnimation, ToolButton, WorkerTable, ZonePicker },
  setup() {
    const photo = shallowRef(null)         // { canvas, url, name }
    const raw = shallowRef(null)
    const conf = ref(0.25)
    const zone = ref(ZONES[0])
    const view = ref(VIEWS[0])
    const error = ref('')
    const stage = reactive({ at: -1, times: [], failed: false })
    const panel = ref(null)
    const result = ref(null)
    let turn = 0                           // deteksi terbaru yang menang kalau pengguna berganti foto di tengah jalan
    let since = 0
    const analysis = computed(() => raw.value && analyse(raw.value, conf.value))
    const busy = computed(() => stage.at >= 0 && stage.at < STAGES.length && !stage.failed)

    function enter(i) {
      const now = performance.now()
      if (i) stage.times[i - 1] = now - since
      since = now
      stage.at = i
    }
    function setPhoto(next) {
      if (photo.value && photo.value !== next) URL.revokeObjectURL(photo.value.url)
      photo.value = next
    }
    /** Jalankan enam tahap. source memberi foto: dari file baru, atau foto yang sudah terpasang. */
    async function run(source) {
      const mine = ++turn
      const current = () => mine === turn
      error.value = ''
      raw.value = null
      Object.assign(stage, { times: [], failed: false })
      enter(0)
      try {
        const next = await source()
        if (!current()) {
          if (next !== photo.value) URL.revokeObjectURL(next.url)
          return
        }
        setPhoto(next)
        const found = await detect(next.canvas, (name) => { if (current()) enter(STAGE_OF[name]) })
        if (!current()) return
        enter(4)
        const ready = { model: 'YOLO11s', ...found }
        analyse(ready, conf.value)
        enter(5)
        raw.value = ready
        await nextTick()
        if (current()) enter(6)
      } catch (err) {
        if (!current()) return
        error.value = err.message
        stage.failed = true
      }
    }
    function showPanel() {
      // Kurangi tinggi menu yang menempel di atas, supaya panel tidak tertutup.
      const menu = document.querySelector('.top')
      const covered = menu ? menu.offsetHeight - (parseFloat(menu.style.getPropertyValue('--lift')) || 0) : 0
      const top = panel.value.getBoundingClientRect().top + scrollY - covered - 16
      scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
    function pick(blob, name) {
      if (matchMedia('(max-width: 860px)').matches) showPanel()       // di HP, hasil ada jauh di bawah foto
      return run(() => readPhoto(blob, name))
    }
    const again = () => run(async () => photo.value)
    function sample(s) {
      showPanel()
      return run(async () => {
        const res = await fetch(s.url).catch(() => null)
        if (!res?.ok) throw new Error('Foto contoh tidak bisa diunduh. Periksa koneksi internet, lalu coba lagi.')
        return readPhoto(await res.blob(), s.label)
      })
    }
    function clear() {
      turn++
      setPhoto(null)
      raw.value = null
      Object.assign(stage, { at: -1, times: [], failed: false })
      error.value = ''
    }
    const status = computed(() => {
      const a = analysis.value
      if (!a) return ['none', 'Belum ada hasil']
      if (a.violations) return ['bad', 'Stop & tegur pekerja']
      if (!a.workers.length && !a.worn) return ['none', 'Tidak ada pekerja']
      return ['ok', 'Tidak ada pelanggaran']
    })
    const save = () => savePhoto(photo.value, analysis.value, zone.value)
    const full = () => (document.fullscreenElement ? document.exitFullscreen() : result.value.requestFullscreen())
    const fail = (text) => { error.value = text }
    return { KINDS, SAMPLES, VIEWS, model, photo, analysis, conf, zone, view, error, stage, busy, panel, result, status, pick, again, sample, clear, save, full, fail }
  },
  template: `
    <hero eyebrow="Mining Safety · YOLO11s" title="Pantau kepatuhan APD di area tambang dalam hitungan detik"
          text="Unggah foto dari pit, jalan hauling, workshop atau crusher. Sistem menandai setiap pekerja beserta helm, rompi reflektif, dan APD lain yang dipakai maupun yang tidak.">
      <span v-for="k in ['apd', 'pelanggaran', 'pekerja']" :key="k" class="pill" :class="'pill--' + k"><i></i>{{ KINDS[k].label }}</span>
    </hero>

    <div class="split">
      <div class="split__side">
        <photo-input :photo="photo" @pick="pick" @clear="clear" @error="fail"/>
        <section class="card card--stack">
          <h2>2. Pengaturan</h2>
          <zone-picker v-model="zone" label="Zona kerja"/>
          <div class="field"><span>Model</span><div class="model"><i></i><b>YOLO11s</b><span class="note-mono">{{ model.device ? 'aktif · ' + model.device : 'aktif' }}</span></div></div>
          <conf-slider v-model="conf"/>
          <button type="button" class="btn" :disabled="!photo || busy" @click="again"><icon name="search"/>Jalankan deteksi</button>
        </section>
      </div>

      <div ref="panel" class="split__main">
        <p v-if="error" class="alert" role="alert"><icon name="warn"/>{{ error }}</p>
        <progress-panel v-bind="stage"/>
        <section ref="result" class="card card--media">
          <header class="card__head"><span class="card__title"><h2>Hasil deteksi</h2><span class="zone">Zona · {{ zone }}</span></span>
            <span class="card__tools">
              <template v-if="analysis"><tool-button icon="download" label="Unduh gambar" @click="save"/><tool-button icon="full" label="Layar penuh" @click="full"/></template>
              <span class="tabs" role="group" aria-label="Cara melihat hasil"><button v-for="v in VIEWS" :key="v" type="button" :aria-pressed="v === view" @click="view = v">{{ v }}</button></span>
            </span></header>
          <template v-if="analysis">
            <painted v-if="view === 'Gambar'" :photo="photo" :dets="analysis.dets" :alt="analysis.dets.length + ' objek terdeteksi, status ' + analysis.status"/>
            <step-animation v-else-if="view === 'Animasi'" :photo="photo" :analysis="analysis"/>
            <interactive-plot v-else :photo="photo" :analysis="analysis"/>
          </template>
          <img v-else-if="photo" class="painted is-waiting" :src="photo.url" alt="">
          <div v-else class="media-empty"><icon name="image"/><p>Unggah foto, atau coba salah satu foto contoh di bawah.</p></div>
        </section>
        <div class="stats" aria-live="polite">
          <div class="stat"><span>Pekerja terdeteksi</span><b class="is-worker">{{ analysis ? analysis.workers.length : '-' }}</b></div>
          <div class="stat"><span>APD dipakai</span><b class="is-ok">{{ analysis ? analysis.worn : '-' }}</b></div>
          <div class="stat"><span>Pelanggaran</span><b class="is-bad">{{ analysis ? analysis.violations : '-' }}</b></div>
          <div class="stat"><span>Status zona</span><strong class="verdict" :class="'verdict--' + status[0]">{{ status[1] }}</strong></div>
        </div>
        <class-bars :analysis="analysis"/>
      </div>
    </div>

    <template v-if="analysis">
      <worker-table :analysis="analysis"/>
      <div class="halves"><explanation :analysis="analysis"/><object-table :analysis="analysis"/></div>
    </template>

    <section class="block">
      <header class="block__head"><h2>Coba dengan foto contoh</h2><span class="muted">Klik salah satu untuk langsung dideteksi</span></header>
      <div class="samples"><button v-for="s in SAMPLES" :key="s.url" type="button" class="sample" :aria-pressed="photo?.name === s.label" @click="sample(s)"><img :src="s.url" alt="" loading="lazy"><span>{{ s.label }}</span></button></div>
    </section>`,
}
