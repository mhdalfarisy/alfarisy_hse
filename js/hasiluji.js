// Halaman Hasil Uji: perbandingan resmi tiga model pada 200 foto test.

import { Hero, Icon } from './components.js'
import { AP, COMPLIANT, METRICS, MODELS, VIOLATING } from './metrics.js'

const COLORS = { 'RT-DETR-L': '#5EC8D8', YOLO11s: '#FFC21A', 'Faster R-CNN': '#B48CFF' }
const BADGES = { 'RT-DETR-L': 'Paling aman', YOLO11s: 'Paling ringan' }

export const ResultsView = {
  components: { Hero, Icon },
  setup() {
    const cards = MODELS.map((m) => ({ ...m, color: COLORS[m.name], badge: BADGES[m.name], missed: VIOLATING - m.caught }))
    const rows = METRICS.map((metric) => {
      const values = MODELS.map((m) => m[metric.key])
      const best = Math[metric.best](...values)
      return { label: metric.label, cells: values.map((v) => ({ text: v.toFixed(metric.digits), best: v === best })) }
    })
    const classes = AP.map(([name, ...values]) => ({ name, bad: name.startsWith('no_'), bars: values.map((v, i) => ({ v, color: cards[i].color, model: cards[i].name })) }))
    return { VIOLATING, COMPLIANT, cards, rows, classes }
  },
  template: `
    <hero eyebrow="Hasil uji · 3 model" title="Model mana yang paling aman untuk K3 tambang?"
          :text="'Hasil resmi dari notebook utama pada ' + (VIOLATING + COMPLIANT) + ' foto test: ' + VIOLATING + ' berisi pelanggaran dan ' + COMPLIANT + ' patuh.'">
      <div class="figure"><b>{{ VIOLATING + COMPLIANT }}</b><span>foto test</span></div>
      <div class="figure"><b class="is-bad">{{ VIOLATING }}</b><span>berisi pelanggaran</span></div>
      <div class="figure"><b class="is-ok">{{ COMPLIANT }}</b><span>patuh</span></div>
    </hero>

    <section class="block">
      <header class="block__head"><h2>Foto pelanggaran: tertangkap dan lolos</h2><ul class="legend"><li style="--c: #22C55E">Tertangkap</li><li style="--c: #EF4444">Lolos</li></ul></header>
      <div class="models">
        <article v-for="m in cards" :key="m.name" class="card card--stack" :style="{ borderTop: '3px solid ' + m.color }">
          <header class="card__head"><h3>{{ m.name }}</h3><span v-if="m.badge" class="chip">{{ m.badge }}</span></header>
          <div class="models__figures"><div><b class="is-ok">{{ m.caught }}</b><span>tertangkap</span></div><div><b class="is-bad">{{ m.missed }}</b><span>lolos</span></div><div><b>{{ m.falseAlarm }}</b><span>alarm palsu</span></div></div>
          <div class="dots" role="img" :aria-label="m.name + ': ' + m.caught + ' tertangkap, ' + m.missed + ' lolos dari ' + VIOLATING + ' foto pelanggaran'"><i v-for="n in VIOLATING" :key="n" :class="{ 'is-missed': n > m.caught }"></i></div>
        </article>
      </div>
      <p class="note note--yellow"><icon name="shield"/><span><b>RT-DETR-L paling aman untuk K3</b> karena paling sedikit meloloskan pelanggaran. <b>YOLO11s paling ringan</b> dan paling jarang salah alarm.</span></p>
    </section>

    <section class="card card--table">
      <header class="card__head"><h2>Akurasi dan efisiensi</h2><span class="muted"><em class="star">★</em> = terbaik per baris</span></header>
      <div class="table-wrap" tabindex="0"><table class="table table--metrics">
        <thead><tr><th scope="col">Metrik</th><th v-for="m in cards" :key="m.name" scope="col" class="num" :style="{ color: m.color }">{{ m.name }}</th></tr></thead>
        <tbody><tr v-for="r in rows" :key="r.label"><th scope="row">{{ r.label }}</th><td v-for="(c, i) in r.cells" :key="i" class="num" :class="{ 'is-best': c.best }">{{ c.text }}{{ c.best ? ' ★' : '' }}</td></tr></tbody>
      </table></div>
    </section>

    <section class="card card--stack">
      <header class="card__head"><h2>AP@0.5:0.95 per kelas</h2><ul class="legend"><li v-for="m in cards" :key="m.name" :style="{ '--c': m.color }">{{ m.name }}</li></ul></header>
      <div class="ap"><div v-for="c in classes" :key="c.name" class="ap__class"><span :class="{ 'is-bad': c.bad }">{{ c.name }}</span>
        <div><p v-for="b in c.bars" :key="b.model" :title="b.model + ', ' + c.name + ': ' + b.v.toFixed(3)"><i :style="{ width: b.v * 85 + '%', background: b.color }"></i>{{ b.v.toFixed(2) }}</p></div></div></div>
      <p class="muted">Kelas berawalan <code class="is-bad">no_</code> adalah pelanggaran. Kelas ini paling sulit dikenali oleh ketiga model, terutama <code>no_goggle</code>.</p>
    </section>

    <p class="note"><icon name="info"/><span>Website ini hanya menjalankan YOLO11s. RT-DETR-L, Faster R-CNN, dan perbandingan langsung antar model tersedia di versi FastAPI pada <a href="https://github.com/mhdalfarisy/UAS-Computer-Vision-S2">repository UAS-Computer-Vision-S2</a>.</span></p>`,
}
