// Tampilan hasil deteksi: gambar, animasi, plot interaktif, grafik, dan tabel.

import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from '../vendor/vue.js'
import { ToolButton, download, drawBoxes, labelFont } from './components.js'
import { explain } from './report.js'
import { ITEMS, KINDS, byKind, classInfo, countBy, thresholds } from './rules.js'

async function paintPhoto(target, photo, dets) {
  await labelFont()
  const { width, height } = photo.canvas
  if (target.width !== width || target.height !== height) Object.assign(target, { width, height })
  const ctx = target.getContext('2d')
  ctx.drawImage(photo.canvas, 0, 0)
  drawBoxes(ctx, dets, target)
}

export async function savePhoto(photo, analysis, zone) {
  const out = document.createElement('canvas')
  await paintPhoto(out, photo, analysis.dets)
  const slug = zone.toLowerCase().replace(/[^a-z]+/g, '-')
  download(await new Promise((done) => out.toBlob(done, 'image/jpeg', 0.92)), `deteksi-apd-${slug}.jpg`)
}

export const Painted = {
  props: { photo: Object, dets: Array, alt: String },
  setup(props) {
    const el = ref(null)
    const paint = () => el.value && paintPhoto(el.value, props.photo, props.dets)
    onMounted(paint)
    watch(() => [props.photo, props.dets], paint)
    return { el }
  },
  template: '<canvas ref="el" class="painted" role="img" :aria-label="alt"></canvas>',
}

/** Kotak muncul satu per satu (pekerja dulu, lalu urut confidence) dan jumlah per kelas ikut bertambah. */
export const StepAnimation = {
  components: { Painted, ToolButton },
  props: { photo: Object, analysis: Object },
  setup(props) {
    const MAX_STEPS = 15
    const shown = ref(0)
    const playing = ref(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    let timer = null
    const order = computed(() => {
      const dets = props.analysis.dets
      return [...dets.filter((d) => d.kind === 'pekerja'), ...dets.filter((d) => d.kind !== 'pekerja')]
    })
    const step = computed(() => Math.max(1, Math.ceil(order.value.length / MAX_STEPS)))
    const visible = computed(() => order.value.slice(0, shown.value))
    const rows = computed(() => {
      const total = countBy(order.value, (d) => d.kelas)
      const now = countBy(visible.value, (d) => d.kelas)
      const max = Math.max(1, ...total.values())
      return [...total.keys()].sort(byKind).map((kelas) => ({ kelas, n: now.get(kelas) ?? 0, max, ...classInfo(kelas) }))
    })
    function schedule() {
      clearTimeout(timer)
      if (!playing.value || !order.value.length) return
      const done = shown.value >= order.value.length
      timer = setTimeout(() => {
        shown.value = done ? 0 : Math.min(order.value.length, shown.value + step.value)
        schedule()
      }, done ? 3000 : shown.value ? 400 : 800)
    }
    const toggle = () => { playing.value = !playing.value; schedule() }
    watch(order, (list) => { shown.value = playing.value ? 0 : list.length; schedule() }, { immediate: true })
    onActivated(schedule)
    onDeactivated(() => clearTimeout(timer))
    onBeforeUnmount(() => clearTimeout(timer))
    return { shown, order, visible, rows, playing, toggle, KINDS }
  },
  template: `
    <div class="steps">
      <painted :photo="photo" :dets="visible" alt="Tahapan deteksi"/>
      <div class="steps__panel">
        <p><span>Jumlah deteksi <b>{{ shown }}/{{ order.length }}</b></span><tool-button :icon="playing ? 'pause' : 'play'" :label="playing ? 'Jeda animasi' : 'Putar animasi'" @click="toggle"/></p>
        <p v-if="!rows.length" class="muted">Tidak ada objek terdeteksi</p>
        <div v-for="r in rows" :key="r.kelas" class="bar bar--small"><span>{{ r.label }}</span><i><b :style="{ width: r.n / r.max * 100 + '%', background: KINDS[r.kind].color }"></b></i><em>{{ r.n }}</em></div>
      </div>
    </div>`,
}

/** Foto dengan kotak yang bisa ditunjuk, diperbesar, dan disaring dengan slider threshold sendiri. */
export const InteractivePlot = {
  components: { ToolButton },
  props: { photo: Object, analysis: Object },
  setup(props) {
    const steps = computed(() => thresholds(props.analysis.conf))
    const index = ref(0)
    const zoom = ref(1)
    const pan = ref([0, 0])
    const tip = ref(null)
    const view = ref(null)
    let drag = null
    watch(() => [props.photo, props.analysis.conf], () => { index.value = 0; tip.value = null; setZoom(1) })

    const limit = computed(() => steps.value[Math.min(index.value, steps.value.length - 1)])
    const size = (b) => (b[2] - b[0]) * (b[3] - b[1])
    const boxes = computed(() => {
      const { width, height } = props.photo.canvas
      return props.analysis.dets
        .filter((d) => d.conf >= limit.value)
        .sort((a, b) => size(b.box) - size(a.box))       // kotak kecil di atas supaya tetap bisa ditunjuk
        .map((d) => ({ d, style: {
          left: `${(100 * d.box[0]) / width}%`, top: `${(100 * d.box[1]) / height}%`,
          width: `${(100 * (d.box[2] - d.box[0])) / width}%`, height: `${(100 * (d.box[3] - d.box[1])) / height}%`,
          '--c': KINDS[d.kind].color,
        } }))
    })
    const bad = computed(() => boxes.value.filter((b) => b.d.kind === 'pelanggaran').length)

    const clampPan = ([x, y]) => {
      const { clientWidth: w, clientHeight: h } = view.value ?? { clientWidth: 0, clientHeight: 0 }
      return [Math.min(0, Math.max(w * (1 - zoom.value), x)), Math.min(0, Math.max(h * (1 - zoom.value), y))]
    }
    function setZoom(next, cx, cy) {
      next = Math.min(6, Math.max(1, next))
      cx ??= (view.value?.clientWidth ?? 0) / 2
      cy ??= (view.value?.clientHeight ?? 0) / 2
      const k = next / zoom.value
      const [x, y] = pan.value
      zoom.value = next
      pan.value = clampPan([cx - (cx - x) * k, cy - (cy - y) * k])
    }
    const local = (e) => { const r = view.value.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    const onDouble = (e) => (zoom.value > 1 ? setZoom(1) : setZoom(2.5, ...local(e)))
    function onDown(e) {
      if (zoom.value === 1) return
      drag = [e.clientX - pan.value[0], e.clientY - pan.value[1]]
      view.value.setPointerCapture(e.pointerId)
    }
    function onMove(e) {
      if (drag) pan.value = clampPan([e.clientX - drag[0], e.clientY - drag[1]])
      if (tip.value) tip.value = { ...tip.value, at: local(e) }
    }
    const onUp = () => { drag = null }
    const enter = (d, e) => { tip.value = { d, at: local(e) } }
    const tipStyle = computed(() => tip.value && {
      left: `${Math.max(0, Math.min(tip.value.at[0] + 14, view.value.clientWidth - 190))}px`,
      top: `${Math.max(0, Math.min(tip.value.at[1] + 14, view.value.clientHeight - 84))}px`,
    })
    return { steps, index, limit, boxes, bad, zoom, pan, tip, tipStyle, view, setZoom, onDouble, onDown, onMove, onUp, enter }
  },
  template: `
    <div class="iplot">
      <div ref="view" class="iplot__view" :class="{ 'is-zoomed': zoom > 1 }" :style="{ aspectRatio: photo.canvas.width + '/' + photo.canvas.height, '--ratio': photo.canvas.width / photo.canvas.height }"
           @dblclick="onDouble" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp">
        <div class="iplot__layer" :style="{ transform: 'translate(' + pan[0] + 'px,' + pan[1] + 'px) scale(' + zoom + ')', '--z': zoom }">
          <img :src="photo.url" alt="" draggable="false">
          <div v-for="b in boxes" :key="b.d.id" class="ibox" :style="b.style" @pointerenter="enter(b.d, $event)" @pointerleave="tip = null"></div>
        </div>
        <div v-if="tip" class="tip" :style="tipStyle">
          <b>{{ tip.d.label }}{{ tip.d.kind === 'pekerja' ? ' ' + tip.d.worker : '' }}</b>confidence {{ tip.d.conf.toFixed(2) }}
          <span v-if="tip.d.kind !== 'pekerja'">{{ tip.d.worker ? 'milik pekerja ' + tip.d.worker : 'di luar kotak pekerja' }}</span>
        </div>
      </div>
      <div class="iplot__bar">
        <label class="field"><span class="field__head">{{ boxes.length }} objek, {{ bad }} pelanggaran pada confidence ≥ {{ limit.toFixed(2) }}</span>
          <input type="range" min="0" :max="steps.length - 1" step="1" v-model.number="index" :style="{ '--fill': (steps.length > 1 ? index / (steps.length - 1) : 0) * 100 + '%' }"></label>
        <div class="iplot__tools"><tool-button icon="minus" label="Perkecil" @click="setZoom(zoom / 1.6)"/><tool-button icon="plus" label="Perbesar" @click="setZoom(zoom * 1.6)"/><tool-button icon="reset" label="Ukuran semula" @click="setZoom(1)"/></div>
      </div>
      <p class="muted">Geser slider, tunjuk kotak, atau klik dua kali untuk memperbesar.</p>
    </div>`,
}

export const ClassBars = {
  props: { analysis: Object },
  setup(props) {
    const rows = computed(() => {
      const counts = countBy(props.analysis?.dets ?? [], (d) => d.kelas)
      const max = Math.max(1, ...counts.values())
      return [...counts].sort((a, b) => byKind(a[0], b[0])).map(([kelas, n]) => ({ kelas, n, width: (100 * n) / max, ...classInfo(kelas) }))
    })
    return { rows, KINDS }
  },
  template: `
    <section class="card card--stack"><h2>Jumlah objek per kelas</h2>
      <p v-if="!rows.length" class="muted">{{ analysis ? 'Tidak ada objek terdeteksi.' : 'Grafik muncul setelah foto dideteksi.' }}</p>
      <div v-for="r in rows" :key="r.kelas" class="bar"><span>{{ r.label }}</span><i><b :style="{ width: r.width + '%', background: KINDS[r.kind].color }"></b></i><em>{{ r.n }}</em></div>
    </section>`,
}

export const WorkerTable = {
  props: { analysis: Object },
  setup() {
    const cell = (s) => (!s ? ['none', 'tidak terlihat'] : s.mixed ? ['mixed', 'cek manual'] : s.ok ? ['ok', 'dipakai'] : ['bad', 'tidak dipakai'])
    return { ITEMS, cell }
  },
  template: `
    <section class="card card--table"><header class="card__head"><h2>Kelengkapan APD per pekerja</h2></header>
      <div class="table-wrap" tabindex="0"><table class="table">
        <thead><tr><th scope="col">Pekerja</th><th v-for="i in ITEMS" :key="i.key" scope="col">{{ i.label }}</th></tr></thead>
        <tbody>
          <tr v-for="w in analysis.workers" :key="w.no"><th scope="row">Pekerja {{ w.no }}</th>
            <td v-for="i in ITEMS" :key="i.key"><span class="state" :class="'state--' + cell(w.items[i.key])[0]">{{ cell(w.items[i.key])[1] }}</span></td></tr>
          <tr v-if="!analysis.workers.length"><td :colspan="ITEMS.length + 1">Tidak ada pekerja yang terdeteksi</td></tr>
        </tbody>
      </table></div>
    </section>`,
}

export const Explanation = {
  props: { analysis: Object },
  setup: (props) => ({ e: computed(() => explain(props.analysis)) }),
  template: `
    <section class="card card--stack prose"><h2>Penjelasan</h2>
      <p>{{ e.ringkasan }}</p>
      <template v-if="e.pekerja.length"><h3>Ringkasan per pekerja</h3><ul><li v-for="x in e.pekerja" :key="x">{{ x }}</li></ul></template>
      <template v-if="e.alasan.length"><h3>Alasan</h3><ul><li v-for="x in e.alasan" :key="x">{{ x }}</li></ul></template>
      <template v-if="e.catatan.length"><h3>Catatan</h3><ul><li v-for="x in e.catatan" :key="x">{{ x }}</li></ul></template>
    </section>`,
}

export const ObjectTable = {
  props: { analysis: Object },
  setup: () => ({ KINDS }),
  template: `
    <section class="card card--table"><header class="card__head"><h2>Daftar objek</h2><span class="muted">{{ analysis.dets.length }} objek</span></header>
      <div class="table-wrap table-wrap--tall" tabindex="0"><table class="table">
        <thead><tr><th scope="col">No</th><th scope="col">Objek</th><th scope="col">Kategori</th><th scope="col">Pekerja</th><th scope="col" class="num">Confidence</th></tr></thead>
        <tbody><tr v-for="d in analysis.dets" :key="d.id"><td class="mono">{{ d.id }}</td><td>{{ d.label }}</td>
          <td><span class="kind" :style="{ '--c': KINDS[d.kind].color }">{{ KINDS[d.kind].label }}</span></td><td class="mono">{{ d.worker ?? '-' }}</td><td class="num">{{ d.conf.toFixed(2) }}</td></tr>
          <tr v-if="!analysis.dets.length"><td colspan="5">Tidak ada objek terdeteksi</td></tr></tbody>
      </table></div>
    </section>`,
}
