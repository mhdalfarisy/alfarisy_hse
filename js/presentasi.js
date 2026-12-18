// Mode presentasi: slide layar penuh yang mengikuti urutan bab laporan.
// Angka dan teks diambil dari halaman lain, jadi slide selalu sama dengan isi website.

import { computed, nextTick, onBeforeUnmount, onMounted, ref } from '../vendor/vue.js'
import { STAGES } from './arsitektur.js'
import { Icon } from './components.js'
import { CONCLUSIONS, NEXT, SIZES } from './hasiluji.js'
import { CASES, EVIDENCE, GOALS, MAX_CASES } from './home.js'
import { AP, COMPLIANT, VIOLATING, YOLO } from './metrics.js'
import { CONCEPT, LAYERS, PARTS, TOTAL } from './teori.js'
import { CURVES, SETTINGS, SPLITS } from './training.js'

const id = (v, d = 0) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
const pct = (a, b, d = 1) => id(a / b * 100, d) + '%'

// Judul tiap slide, dipakai juga untuk daftar slide. [bab, judul]
const SLIDES = [
  ['UAS Computer Vision', 'Judul'],
  ['Bab I · Pendahuluan', 'Latar belakang'],
  ['Bab I · Pendahuluan', 'Dasar dari jurnal HSE'],
  ['Bab I · Pendahuluan', 'Rumusan masalah'],
  ['Bab II · Teori', 'Cara kerja YOLO'],
  ['Bab II · Teori', 'Arsitektur YOLO11s'],
  ['Bab II · Teori', 'Satu foto melewati model'],
  ['Bab III · Metodologi', 'Dataset'],
  ['Bab III · Metodologi', 'Training'],
  ['Bab IV · Hasil', 'Pengecekan kepatuhan'],
  ['Bab IV · Hasil', 'Akurasi dan efisiensi'],
  ['Bab IV · Hasil', 'Analisis kesalahan'],
  ['Bab IV · Implementasi', 'Alur sistem di website'],
  ['Bab IV · Implementasi', 'Demo'],
  ['Bab V · Penutup', 'Kesimpulan dan saran'],
  ['Penutup', 'Terima kasih'],
].map(([chapter, title], n) => ({ chapter, title, n }))

const MISSED = VIOLATING - YOLO.caught
const CLEAN = COMPLIANT - YOLO.falseAlarm
const PART_ROWS = PARTS.map((p, i) => ({ ...p, count: LAYERS.filter((l) => l.part === i).length }))
const NUMBERS = [
  [id(YOLO.map50, 3), 'mAP@0.5'], [id(YOLO.map, 3), 'mAP@0.5:0.95'], [id(YOLO.precision, 3), 'Precision'], [id(YOLO.recall, 3), 'Recall'],
]
const SPEED = [
  [id(YOLO.ms, 1) + ' ms', 'per foto di GPU T4'], [id(YOLO.fps) + ' FPS', 'di atas 30 FPS video'], [id(YOLO.params, 1) + ' jt', 'parameter'], [id(YOLO.size, 1) + ' MB', 'ukuran file'],
]
const CLASSES = AP.map(([name, v]) => ({ name, v, text: id(v, 2), bad: name.startsWith('no_') }))
const SMALL = SIZES[1].rows.map(([size, found, all]) => ({ size, found, all, share: found / all }))

// Grafik akurasi validasi per epoch.
const CHART = (() => {
  const c = CURVES[0], L = 40, R = 520, T = 10, B = 190
  const x = (i, n) => L + i / (n - 1) * (R - L), y = (v) => B - (v - c.min) / (c.max - c.min) * (B - T)
  return {
    lines: c.series.map((s) => ({ name: s.name, color: s.color, d: 'M' + s.v.map((v, i) => x(i, s.v.length).toFixed(1) + ' ' + y(v).toFixed(1)).join('L') })),
    ticks: c.ticks.map((t) => ({ t: id(t, 1), y: y(t) })), epochs: [1, 10, 20, 30, 40, 50].map((e) => ({ e, x: x(e - 1, 50) })), L, R,
  }
})()

export const SlideShow = {
  components: { Icon },
  emits: ['close', 'go'],
  setup(_, { emit }) {
    const at = ref(0)
    const scale = ref(1)
    const root = ref(null)
    const full = ref(false)
    const slide = computed(() => SLIDES[at.value])
    const go = (n) => { at.value = Math.max(0, Math.min(SLIDES.length - 1, n)) }
    const fit = () => { scale.value = Math.min(innerWidth / 1280, (innerHeight - 52) / 720) }
    const close = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); emit('close') }
    const toggleFull = () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      else root.value?.requestFullscreen?.().catch(() => {})
    }
    const open = (hash) => { close(); emit('go', hash) }

    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const keys = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, Enter: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1, Backspace: -1 }
      if (e.key in keys) { e.preventDefault(); go(at.value + keys[e.key]) }
      else if (e.key === 'Home') { e.preventDefault(); go(0) }
      else if (e.key === 'End') { e.preventDefault(); go(SLIDES.length - 1) }
      else if (e.key === 'f' || e.key === 'F') toggleFull()
      else if (e.key === 'Escape' && !document.fullscreenElement) close()
    }
    let startX = null
    const touchStart = (e) => { startX = e.touches[0].clientX }
    const touchEnd = (e) => {
      if (startX === null) return
      const dx = e.changedTouches[0].clientX - startX
      if (Math.abs(dx) > 50) go(at.value + (dx < 0 ? 1 : -1))
      startX = null
    }
    const onFull = () => { full.value = !!document.fullscreenElement; fit() }

    onMounted(async () => {
      fit()
      addEventListener('resize', fit)
      addEventListener('keydown', onKey)
      document.addEventListener('fullscreenchange', onFull)
      document.body.style.overflow = 'hidden'
      await nextTick()
      root.value?.focus()
      root.value?.requestFullscreen?.().catch(() => {})
    })
    onBeforeUnmount(() => {
      removeEventListener('resize', fit)
      removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFull)
      document.body.style.overflow = ''
    })

    return {
      SLIDES, CASES, MAX_CASES, EVIDENCE, GOALS, CONCEPT, PART_ROWS, TOTAL: id(TOTAL), LAYER_COUNT: LAYERS.length, SPLITS, SETTINGS: SETTINGS.slice(0, 4).concat(SETTINGS.slice(7)),
      CHART, NUMBERS, SPEED, CLASSES, SMALL, STAGES: STAGES.slice(0, 6), CONCLUSIONS, NEXT: NEXT.slice(0, 3), YOLO, VIOLATING, COMPLIANT, MISSED, CLEAN,
      at, slide, scale, root, full, go, close, toggleFull, open, touchStart, touchEnd, id, pct,
    }
  },
  template: `
    <div ref="root" class="deck" tabindex="-1" role="dialog" aria-modal="true" aria-label="Presentasi" @touchstart.passive="touchStart" @touchend="touchEnd">
      <div class="deck__room">
        <article class="deck__slide" :style="{ transform: 'translate(-50%, -50%) scale(' + scale + ')' }" :aria-label="'Slide ' + (at + 1) + ' dari ' + SLIDES.length + ': ' + slide.title">
          <transition name="deck" mode="out-in"><div :key="at" class="deck__body" :class="'deck__body--' + at">

            <template v-if="at === 0">
              <div class="deck__cover">
                <div><span class="eyebrow">UAS Computer Vision · S-2 Magister Teknik Informatika</span>
                  <h1>Deteksi Alat Pelindung Diri (APD) di Area Pertambangan dengan YOLO11s</h1>
                  <p>Model deteksi objek yang mengenali APD dan pelanggarannya dari foto atau kamera, langsung di browser.</p>
                  <dl><div><dt>Nama</dt><dd>Muhammad Al farisy</dd></div><div><dt>NIM</dt><dd>251012000019</dd></div><div><dt>Program studi</dt><dd>S-2 Magister Teknik Informatika, Universitas Pamulang</dd></div></dl></div>
                <figure><img src="img/teori/head-sesudah.jpg" alt="Hasil deteksi YOLO11s: tiga pekerja dengan kotak APD, satu pekerja tanpa helm ditandai merah"><figcaption>Hasil model pada foto contoh: 24 objek, satu pelanggaran tanpa helm.</figcaption></figure>
              </div>
            </template>

            <template v-else-if="at === 1">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Pengawasan APD masih manual, padahal kecelakaan kerja tinggi</h2></header>
              <div class="deck__two">
                <ul class="deck__points">
                  <li><b>Kecelakaan kerja naik.</b> 298.137 kasus pada 2022 menjadi 370.747 pada 2023 (Susanto, 2025).</li>
                  <li><b>APD wajib.</b> UU No. 1 Tahun 1970 dan PER.08/MEN/VII/2010 mewajibkan APD disediakan dan dipakai.</li>
                  <li><b>Pengawasan manual</b> sulit menjangkau semua area terus-menerus, sehingga pelanggaran bisa luput.</li>
                  <li><b>Celah penelitian:</b> penelitian sebelumnya fokus pada helm dan rompi. Sarung tangan, sepatu, dan kacamata jauh lebih kecil di foto.</li>
                </ul>
                <figure class="deck__box"><h3>Kasus kecelakaan kerja di Indonesia</h3>
                  <div v-for="c in CASES" :key="c.year" class="deck__bar"><span>{{ c.year }}<small v-if="c.note">{{ c.note }}</small></span><i><b :style="{ width: c.n / MAX_CASES * 100 + '%' }" :class="{ 'is-partial': c.note }"></b></i><em>{{ c.text }}</em></div>
                  <small>Data 2024 baru 10 bulan. Sumber: Kemnaker, dikutip Susanto (2025).</small></figure>
              </div>
            </template>

            <template v-else-if="at === 2">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>APD melindungi, tetapi masih sering tidak dipakai</h2></header>
              <div class="deck__cards deck__cards--3"><div v-for="e in EVIDENCE" :key="e[1]" class="deck__box"><b class="deck__big">{{ e[0] }}</b><h3>{{ e[1] }}</h3><p>{{ e[2] }}</p><small>{{ e[3] }}</small></div></div>
              <p class="deck__note">Petugas tidak bisa melihat semua area sekaligus. Deteksi otomatis membantu menemukan pelanggaran lebih cepat, sedangkan tindak lanjutnya tetap dilakukan petugas HSE.</p>
            </template>

            <template v-else-if="at === 3">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Empat pertanyaan yang dijawab penelitian ini</h2></header>
              <ol class="deck__cards deck__cards--2"><li v-for="(g, i) in GOALS" :key="g[0]" class="deck__box deck__goal"><i>{{ i + 1 }}</i><div><h3>{{ g[2] }}</h3><p>{{ g[1] }}</p></div></li></ol>
            </template>

            <template v-else-if="at === 4">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>YOLO: You Only Look Once, cukup sekali melihat</h2></header>
              <ol class="deck__steps"><li v-for="(c, i) in CONCEPT" :key="c[0]"><i>{{ i + 1 }}</i><b>{{ c[0] }}</b><p>{{ c[1] }}</p></li></ol>
              <div class="deck__cards deck__cards--3 deck__facts">
                <div class="deck__box"><b class="deck__big">640 × 640</b><p>Ukuran gambar masuk model.</p></div>
                <div class="deck__box"><b class="deck__big">3 grid</b><p>80 × 80, 40 × 40, dan 20 × 20 untuk objek kecil, sedang, dan besar.</p></div>
                <div class="deck__box"><b class="deck__big">8.400</b><p>Kandidat kotak per gambar, sebelum disaring dan NMS.</p></div>
              </div>
            </template>

            <template v-else-if="at === 5">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Backbone, Neck, dan Head</h2><p>{{ LAYER_COUNT }} layer dan {{ TOTAL }} parameter, dibaca langsung dari file model hasil training.</p></header>
              <div class="deck__flow"><template v-for="(p, i) in PART_ROWS" :key="p.name"><div class="deck__box deck__part" :style="{ '--c': p.color }">
                <h3>{{ p.name }}</h3><b>{{ p.job }}</b><p>{{ p.text }}</p><small>{{ p.layers }} · {{ p.share }}% parameter</small></div><span v-if="i < 2" class="deck__arrow" aria-hidden="true">→</span></template></div>
              <p class="deck__note">Backbone membuat peta makin kecil: makin paham isi gambar, tetapi detail letaknya hilang. Karena itu Neck mengambil peta dari tiga kedalaman (P3, P4, P5) dan menggabungkan konteks dengan detail.</p>
            </template>

            <template v-else-if="at === 6">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Isi model yang sebenarnya untuk satu foto</h2></header>
              <div class="deck__shots">
                <figure><img src="img/teori/foto.jpg" alt="Foto masuk: tiga pekerja"><figcaption><b>Foto masuk</b>Tiga pekerja, yang di tengah tanpa helm.</figcaption></figure>
                <figure><img src="img/teori/backbone-p5.jpg" alt="Peta fitur backbone layer 10"><figcaption><b>Backbone · layer 10</b>Tiga titik panas, satu untuk tiap pekerja.</figcaption></figure>
                <figure><img src="img/teori/neck-p3.jpg" alt="Peta fitur neck layer 16"><figcaption><b>Neck · layer 16</b>Kepala dan tangan menyala, halus dan tepat.</figcaption></figure>
                <figure><img src="img/teori/head-sesudah.jpg" alt="Hasil akhir setelah NMS"><figcaption><b>Head + NMS</b>222 kotak disaring menjadi 24 kotak.</figcaption></figure>
              </div>
              <p class="deck__note">Gambar ini bukan ilustrasi: foto dijalankan lewat model hasil training, lalu isi tiap layer diambil.</p>
            </template>

            <template v-else-if="at === 7">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Construction-PPE: 1.000 foto, 14.863 kotak, 12 kelas</h2></header>
              <div class="deck__shots deck__shots--3">
                <figure><img src="img/uji/data-1.jpg" alt="Contoh foto latih: enam pekerja"><figcaption><b>Dekat dan ramai</b>Ada yang lengkap, ada yang melanggar.</figcaption></figure>
                <figure><img src="img/uji/data-2.jpg" alt="Contoh foto latih: banyak pelanggaran"><figcaption><b>Banyak pelanggaran</b>Tanpa helm, kacamata, rompi, dan lainnya.</figcaption></figure>
                <figure><img src="img/uji/data-3.jpg" alt="Contoh foto latih: pekerja jauh"><figcaption><b>Jauh</b>APD tampak sangat kecil.</figcaption></figure>
              </div>
              <div class="deck__cards deck__cards--3 deck__split"><div v-for="s in SPLITS" :key="s[1]" class="deck__box" :style="{ borderTopColor: s[2] }"><b class="deck__big" :style="{ color: s[2] }">{{ s[0] }}</b><h3>{{ s[1] }}</h3><p>{{ s[3] }}</p></div></div>
              <small class="deck__credit">Foto: Ultralytics Construction-PPE, CC BY 4.0. Tujuh kelas APD dan pekerja, lima kelas pelanggaran (no_*).</small>
            </template>

            <template v-else-if="at === 8">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Transfer learning dari YOLO11s, 50 epoch</h2></header>
              <div class="deck__two">
                <table class="deck__table"><tbody><tr v-for="s in SETTINGS" :key="s[0]"><th scope="row">{{ s[0] }}</th><td><code>{{ s[1] }}</code></td></tr>
                  <tr><th scope="row">Augmentasi</th><td><code>mosaic, cermin, skala, warna</code></td></tr></tbody></table>
                <figure class="deck__box"><h3>Akurasi pada data validasi</h3>
                  <ul class="deck__legend"><li v-for="l in CHART.lines" :key="l.name" :style="{ '--c': l.color }">{{ l.name }}</li></ul>
                  <svg viewBox="0 0 540 214" role="img" aria-label="mAP naik cepat pada 10 epoch pertama lalu melandai, terbaik 0,608 pada epoch 50">
                    <g v-for="t in CHART.ticks" :key="t.t"><path :d="'M' + CHART.L + ' ' + t.y + 'H' + CHART.R" class="deck__grid"/><text :x="CHART.L - 8" :y="t.y + 4" text-anchor="end">{{ t.t }}</text></g>
                    <text v-for="e in CHART.epochs" :key="e.e" :x="e.x" y="208" text-anchor="middle">{{ e.e }}</text>
                    <path v-for="l in CHART.lines" :key="l.name" :d="l.d" :stroke="l.color" class="deck__line"/></svg>
                  <small>Naik cepat pada 10 epoch pertama, lalu melandai. Terbaik mAP@0.5:0.95 0,608 pada epoch 50.</small></figure>
              </div>
            </template>

            <template v-else-if="at === 9">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>{{ YOLO.caught }} dari {{ VIOLATING }} foto pelanggaran tertangkap</h2><p>Diuji pada 200 foto yang tidak pernah dilihat model saat training.</p></header>
              <div class="deck__two">
                <div class="deck__box"><div class="deck__figures"><div><b class="is-ok">{{ YOLO.caught }}</b><span>tertangkap</span></div><div><b class="is-bad">{{ MISSED }}</b><span>lolos</span></div><div><b>{{ YOLO.falseAlarm }}</b><span>alarm palsu</span></div></div>
                  <div class="dots deck__dots" role="img" :aria-label="YOLO.caught + ' tertangkap dan ' + MISSED + ' lolos'"><i v-for="n in VIOLATING" :key="n" :class="{ 'is-missed': n > YOLO.caught }"></i></div></div>
                <table class="deck__table deck__quad"><thead><tr><th></th><th scope="col">Model: melanggar</th><th scope="col">Model: patuh</th></tr></thead>
                  <tbody><tr><th scope="row">Aslinya melanggar</th><td><b class="is-ok">{{ YOLO.caught }}</b> TP</td><td><b class="is-bad">{{ MISSED }}</b> FN</td></tr>
                    <tr><th scope="row">Aslinya patuh</th><td><b class="is-bad">{{ YOLO.falseAlarm }}</b> FP</td><td><b class="is-ok">{{ CLEAN }}</b> TN</td></tr></tbody>
                  <tfoot><tr><td colspan="3">Recall {{ pct(YOLO.caught, VIOLATING) }} · Precision {{ pct(YOLO.caught, YOLO.caught + YOLO.falseAlarm) }} · Akurasi {{ pct(YOLO.caught + CLEAN, VIOLATING + COMPLIANT) }}</td></tr></tfoot></table>
              </div>
              <p class="deck__note">Aturannya: satu saja pelanggaran dengan confidence minimal 0,25 membuat foto dinilai tidak patuh.</p>
            </template>

            <template v-else-if="at === 10">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Ringan dan cepat, tetapi kelas pelanggaran lebih sulit</h2></header>
              <div class="deck__two">
                <div class="deck__stack">
                  <div class="deck__tiles"><div v-for="m in NUMBERS" :key="m[1]"><b>{{ m[0] }}</b><span>{{ m[1] }}</span></div></div>
                  <div class="deck__tiles"><div v-for="m in SPEED" :key="m[1]"><b>{{ m[0] }}</b><span>{{ m[1] }}</span></div></div>
                </div>
                <div class="deck__box"><h3>AP@0.5:0.95 per kelas</h3>
                  <div v-for="c in CLASSES" :key="c.name" class="deck__ap"><span :class="{ 'is-bad': c.bad }">{{ c.name }}</span><i><b :style="{ width: c.v * 100 + '%' }"></b></i><em>{{ c.text }}</em></div></div>
              </div>
            </template>

            <template v-else-if="at === 11">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Yang lolos kebanyakan pekerja yang sangat jauh</h2></header>
              <div class="deck__two">
                <div class="deck__box"><h3>Pelanggaran yang ditemukan menurut ukuran</h3><small>Ukuran objek dalam piksel, pada gambar 640 piksel</small>
                  <div v-for="r in SMALL" :key="r.size" class="deck__bar"><span>{{ r.size }}</span><i><b class="is-red" :style="{ width: r.share * 100 + '%' }"></b></i><em>{{ pct(r.found, r.all, 0) }}</em></div>
                  <p>Pelanggaran di bawah 8 piksel hampir tidak mungkin dikenali, sedangkan yang 64 piksel ke atas hampir selalu ditemukan.</p></div>
                <div class="deck__shots deck__shots--col">
                  <figure><img src="img/uji/lolos-jauh.jpg" alt="Pelanggaran lolos karena pekerja terlalu jauh"><figcaption><b>Lolos: pekerja terlalu jauh</b>Pelanggaran hanya sekitar 6 piksel.</figcaption></figure>
                  <figure><img src="img/uji/alarm-tangan.jpg" alt="Salah alarm karena warna sarung tangan mirip kulit"><figcaption><b>Salah alarm: warna mirip kulit</b>Sarung tangan oranye dikira tangan kosong.</figcaption></figure>
                </div>
              </div>
            </template>

            <template v-else-if="at === 12">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Dari foto sampai status kepatuhan, semuanya di browser</h2></header>
              <ol class="deck__pipe"><li v-for="s in STAGES" :key="s.title" class="deck__box"><b>{{ s.title }}</b><p>{{ s.text }}</p><small>{{ s.output }}</small></li></ol>
              <div class="deck__cards deck__cards--3 deck__facts">
                <div class="deck__box"><b class="deck__big">ONNX Runtime Web</b><p>Model YOLO11s berjalan di browser dengan WebGPU atau WebAssembly.</p></div>
                <div class="deck__box"><b class="deck__big">Tanpa server</b><p>Foto pekerja tidak dikirim ke mana pun, jadi privasi terjaga.</p></div>
                <div class="deck__box"><b class="deck__big">Biru · Hijau · Merah</b><p>Pekerja, APD dipakai, dan pelanggaran.</p></div>
              </div>
            </template>

            <template v-else-if="at === 13">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Mari coba langsung</h2><p>Tombol di bawah menutup presentasi dan membuka halamannya.</p></header>
              <div class="deck__cards deck__cards--2 deck__demo">
                <button type="button" class="deck__box" @click="open('#deteksi')"><icon name="image"/><h3>Deteksi foto</h3><p>Unggah atau pilih foto contoh. Enam tahap deteksi terlihat satu per satu, dan confidence bisa diatur dengan slider.</p><span>Buka halaman Deteksi →</span></button>
                <button type="button" class="deck__box" @click="open('#kamera')"><icon name="camera"/><h3>Kamera langsung</h3><p>Deteksi terus-menerus dari kamera, dengan bunyi peringatan dan log pelanggaran yang bisa diunduh.</p><span>Buka halaman Kamera Langsung →</span></button>
              </div>
            </template>

            <template v-else-if="at === 14">
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>Jawaban atas rumusan masalah</h2></header>
              <ol class="deck__cards deck__cards--2 deck__end"><li v-for="(c, i) in CONCLUSIONS" :key="c[0]" class="deck__box deck__goal"><i>{{ i + 1 }}</i><div><h3>{{ c[0] }}</h3><p>{{ c[1] }}</p></div></li></ol>
              <div class="deck__next"><b>Saran:</b><ul><li v-for="s in NEXT" :key="s">{{ s }}</li></ul></div>
            </template>

            <template v-else>
              <div class="deck__thanks"><span class="eyebrow">Penutup</span><h1>Terima kasih</h1><p>Silakan bertanya.</p>
                <dl><div><dt>Website</dt><dd>mhdalfarisy.github.io/alfarisy_hse</dd></div><div><dt>Kode dan notebook</dt><dd>github.com/mhdalfarisy/UAS-Computer-Vision-S2</dd></div></dl>
                <small>Muhammad Al farisy · 251012000019 · S-2 Magister Teknik Informatika Universitas Pamulang</small></div>
            </template>

          </div></transition>
          <footer class="deck__foot"><span>Muhammad Al farisy · Deteksi APD dengan YOLO11s</span><span>{{ at + 1 }} / {{ SLIDES.length }}</span></footer>
        </article>
      </div>
      <nav class="deck__bar-nav" aria-label="Kontrol presentasi">
        <button type="button" class="deck__btn" @click="close" aria-label="Tutup presentasi" title="Tutup (Esc)"><icon name="close"/><span>Tutup</span></button>
        <div class="deck__progress" aria-hidden="true"><i :style="{ width: (at + 1) / SLIDES.length * 100 + '%' }"></i></div>
        <select class="deck__jump" :value="at" @change="go(+$event.target.value)" aria-label="Pilih slide"><option v-for="s in SLIDES" :key="s.n" :value="s.n">{{ s.n + 1 }}. {{ s.title }}</option></select>
        <button type="button" class="deck__btn" :disabled="at === 0" @click="go(at - 1)" aria-label="Slide sebelumnya" title="Sebelumnya (←)"><span aria-hidden="true">←</span></button>
        <button type="button" class="deck__btn" :disabled="at === SLIDES.length - 1" @click="go(at + 1)" aria-label="Slide berikutnya" title="Berikutnya (→ atau spasi)"><span aria-hidden="true">→</span></button>
        <button type="button" class="deck__btn" @click="toggleFull" :aria-label="full ? 'Keluar layar penuh' : 'Layar penuh'" title="Layar penuh (F)"><icon name="full"/></button>
      </nav>
    </div>`,
}
