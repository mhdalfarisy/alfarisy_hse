// Halaman Kamera Langsung: deteksi terus-menerus dari kamera, peringatan bunyi, dan log pelanggaran.

import { computed, onBeforeUnmount, onDeactivated, ref, shallowRef, watch } from '../vendor/vue.js'
import { ConfSlider, Hero, Icon, ZONES, ZonePicker, closeCamera, download, drawBoxes, labelFont, openCamera } from './components.js'
import { detect, model } from './engine.js'
import { ITEMS, analyse } from './rules.js'

const START_AFTER = 2        // pelanggaran dicatat setelah terlihat di sekian frame berturut-turut
const CLEAR_AFTER = 2000     // ms tanpa pelanggaran sebelum dicatat selesai
const MAX_LOG = 500

const clock = (ms) => [3600, 60, 1].map((s, i) => String(Math.floor(ms / 1000 / s) % (i ? 60 : 100)).padStart(2, '0')).join(':')
const pad = (n) => String(n).padStart(2, '0')
const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const time = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`

/** Ubah hasil tiap frame menjadi kejadian. Satu frame yang keliru tidak langsung masuk log. */
export function violationTracker(onEvent) {
  const streak = new Map()       // APD -> jumlah frame berturut-turut
  const active = new Map()       // APD -> kapan terakhir terlihat
  return (analysis, now) => {
    const seen = new Set(analysis.dets.filter((d) => d.kind === 'pelanggaran').map((d) => d.item.key))
    for (const { key, name } of ITEMS) {
      streak.set(key, seen.has(key) ? (streak.get(key) ?? 0) + 1 : 0)
      if (active.has(key)) {
        if (seen.has(key)) active.set(key, now)
      } else if (streak.get(key) >= START_AFTER) {
        active.set(key, now)
        onEvent({ bad: true, text: `Pekerja tanpa ${name}` })
      }
    }
    let ended = false
    for (const [key, last] of active) if (now - last >= CLEAR_AFTER) { active.delete(key); ended = true }
    if (ended && !active.size) {
      onEvent({ bad: false, text: analysis.workers.length ? 'Pelanggaran selesai, tidak ada pelanggaran lagi' : 'Pekerja keluar dari frame' })
    }
  }
}

export const CameraView = {
  components: { ConfSlider, Hero, Icon, ZonePicker },
  setup() {
    const video = ref(null)
    const overlay = ref(null)
    const state = ref('mati')       // mati | menyiapkan | jalan
    const error = ref('')
    const conf = ref(0.4)
    const zone = ref(ZONES[1])
    const source = ref('environment')
    const devices = ref([])
    const sound = ref(true)
    const raw = shallowRef(null)
    const fps = ref(0)
    const elapsed = ref(0)
    const log = ref([])
    const frame = document.createElement('canvas')
    let stream = null
    let audio = null
    let timer = null
    const analysis = computed(() => raw.value && analyse(raw.value, conf.value))

    watch(analysis, (a) => {
      const c = overlay.value
      if (!c) return
      Object.assign(c, { width: frame.width, height: frame.height })
      if (a) drawBoxes(c.getContext('2d'), a.dets, c)
    })

    function beep() {
      if (!sound.value || !audio) return
      for (const [at, pitch] of [[0, 880], [0.18, 660]]) {
        const tone = audio.createOscillator()
        const gain = audio.createGain()
        const t = audio.currentTime + at
        tone.frequency.value = pitch
        gain.gain.setValueAtTime(0.2, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
        tone.connect(gain).connect(audio.destination)
        tone.start(t)
        tone.stop(t + 0.17)
      }
    }
    function record(event) {
      log.value = [{ ...event, at: new Date(), zone: zone.value }, ...log.value].slice(0, MAX_LOG)
      if (event.bad) beep()
    }

    async function start() {
      stop()
      error.value = ''
      state.value = 'menyiapkan'
      audio ??= new AudioContext()          // browser hanya mengizinkan suara setelah ada klik
      audio.resume()
      let opened
      try {
        [opened] = await Promise.all([openCamera(video, source.value), labelFont()])
      } catch (err) {
        error.value = err.message
        state.value = 'mati'
        return
      }
      if (!opened) return
      if (state.value !== 'menyiapkan') return closeCamera(opened)
      stream = opened
      // Nama kamera baru terlihat setelah izin diberikan.
      devices.value = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput' && d.deviceId && d.label)
      if (stream === opened) loop(opened)
    }
    async function loop(mine) {
      const track = violationTracker(record)
      const ticks = []
      while (stream === mine) {
        const { videoWidth: width, videoHeight: height } = video.value
        if (frame.width !== width || frame.height !== height) Object.assign(frame, { width, height })
        frame.getContext('2d').drawImage(video.value, 0, 0)
        try {
          const result = await detect(frame)
          if (stream !== mine) return
          raw.value = { model: 'YOLO11s', ...result }
        } catch (err) {
          if (stream !== mine) return
          error.value = err.message
          return stop()
        }
        const now = performance.now()
        if (state.value !== 'jalan') {
          state.value = 'jalan'
          elapsed.value = 0
          timer = setInterval(() => { elapsed.value = performance.now() - now }, 500)
        }
        track(analysis.value, now)
        ticks.push(now)
        if (ticks.length > 12) ticks.shift()
        if (ticks.length > 1) fps.value = ((ticks.length - 1) * 1000) / (now - ticks[0])
        await new Promise(requestAnimationFrame)
      }
    }
    function stop() {
      closeCamera(stream)
      stream = null
      clearInterval(timer)
      state.value = 'mati'
      raw.value = null
      fps.value = 0
    }
    const change = () => { if (state.value !== 'mati') start() }
    onDeactivated(stop)
    onBeforeUnmount(stop)

    function saveLog() {
      const rows = log.value.map((e) => [day(e.at), time(e.at), e.bad ? 'Pelanggaran' : 'Selesai', e.text, e.zone])
      const text = [['Tanggal', 'Waktu', 'Jenis', 'Kejadian', 'Zona'], ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\r\n')
      download(new Blob(['﻿' + text], { type: 'text/csv' }), `log-pelanggaran-${day(new Date())}.csv`)     // BOM supaya Excel membaca UTF-8
    }
    const rate = computed(() => (fps.value >= 10 ? Math.round(fps.value) : fps.value.toFixed(1)))
    return { model, video, overlay, state, error, conf, zone, source, devices, sound, raw, analysis, elapsed, rate, log, start, stop, change, saveLog, clock, time }
  },
  template: `
    <hero eyebrow="Kamera langsung · YOLO11s" title="Awasi area tambang langsung dari kamera"
          text="YOLO11s dipakai di sini karena paling cepat. Gambar diproses di perangkat ini dan tidak dikirim ke mana pun.">
      <span class="pill pill--private"><icon name="lock"/>Diproses di perangkat, tanpa unggah</span>
    </hero>

    <div class="split">
      <div class="split__side">
        <section class="card card--stack">
          <h2>Pengaturan kamera</h2>
          <label class="field"><span>Sumber kamera</span>
            <select v-model="source" @change="change"><option value="environment">Kamera belakang</option><option value="user">Kamera depan</option><option v-for="d in devices" :key="d.deviceId" :value="d.deviceId">{{ d.label }}</option></select></label>
          <zone-picker v-model="zone" label="Zona yang dipantau"/>
          <conf-slider v-model="conf"/>
          <label class="check"><span>Bunyi peringatan saat ada pelanggaran</span><input v-model="sound" type="checkbox"></label>
          <button v-if="state === 'mati'" type="button" class="btn" @click="start"><icon name="camera"/>Nyalakan kamera</button>
          <button v-else type="button" class="btn btn--off" @click="stop"><icon name="camera"/>Matikan kamera</button>
        </section>
      </div>

      <div class="split__main">
        <p v-if="error" class="alert" role="alert"><icon name="warn"/>{{ error }}</p>
        <section class="card card--media">
          <header class="card__head"><span class="card__title"><h2>Kamera langsung</h2><span class="zone">Zona · {{ zone }}</span></span>
            <span class="live-tag" :class="{ 'is-on': state === 'jalan' }"><i></i>{{ state === 'jalan' ? 'LIVE · ' + rate + ' FPS' : state === 'mati' ? 'MATI' : 'MENYIAPKAN' }}</span></header>
          <div v-if="state === 'mati'" class="media-empty"><icon name="camera"/><p>Kamera mati. Tekan “Nyalakan kamera” untuk mulai memantau.</p></div>
          <div v-else class="live"><video ref="video" muted playsinline></video><canvas ref="overlay" aria-hidden="true"></canvas>
            <p v-if="state === 'menyiapkan'" class="live__wait">{{ model.loading ? 'Mengunduh model ' + Math.round(model.progress * 100) + '%' : 'Menyiapkan kamera dan model…' }}</p>
            <p v-if="analysis?.violations" class="live__alert"><icon name="warn"/>{{ analysis.violations }} pelanggaran di frame ini</p></div>
        </section>
        <div class="stats">
          <div class="stat"><span>Pekerja di frame</span><b class="is-worker">{{ analysis ? analysis.workers.length : '-' }}</b></div>
          <div class="stat"><span>Pelanggaran aktif</span><b class="is-bad">{{ analysis ? analysis.violations : '-' }}</b></div>
          <div class="stat"><span>Latensi</span><b>{{ raw ? raw.ms.toFixed(raw.ms < 100 ? 1 : 0) : '-' }}<small v-if="raw"> ms</small></b></div>
          <div class="stat"><span>Durasi pantau</span><b>{{ clock(elapsed) }}</b></div>
        </div>
        <section class="card card--stack">
          <header class="card__head"><h2>Log pelanggaran</h2><button type="button" class="option option--small" :disabled="!log.length" @click="saveLog">Unduh CSV</button></header>
          <p v-if="!log.length" class="muted">Belum ada pelanggaran yang tercatat. Log hanya disimpan selama halaman ini terbuka.</p>
          <ol v-else class="log" aria-live="polite"><li v-for="(e, i) in log" :key="log.length - i" :class="{ 'is-bad': e.bad }"><time>{{ time(e.at) }}</time><i></i><span>{{ e.text }}</span><small>{{ e.zone }}</small></li></ol>
        </section>
      </div>
    </div>`,
}
