// Halaman Hasil Uji: hasil YOLO11s pada 200 foto test.

import { Hero, Icon } from './components.js'
import { AP, COMPLIANT, METRICS, VIOLATING, YOLO } from './metrics.js'

const id = (v, digits) => v.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })

export const ResultsView = {
  components: { Hero, Icon },
  setup: () => ({
    VIOLATING, COMPLIANT, YOLO,
    missed: VIOLATING - YOLO.caught,
    share: id(YOLO.caught / VIOLATING * 100, 1),
    rows: METRICS.map(([key, label, digits, meaning]) => ({ label, value: id(YOLO[key], digits), meaning })),
    classes: AP.map(([name, v]) => ({ name, v, text: id(v, 2), bad: name.startsWith('no_') })),
  }),
  template: `
    <hero eyebrow="Hasil uji · YOLO11s" title="Seberapa andal YOLO11s mengenali pelanggaran APD?"
          :text="'Hasil dari notebook pada ' + (VIOLATING + COMPLIANT) + ' foto test: ' + VIOLATING + ' berisi pelanggaran dan ' + COMPLIANT + ' patuh.'">
      <div class="figure"><b>{{ VIOLATING + COMPLIANT }}</b><span>foto test</span></div>
      <div class="figure"><b class="is-bad">{{ VIOLATING }}</b><span>berisi pelanggaran</span></div>
      <div class="figure"><b class="is-ok">{{ COMPLIANT }}</b><span>patuh</span></div>
    </hero>

    <section class="block">
      <header class="block__head"><h2>Foto pelanggaran: tertangkap dan lolos</h2><ul class="legend"><li style="--c: #22C55E">Tertangkap</li><li style="--c: #EF4444">Lolos</li></ul></header>
      <div class="halves halves--tight">
        <article class="card card--stack">
          <div class="models__figures"><div><b class="is-ok">{{ YOLO.caught }}</b><span>tertangkap</span></div><div><b class="is-bad">{{ missed }}</b><span>lolos</span></div><div><b>{{ YOLO.falseAlarm }}</b><span>alarm palsu</span></div></div>
          <div class="dots" role="img" :aria-label="YOLO.caught + ' tertangkap, ' + missed + ' lolos dari ' + VIOLATING + ' foto pelanggaran'"><i v-for="n in VIOLATING" :key="n" :class="{ 'is-missed': n > YOLO.caught }"></i></div>
        </article>
        <article class="card card--stack reading">
          <h3>Cara membacanya</h3>
          <p><b>{{ share }}% foto pelanggaran tertangkap</b>, yaitu {{ YOLO.caught }} dari {{ VIOLATING }} foto.</p>
          <p><b>{{ missed }} foto pelanggaran lolos</b>, jadi pemeriksaan oleh pengawas K3 tetap diperlukan.</p>
          <p><b>Jarang salah alarm:</b> hanya {{ YOLO.falseAlarm }} dari {{ COMPLIANT }} foto patuh yang keliru ditandai melanggar.</p>
        </article>
      </div>
    </section>

    <section class="card card--table">
      <header class="card__head"><h2>Akurasi dan efisiensi</h2></header>
      <div class="table-wrap" tabindex="0"><table class="table table--metrics">
        <thead><tr><th scope="col">Metrik</th><th scope="col" class="num">Nilai</th><th scope="col">Artinya</th></tr></thead>
        <tbody><tr v-for="r in rows" :key="r.label"><th scope="row">{{ r.label }}</th><td class="num is-best">{{ r.value }}</td><td>{{ r.meaning }}</td></tr></tbody>
      </table></div>
    </section>

    <section class="card card--stack">
      <header class="card__head"><h2>AP@0.5:0.95 per kelas</h2></header>
      <div class="ap"><div v-for="c in classes" :key="c.name" class="ap__class"><span :class="{ 'is-bad': c.bad }">{{ c.name }}</span>
        <div><p><i :style="{ width: c.v * 85 + '%', background: '#FFC21A' }"></i>{{ c.text }}</p></div></div></div>
      <p class="muted">Makin panjang makin akurat. Kelas berawalan <code class="is-bad">no_</code> adalah pelanggaran dan lebih sulit dikenali, terutama <code>no_goggle</code>.</p>
    </section>

    <p class="note"><icon name="info"/><span>Notebook training dan evaluasi ada di <a href="https://github.com/mhdalfarisy/UAS-Computer-Vision-S2">repository UAS-Computer-Vision-S2</a>.</span></p>`,
}
