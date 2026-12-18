// Halaman Data & Training: dataset, pembagian data, pengaturan training, dan kurva belajar.
// Angka dataset dihitung dari file label. Kurva dan pengaturan dibaca dari log training (results.csv dan args.yaml).

import { computed, ref } from '../vendor/vue.js'
import { Hero } from './components.js'

const num = (v, d = 0) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })

// [kelas, latih, validasi, uji]
export const CLASSES = [
  ['boots', 1738, 265, 481], ['Person', 1680, 282, 481], ['gloves', 1330, 218, 381], ['vest', 1263, 213, 340],
  ['helmet', 1098, 184, 294], ['no_gloves', 711, 128, 203], ['no_helmet', 535, 99, 179], ['goggles', 515, 97, 139],
  ['no_boots', 462, 107, 178], ['no_vest', 376, 61, 130], ['forklift', 233, 42, 73], ['no_goggle', 225, 40, 82],
].map(([name, ...n]) => ({ name, n, total: n[0] + n[1] + n[2], bad: name.startsWith('no_') }))
export const MOST = CLASSES[0].total
const SUMS = [0, 1, 2].map((i) => CLASSES.reduce((s, c) => s + c.n[i], 0))

export const PHOTOS = [
  ['data-1', 'Dekat dan ramai', 'Enam pekerja. Ada yang lengkap, ada yang tanpa helm, rompi, atau kacamata.'],
  ['data-2', 'Banyak pelanggaran', 'Satu pekerja tanpa helm, kacamata, rompi, sarung tangan, dan sepatu keselamatan.'],
  ['data-3', 'Jauh', 'Pekerja tampak kecil, sehingga APD-nya jauh lebih sulit dilihat.'],
]
export const SPLITS = [
  ['680', 'Data latih', '#FFC21A', 'Dipakai model untuk belajar. Ini 85% dari 800 foto latih bawaan dataset.'],
  ['120', 'Data validasi', '#7DB3FF', 'Dipakai selama training untuk memilih bobot terbaik. Ini 15% sisanya, dipilih acak dengan seed 42.'],
  ['200', 'Data uji', '#4ADE80', 'Hanya dipakai di akhir. Model tidak pernah melihat foto ini saat training.'],
]
export const SETTINGS = [
  ['Bobot awal', 'yolo11s.pt (COCO)', 'Model tidak mulai dari nol. Bobot yang sudah mengenal objek umum dilatih lagi untuk APD (transfer learning).'],
  ['Ukuran gambar', '640 × 640', 'Semua foto disamakan ukurannya sebelum masuk model.'],
  ['Epoch', '50', 'Model mempelajari seluruh 680 foto latih sebanyak 50 putaran.'],
  ['Batch size', '16', 'Bobot diperbarui setiap 16 foto.'],
  ['Learning rate', 'maks. 0,0006', 'Besar langkah tiap perbaikan bobot. Naik pelan pada 3 epoch pertama, lalu turun sampai akhir.'],
  ['Early stopping', 'patience 20', 'Training berhenti jika 20 epoch berturut-turut tidak membaik. Di sini tidak sampai terpicu.'],
  ['Seed', '42', 'Pengacakan dikunci supaya percobaan bisa diulang.'],
  ['Perangkat', 'GPU Tesla T4', 'Di Google Colab, sekitar 13 menit untuk 50 epoch.'],
]
export const AUGMENTS = [
  ['Mosaic', 'Empat foto digabung jadi satu, supaya model terbiasa dengan objek kecil dan latar yang beragam. Dimatikan pada 10 epoch terakhir.'],
  ['Cermin kiri-kanan', 'Peluang 50%.'],
  ['Perbesar, perkecil, dan geser', 'Skala sampai ±50%, geser sampai ±10%.'],
  ['Warna dan terang', 'Rona ±1,5%, kejenuhan ±70%, kecerahan ±40%, meniru perbedaan cahaya di lapangan.'],
]

export const CURVES = [
  { title: 'Akurasi pada data validasi', note: 'Makin tinggi makin baik', min: 0.3, max: 0.9, ticks: [0.3, 0.5, 0.7, 0.9],
    text: 'Naik cepat pada 10 epoch pertama, lalu melandai. Nilai terbaik mAP@0.5:0.95 adalah 0,608 pada epoch 50, dan bobot epoch itulah yang dipakai di website.',
    series: [
      { name: 'mAP@0.5', color: '#C98F00', v: [.568, .678, .687, .703, .716, .735, .743, .757, .753, .758, .748, .757, .770, .777, .772, .774, .781, .791, .788, .787, .778, .790, .790, .784, .798, .792, .799, .807, .801, .805, .807, .802, .798, .804, .806, .804, .798, .808, .810, .804, .800, .815, .810, .812, .805, .809, .807, .814, .805, .807] },
      { name: 'mAP@0.5:0.95', color: '#3B82F6', v: [.386, .468, .466, .489, .499, .512, .515, .531, .535, .543, .530, .550, .549, .557, .557, .560, .565, .565, .568, .566, .566, .577, .576, .568, .572, .582, .576, .588, .586, .590, .583, .589, .589, .595, .596, .593, .592, .601, .599, .597, .598, .599, .600, .604, .602, .606, .607, .605, .604, .608] },
    ] },
  { title: 'Kesalahan letak kotak (box loss)', note: 'Makin rendah makin baik', min: 0.5, max: 1.1, ticks: [0.5, 0.7, 0.9, 1.1],
    text: 'Loss validasi terus turun sampai akhir, jadi tidak tampak tanda overfitting yang berarti. Loss latih turun lebih tajam mulai epoch 41 karena mosaic dimatikan.',
    series: [
      { name: 'Latih', color: '#C98F00', v: [1.082, .975, .956, .934, .922, .919, .912, .888, .881, .855, .844, .824, .827, .815, .815, .800, .810, .781, .787, .772, .765, .759, .741, .745, .746, .748, .720, .726, .721, .698, .700, .689, .695, .698, .678, .682, .678, .691, .679, .661, .633, .618, .620, .607, .604, .604, .589, .582, .587, .580] },
      { name: 'Validasi', color: '#3B82F6', v: [.892, .910, .909, .896, .866, .833, .833, .817, .820, .794, .809, .772, .785, .758, .771, .763, .753, .756, .752, .750, .729, .725, .741, .736, .731, .716, .731, .707, .714, .715, .714, .706, .697, .696, .700, .696, .696, .683, .684, .681, .682, .688, .676, .680, .675, .677, .675, .674, .671, .668] },
    ] },
]
const TABLE_EPOCHS = [1, 10, 20, 30, 40, 50]

/** Grafik garis per epoch. Arahkan kursor atau sentuh untuk membaca angkanya. */
const EpochChart = {
  props: { chart: Object },
  setup(props) {
    const at = ref(null)
    const LEFT = 44, RIGHT = 584, TOP = 12, BOTTOM = 228
    const count = props.chart.series[0].v.length
    const x = (i) => LEFT + i / (count - 1) * (RIGHT - LEFT)
    const y = (v) => BOTTOM - (v - props.chart.min) / (props.chart.max - props.chart.min) * (BOTTOM - TOP)
    const lines = props.chart.series.map((s) => ({ ...s, d: 'M' + s.v.map((v, i) => x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('L') }))
    const move = (e) => {
      const r = e.currentTarget.getBoundingClientRect()
      at.value = Math.max(0, Math.min(count - 1, Math.round(((e.clientX - r.left) / r.width * 600 - LEFT) / (RIGHT - LEFT) * (count - 1))))
    }
    const tip = computed(() => ({ [at.value > count / 2 ? 'right' : 'left']: `calc(${at.value > count / 2 ? 100 - x(at.value) / 6 : x(at.value) / 6}% + 12px)` }))
    return { at, lines, x, y, move, tip, num, LEFT, RIGHT, TOP, BOTTOM, EPOCHS: [1, 10, 20, 30, 40, 50], TABLE_EPOCHS }
  },
  template: `
    <article class="box"><div><h3>{{ chart.title }}</h3><small>{{ chart.note }}</small></div>
      <ul class="legend"><li v-for="s in lines" :key="s.name" :style="{ '--c': s.color }">{{ s.name }}</li></ul>
      <div class="plot" @pointermove="move" @pointerdown="move" @pointerleave="at = null">
        <svg viewBox="0 0 600 260" role="img" :aria-label="chart.title + ' per epoch. Angkanya ada di tabel di bawah grafik.'">
          <g v-for="t in chart.ticks" :key="t"><path class="plot__grid" :d="'M' + LEFT + ' ' + y(t) + 'H' + RIGHT"/><text :x="LEFT - 8" :y="y(t) + 4" text-anchor="end">{{ num(t, 1) }}</text></g>
          <text v-for="e in EPOCHS" :key="e" :x="x(e - 1)" y="250" text-anchor="middle">{{ e === 1 ? 'epoch 1' : e }}</text>
          <path v-for="s in lines" :key="s.name" class="plot__line" :d="s.d" :stroke="s.color"/>
          <g v-if="at !== null"><path class="plot__cursor" :d="'M' + x(at) + ' ' + TOP + 'V' + BOTTOM"/><circle v-for="s in lines" :key="s.name" :cx="x(at)" :cy="y(s.v[at])" r="5" :fill="s.color"/></g></svg>
        <div v-if="at !== null" class="plot__tip" :style="tip"><b>Epoch {{ at + 1 }}</b><span v-for="s in lines" :key="s.name"><i :style="{ background: s.color }"></i>{{ s.name }} <em>{{ num(s.v[at], 3) }}</em></span></div></div>
      <p>{{ chart.text }}</p>
      <details class="numbers"><summary>Lihat angkanya</summary><div class="table-wrap" tabindex="0"><table class="table"><thead><tr><th scope="col">Epoch</th><th v-for="s in lines" :key="s.name" scope="col" class="num">{{ s.name }}</th></tr></thead>
        <tbody><tr v-for="e in TABLE_EPOCHS" :key="e"><th scope="row">{{ e }}</th><td v-for="s in lines" :key="s.name" class="num">{{ num(s.v[e - 1], 3) }}</td></tr></tbody></table></div></details></article>`,
}

export const TrainingView = {
  components: { Hero, EpochChart },
  setup: () => ({ CLASSES, MOST, SUMS, PHOTOS, SPLITS, SETTINGS, AUGMENTS, CURVES, num }),
  template: `
    <hero eyebrow="Data & training · YOLO11s" title="Dari mana model belajar mengenali APD?"
          text="Halaman ini menjelaskan foto yang dipakai, cara membaginya, pengaturan training, dan bagaimana kemampuan model naik dari epoch ke epoch.">
      <div class="figure"><b>1.000</b><span>foto</span></div><div class="figure"><b>14.863</b><span>kotak berlabel</span></div><div class="figure"><b>12</b><span>kelas</span></div>
    </hero>

    <section class="card card--stack lesson" aria-labelledby="dataset">
      <header><span class="eyebrow">Dataset</span><h2 id="dataset" class="big">Construction-PPE dari Ultralytics</h2>
        <p>Dataset terbuka berlisensi CC BY 4.0 berisi foto konstruksi, gudang, dan bengkel. Isinya gabungan foto yang dikumpulkan dan gambar hasil generate, dengan label yang diperiksa manusia (Ultralytics, 2026). Labelnya mencakup APD yang dipakai dan APD yang <b>tidak</b> dipakai, jadi model bisa langsung menebak pelanggaran.</p></header>
      <div class="shots__row shots__row--3 shots"><figure v-for="p in PHOTOS" :key="p[0]">
        <a :href="'img/uji/' + p[0] + '.jpg'" target="_blank" rel="noopener" :aria-label="'Perbesar foto ' + p[1]"><img :src="'img/uji/' + p[0] + '.jpg'" width="960" height="540" loading="lazy" :alt="p[1] + '. ' + p[2]"></a>
        <figcaption><b>{{ p[1] }}</b><span>{{ p[2] }}</span></figcaption></figure></div>
      <ul class="legend"><li style="--c: #3B82F6">Pekerja</li><li style="--c: #22C55E">APD dipakai</li><li style="--c: #EF4444">Pelanggaran</li></ul>
      <p class="muted">Contoh foto latih dengan kotak label aslinya, bukan tebakan model. Foto: Ultralytics Construction-PPE (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>), diberi kotak dan dipotong.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="sebaran">
      <header><span class="eyebrow">Sebaran kelas</span><h2 id="sebaran" class="big">Jumlah data tiap kelas tidak seimbang</h2>
        <p>Kelas <code>boots</code> punya {{ num(CLASSES[0].total) }} contoh, sedangkan <code class="is-bad">no_goggle</code> hanya {{ num(CLASSES[11].total) }}, sekitar 7 kali lebih sedikit. Contoh yang sedikit membuat kelas lebih sulit dipelajari.</p></header>
      <div class="table-wrap" tabindex="0"><table class="table spread">
        <thead><tr><th scope="col">Kelas</th><th scope="col">Jumlah objek</th><th scope="col" class="num">Total</th><th scope="col" class="num">Latih</th><th scope="col" class="num">Validasi</th><th scope="col" class="num">Uji</th></tr></thead>
        <tbody><tr v-for="c in CLASSES" :key="c.name"><th scope="row"><code :class="{ 'is-bad': c.bad }">{{ c.name }}</code></th><td><i :style="{ width: c.total / MOST * 100 + '%', background: c.bad ? '#EF4444' : '#C98F00' }"></i></td><td class="num is-total">{{ num(c.total) }}</td><td v-for="(n, i) in c.n" :key="i" class="num">{{ num(n) }}</td></tr>
          <tr><th scope="row">Jumlah</th><td></td><td class="num is-total">14.863</td><td v-for="(n, i) in SUMS" :key="i" class="num">{{ num(n) }}</td></tr></tbody></table></div>
      <p class="muted">Merah = kelas pelanggaran. Sekitar 32% objek berukuran kecil menurut standar COCO, yaitu kurang dari 32×32 piksel pada foto bersisi terpanjang 1.024 piksel.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="bagi">
      <header><span class="eyebrow">Pembagian data</span><h2 id="bagi" class="big">Belajar, memilih, lalu diuji</h2>
        <p>Dataset aslinya hanya punya 800 foto latih dan 200 foto validasi. Dalam penelitian ini, 200 foto validasi itu dijadikan data uji, lalu sebagian foto latih dipisahkan untuk validasi.</p></header>
      <div class="models dims--three"><article v-for="s in SPLITS" :key="s[1]" class="box" :style="{ borderTop: '3px solid ' + s[2] }"><b :style="{ color: s[2] }">{{ s[0] }}</b><h3>{{ s[1] }}</h3><p>{{ s[3] }}</p></article></div>
      <p class="muted"><b>Pemeriksaan kebocoran data:</b> file semua foto dibandingkan, dan tidak ada foto uji yang sama atau nyaris sama dengan foto latih maupun validasi. Jadi model tidak diuji dengan foto yang sudah pernah dipelajarinya.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="atur">
      <header><span class="eyebrow">Pengaturan training</span><h2 id="atur" class="big">Bagaimana YOLO11s dilatih?</h2>
        <p>Pengaturannya dibaca dari log training. Selain yang ada di tabel, nilainya memakai bawaan Ultralytics.</p></header>
      <div class="compare"><table><caption class="papers__title">Pengaturan utama</caption><thead><tr><th scope="col">Pengaturan</th><th scope="col">Nilai</th><th scope="col">Artinya</th></tr></thead>
        <tbody><tr v-for="s in SETTINGS" :key="s[0]"><th scope="row">{{ s[0] }}</th><td><code>{{ s[1] }}</code></td><td class="is-soft">{{ s[2] }}</td></tr></tbody></table></div>
      <div class="halves halves--tight">
        <article class="box"><h3>Augmentasi: foto diubah-ubah saat latihan</h3><p>Dengan hanya 680 foto latih, model mudah menghafal. Karena itu fotonya diubah secara acak setiap kali dipakai.</p>
          <ul class="points"><li v-for="a in AUGMENTS" :key="a[0]"><b>{{ a[0] }}.</b> {{ a[1] }}</li></ul></article>
        <figure class="box shots mosaic"><a href="img/uji/mosaic.jpg" target="_blank" rel="noopener" aria-label="Perbesar contoh mosaic"><img src="img/uji/mosaic.jpg" width="960" height="540" loading="lazy" alt="Empat foto berbeda digabung menjadi satu gambar latihan dengan kotak label"></a>
          <figcaption><b>Contoh mosaic dari training ini</b><span>Empat foto menjadi satu gambar latihan. Angka pada kotak adalah nomor kelas, misalnya 10 untuk forklift.</span></figcaption></figure>
      </div>
    </section>

    <section class="card card--stack lesson" aria-labelledby="kurva">
      <header><span class="eyebrow">Proses belajar</span><h2 id="kurva" class="big">Kemampuan model dari epoch ke epoch</h2>
        <p>Arahkan kursor ke grafik untuk membaca angka tiap epoch.</p></header>
      <div class="halves halves--tight"><epoch-chart v-for="c in CURVES" :key="c.title" :chart="c"/></div>
    </section>

    <p class="note"><span>Selanjutnya: <a href="#hasil">lihat hasil uji pada 200 foto yang belum pernah dilihat model</a>.</span></p>`,
}
