// Halaman Hasil Uji: hasil YOLO11s pada 200 foto test, cara menghitungnya, letak kesalahannya, dan kesimpulan.
// Metrik utama dari notebook. Analisis kesalahan dihitung ulang dengan model ONNX yang sama dengan website.

import { Hero, Icon } from './components.js'
import { AP, COMPLIANT, METRICS, VIOLATING, YOLO } from './metrics.js'

const id = (v, digits = 0) => v.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const pct = (a, b, d = 1) => id(a / b * 100, d) + '%'
export const TOTAL = VIOLATING + COMPLIANT
export const MISSED = VIOLATING - YOLO.caught
export const CLEAN = COMPLIANT - YOLO.falseAlarm

// Tingkat foto: [nama, hitungan, hasil, arti]
export const IMAGE_METRICS = [
  ['Recall', `${YOLO.caught} ÷ (${YOLO.caught} + ${MISSED})`, pct(YOLO.caught, VIOLATING), 'Dari semua foto pelanggaran, berapa yang tertangkap. Rentang kepercayaan 95%: 85,8% sampai 94,5%.'],
  ['Precision', `${YOLO.caught} ÷ (${YOLO.caught} + ${YOLO.falseAlarm})`, pct(YOLO.caught, YOLO.caught + YOLO.falseAlarm), 'Dari semua foto yang ditandai melanggar, berapa yang memang melanggar.'],
  ['Specificity', `${CLEAN} ÷ (${CLEAN} + ${YOLO.falseAlarm})`, pct(CLEAN, COMPLIANT), 'Dari semua foto patuh, berapa yang dinilai patuh. Foto patuhnya hanya 32, jadi angka ini masih kasar.'],
  ['Akurasi', `(${YOLO.caught} + ${CLEAN}) ÷ ${TOTAL}`, pct(YOLO.caught + CLEAN, TOTAL), 'Semua foto yang dinilai benar. Pembandingnya 84%, karena menjawab “melanggar” untuk semua foto pun sudah benar 168 dari 200.'],
]

// Tingkat objek pada confidence 0,25 dan IoU 0,5 (notebook bagian 11).
export const TP = 2370, FP = 416, FN = 591
export const FORMULAS = [
  ['Precision', 'TP ÷ (TP + FP)', `${id(TP)} ÷ (${id(TP)} + ${FP})`, id(TP / (TP + FP), 3)],
  ['Recall', 'TP ÷ (TP + FN)', `${id(TP)} ÷ (${id(TP)} + ${FN})`, id(TP / (TP + FN), 3)],
  ['F1', '2 × P × R ÷ (P + R)', '2 × 0,851 × 0,800 ÷ (0,851 + 0,800)', id(2 * TP / (2 * TP + FP + FN), 3)],
]

// Porsi objek yang ditemukan menurut ukurannya pada gambar 640 piksel: [ukuran, ditemukan, jumlah]
export const SIZES = [
  { title: 'Semua objek', color: '#C98F00', rows: [['< 8', 72, 315], ['8–16', 256, 461], ['16–32', 514, 598], ['32–64', 783, 820], ['≥ 64', 748, 767]] },
  { title: 'Hanya pelanggaran', color: '#EF4444', rows: [['< 8', 17, 135], ['8–16', 65, 156], ['16–32', 141, 180], ['32–64', 156, 180], ['≥ 64', 119, 121]] },
]

export const NAMES = ['helmet', 'gloves', 'vest', 'boots', 'goggles', 'Person', 'no_helmet', 'no_gloves', 'no_vest', 'no_boots', 'no_goggle', 'forklift']
// Baris = label asli, kolom = tebakan model, kolom terakhir = tidak terdeteksi. Baris terakhir = tebakan tanpa objek asli.
const MATRIX = [
  [246, 0, 0, 0, 0, 1, 5, 0, 0, 0, 0, 0, 42],
  [0, 309, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 70],
  [1, 0, 303, 0, 0, 2, 0, 0, 1, 0, 0, 0, 33],
  [0, 0, 0, 382, 0, 0, 0, 0, 0, 8, 0, 0, 91],
  [0, 0, 0, 0, 133, 0, 0, 0, 0, 0, 0, 0, 6],
  [0, 0, 0, 0, 0, 442, 0, 0, 2, 0, 0, 0, 37],
  [8, 0, 0, 0, 1, 2, 113, 0, 0, 0, 0, 0, 55],
  [0, 4, 0, 0, 0, 0, 0, 131, 0, 0, 0, 0, 68],
  [0, 0, 12, 0, 0, 1, 0, 0, 85, 0, 0, 0, 32],
  [0, 0, 0, 23, 0, 0, 0, 0, 0, 120, 0, 0, 35],
  [0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 44, 0, 35],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 55, 18],
  [17, 54, 10, 99, 12, 30, 19, 24, 12, 11, 43, 13, null],
]
export const ROWS = MATRIX.map((cells, r) => {
  const sum = cells.reduce((s, n) => s + (n ?? 0), 0)
  return { name: NAMES[r] ?? 'tidak ada objek', bad: NAMES[r]?.startsWith('no_'), cells: cells.map((n, c) => ({ n, hit: r === c && r < 12,
    style: n && r < 12 ? { background: `color-mix(in srgb, #C98F00 ${Math.round(12 + n / sum * 88)}%, transparent)`, color: n / sum > 0.75 ? '#0F1419' : null } : null })) }
})

export const MISTAKES = [
  ['lolos-jauh', 'Lolos: pekerja terlalu jauh', 'Pelanggaran terbesar di foto ini hanya sekitar 6 piksel pada gambar 640 piksel.'],
  ['lolos-kabut', 'Lolos: berkabut dan saling menutupi', 'Pekerja tanpa rompi tertutup pekerja lain dan balok kayu.'],
  ['alarm-tangan', 'Salah alarm: warna mirip kulit', 'Sarung tangan oranye dikira tangan tanpa sarung (confidence 0,55).'],
  ['alarm-mata', 'Salah alarm: mata tertutup helm', 'Pekerja menunduk. Model menebak tanpa kacamata (confidence 0,44), padahal matanya tidak terlihat.'],
]

// [ambang, tertangkap, alarm palsu, precision objek, recall objek]
export const THRESHOLDS = [[0.05, 164, 5, 0.618, 0.835], [0.10, 160, 3, 0.715, 0.828], [0.15, 156, 3, 0.779, 0.820], [0.25, 153, 2, 0.853, 0.801], [0.40, 148, 2, 0.911, 0.769], [0.50, 148, 1, 0.936, 0.748], [0.70, 130, 0, 0.970, 0.684]]

export const CONCLUSIONS = [
  ['Akurasi', `YOLO11s mencapai mAP@0.5 ${id(YOLO.map50, 3)} dan mAP@0.5:0.95 ${id(YOLO.map, 3)}, dengan Precision ${id(YOLO.precision, 3)} dan Recall ${id(YOLO.recall, 3)}. Kelas Person paling mudah dikenali, sedangkan no_goggle paling sulit.`],
  ['Efisiensi', `Dengan ${id(YOLO.params, 1)} juta parameter dan ukuran ${id(YOLO.size, 1)} MB, model memproses satu foto dalam ${id(YOLO.ms, 1)} ms di GPU Tesla T4, atau sekitar ${id(YOLO.fps)} FPS. Ini di atas 30 FPS, jadi sanggup mengikuti video.`],
  ['Pengecekan kepatuhan', `Sebanyak ${YOLO.caught} dari ${VIOLATING} foto pelanggaran tertangkap (${pct(YOLO.caught, VIOLATING)}), dengan ${YOLO.falseAlarm} alarm palsu dari ${COMPLIANT} foto patuh. Sebagian besar yang lolos berisi pekerja yang sangat jauh.`],
  ['Rekomendasi', 'YOLO11s layak dipakai sebagai alat bantu pengawas untuk kamera yang cukup dekat dengan pekerja. Untuk kamera jauh, hasilnya belum bisa diandalkan. Keputusan akhir tetap pada petugas K3.'],
]
export const SCOPE = [
  'Data latih dan uji berasal dari area konstruksi, gudang, dan bengkel. Model belum diuji dengan foto tambang yang sebenarnya.',
  'Sebagian gambar dataset adalah hasil generate, jadi hasil di lapangan bisa berbeda.',
  'Angka hasil uji dihitung per foto dan per objek. Pencocokan APD ke tiap pekerja di website belum diukur akurasinya.',
  'Training dijalankan satu kali dengan satu seed, jadi variasi hasilnya belum diketahui.',
  'Kecepatan diukur di GPU Tesla T4. Di laptop atau HP hasilnya bisa jauh lebih lambat.',
]
export const NEXT = [
  'Menambah foto dari area tambang di Indonesia, terutama untuk kelas no_goggle dan pekerja yang jauh.',
  'Menaikkan ukuran gambar masukan atau memotong foto menjadi beberapa bagian (tiling) supaya objek kecil lebih terlihat.',
  'Mengulang training dengan beberapa seed untuk melihat seberapa stabil hasilnya.',
  'Memilih ambang confidence dengan data validasi sesuai kebutuhan lapangan.',
  'Mengukur akurasi pengecekan per pekerja dan mencobanya pada video CCTV.',
]
export const SOURCES = [
  ['Padilla, R., dkk. (2020). A survey on performance metrics for object-detection algorithms. Proceedings of IWSSIP, 237–242.', 'https://doi.org/10.1109/IWSSIP48289.2020.9145130'],
  ['Lin, T.-Y., dkk. (2014). Microsoft COCO: Common objects in context. Proceedings of ECCV, 740–755.', 'https://doi.org/10.1007/978-3-319-10602-1_48'],
  ['Ultralytics. (2026). Construction-PPE dataset. Lisensi CC BY 4.0.', 'https://docs.ultralytics.com/datasets/detect/construction-ppe/'],
]

export const ResultsView = {
  components: { Hero, Icon },
  setup: () => ({
    VIOLATING, COMPLIANT, YOLO, TOTAL, MISSED, CLEAN, IMAGE_METRICS, FORMULAS, TP, FP, FN, SIZES, NAMES, ROWS, MISTAKES, THRESHOLDS, CONCLUSIONS, SCOPE, NEXT, SOURCES, id, pct,
    rows: METRICS.map(([key, label, digits, meaning]) => ({ label, value: id(YOLO[key], digits), meaning })),
    classes: AP.map(([name, v]) => ({ name, v, text: id(v, 2), bad: name.startsWith('no_') })),
  }),
  template: `
    <hero eyebrow="Hasil uji · YOLO11s" title="Seberapa andal YOLO11s mengenali pelanggaran APD?"
          :text="'Model diuji pada ' + TOTAL + ' foto yang tidak dipakai saat training: ' + VIOLATING + ' berisi pelanggaran dan ' + COMPLIANT + ' patuh.'">
      <div class="figure"><b>{{ TOTAL }}</b><span>foto test</span></div>
      <div class="figure"><b class="is-bad">{{ VIOLATING }}</b><span>berisi pelanggaran</span></div>
      <div class="figure"><b class="is-ok">{{ COMPLIANT }}</b><span>patuh</span></div>
    </hero>

    <section class="block">
      <header class="block__head"><h2>Foto pelanggaran: tertangkap dan lolos</h2><ul class="legend"><li style="--c: #22C55E">Tertangkap</li><li style="--c: #EF4444">Lolos</li></ul></header>
      <div class="halves halves--tight">
        <article class="card card--stack">
          <div class="models__figures"><div><b class="is-ok">{{ YOLO.caught }}</b><span>tertangkap</span></div><div><b class="is-bad">{{ MISSED }}</b><span>lolos</span></div><div><b>{{ YOLO.falseAlarm }}</b><span>alarm palsu</span></div></div>
          <div class="dots" role="img" :aria-label="YOLO.caught + ' tertangkap, ' + MISSED + ' lolos dari ' + VIOLATING + ' foto pelanggaran'"><i v-for="n in VIOLATING" :key="n" :class="{ 'is-missed': n > YOLO.caught }"></i></div>
        </article>
        <article class="card card--stack reading">
          <h3>Cara membacanya</h3>
          <p><b>{{ pct(YOLO.caught, VIOLATING) }} foto pelanggaran tertangkap</b>, yaitu {{ YOLO.caught }} dari {{ VIOLATING }} foto.</p>
          <p><b>{{ MISSED }} foto pelanggaran lolos</b>, jadi pemeriksaan oleh pengawas K3 tetap diperlukan.</p>
          <p><b>Jarang salah alarm:</b> hanya {{ YOLO.falseAlarm }} dari {{ COMPLIANT }} foto patuh yang keliru ditandai melanggar.</p>
          <p><b>Aturannya:</b> satu saja pelanggaran dengan confidence minimal 0,25 membuat foto dinilai tidak patuh.</p>
        </article>
      </div>
    </section>

    <section class="card card--stack lesson" aria-labelledby="foto">
      <header><span class="eyebrow">Hitungan per foto</span><h2 id="foto" class="big">Dari mana angka {{ pct(YOLO.caught, VIOLATING) }} berasal?</h2></header>
      <div class="halves halves--tight">
        <div class="compare quad"><table><caption class="papers__title">Penilaian model dan kenyataannya</caption>
          <thead><tr><th scope="col"></th><th scope="col">Model: melanggar</th><th scope="col">Model: patuh</th></tr></thead>
          <tbody><tr><th scope="row">Aslinya melanggar</th><td><b class="is-ok">{{ YOLO.caught }}</b>tertangkap (TP)</td><td><b class="is-bad">{{ MISSED }}</b>lolos (FN)</td></tr>
            <tr><th scope="row">Aslinya patuh</th><td><b class="is-bad">{{ YOLO.falseAlarm }}</b>alarm palsu (FP)</td><td><b class="is-ok">{{ CLEAN }}</b>benar patuh (TN)</td></tr></tbody></table></div>
        <ul class="papers sums"><li v-for="m in IMAGE_METRICS" :key="m[0]"><span><b>{{ m[0] }}</b><code>{{ m[1] }}</code></span><em>{{ m[2] }}</em><p>{{ m[3] }}</p></li></ul>
      </div>
    </section>

    <section class="card card--table">
      <header class="card__head"><h2>Akurasi dan efisiensi</h2></header>
      <div class="table-wrap" tabindex="0"><table class="table table--metrics">
        <thead><tr><th scope="col">Metrik</th><th scope="col" class="num">Nilai</th><th scope="col">Artinya</th></tr></thead>
        <tbody><tr v-for="r in rows" :key="r.label"><th scope="row">{{ r.label }}</th><td class="num is-best">{{ r.value }}</td><td>{{ r.meaning }}</td></tr></tbody>
      </table></div>
    </section>

    <section class="card card--stack lesson" aria-labelledby="metrik">
      <header><span class="eyebrow">Hitungan per objek</span><h2 id="metrik" class="big">Bagaimana Precision, Recall, dan mAP dihitung?</h2>
        <p>Satu tebakan dianggap benar jika kelasnya sama dan IoU-nya minimal 0,5 dengan kotak asli (Padilla dkk., 2020). Dari 2.961 objek di foto uji, hasilnya seperti ini.</p></header>
      <div class="models dims--three">
        <article class="box" style="border-top: 3px solid #4ADE80"><b class="is-ok">{{ id(TP) }}</b><h3>TP: tebakan benar</h3><p>Objek ditemukan, kelas dan letaknya tepat.</p></article>
        <article class="box" style="border-top: 3px solid #FFC21A"><b class="is-yellow">{{ FP }}</b><h3>FP: tebakan salah</h3><p>Model menandai sesuatu yang tidak ada atau salah kelas.</p></article>
        <article class="box" style="border-top: 3px solid #F87171"><b class="is-bad">{{ FN }}</b><h3>FN: terlewat</h3><p>Objeknya ada, tetapi tidak ditemukan model.</p></article></div>
      <div class="halves halves--tight">
        <div class="compare"><table><caption class="papers__title">Rumus dan hasilnya</caption><thead><tr><th scope="col">Metrik</th><th scope="col">Rumus</th><th scope="col">Hasil</th></tr></thead>
          <tbody><tr v-for="f in FORMULAS" :key="f[0]"><th scope="row">{{ f[0] }}</th><td><code>{{ f[1] }}</code><br><small>{{ f[2] }}</small></td><td><b>{{ f[3] }}</b></td></tr></tbody></table></div>
        <article class="box"><h3>Lalu apa itu mAP?</h3>
          <ol class="numbered"><li><i>1</i><span>Semua tebakan satu kelas diurutkan dari yang paling yakin.</span></li>
            <li><i>2</i><span>Precision dan Recall dihitung berulang dari urutan teratas, lalu digambar sebagai kurva.</span></li>
            <li><i>3</i><span>Luas di bawah kurva itu adalah <b class="is-inline">AP</b> untuk kelas tersebut.</span></li>
            <li><i>4</i><span>Rata-rata AP dari 12 kelas adalah <b class="is-inline">mAP</b>.</span></li></ol>
          <p><b>mAP@0.5</b> memakai syarat IoU 0,5. <b>mAP@0.5:0.95</b> adalah rata-rata dari sepuluh syarat IoU, dari 0,5 sampai 0,95, jadi lebih ketat pada letak kotak (Lin dkk., 2014).</p></article>
      </div>
    </section>

    <section class="card card--stack">
      <header class="card__head"><h2>AP@0.5:0.95 per kelas</h2></header>
      <div class="ap"><div v-for="c in classes" :key="c.name" class="ap__class"><span :class="{ 'is-bad': c.bad }">{{ c.name }}</span>
        <div><p><i :style="{ width: c.v * 85 + '%', background: '#FFC21A' }"></i>{{ c.text }}</p></div></div></div>
      <p class="muted">Makin panjang makin akurat. Kelas berawalan <code class="is-bad">no_</code> adalah pelanggaran dan lebih sulit dikenali, terutama <code>no_goggle</code>. Contohnya paling sedikit, dan 65% objeknya di data uji lebih kecil dari 16 piksel.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="salah">
      <header><span class="eyebrow">Analisis kesalahan</span><h2 id="salah" class="big">Mengapa {{ MISSED }} foto pelanggaran lolos?</h2>
        <p>Penyebab utamanya adalah ukuran. Pada <b>13 dari {{ MISSED }} foto yang lolos, pelanggaran terbesarnya hanya 14 piksel atau kurang</b> setelah foto diperkecil ke 640 piksel. Pekerjanya terlalu jauh dari kamera.</p></header>
      <div class="halves halves--tight"><article v-for="s in SIZES" :key="s.title" class="box"><div><h3>{{ s.title }}</h3><small>Porsi yang ditemukan menurut ukuran objek (piksel)</small></div>
        <div v-for="r in s.rows" :key="r[0]" class="sizes" :title="r[1] + ' dari ' + r[2] + ' objek ditemukan'"><span>{{ r[0] }}</span><i><b :style="{ width: r[1] / r[2] * 100 + '%', background: s.color }"></b></i><em>{{ pct(r[1], r[2], 0) }}</em><small>{{ r[1] }} dari {{ r[2] }}</small></div></article></div>
      <p class="muted">Ukuran = akar dari luas kotak pada gambar 640 piksel. Pelanggaran di bawah 8 piksel hampir tidak mungkin dikenali, sedangkan yang 64 piksel ke atas hampir selalu ditemukan.</p>
      <div class="shots__row shots__row--2 shots"><figure v-for="m in MISTAKES" :key="m[0]">
        <a :href="'img/uji/' + m[0] + '.jpg'" target="_blank" rel="noopener" :aria-label="'Perbesar foto. ' + m[1]"><img :src="'img/uji/' + m[0] + '.jpg'" width="960" height="540" loading="lazy" :alt="m[1] + '. ' + m[2]"></a>
        <figcaption><b>{{ m[1] }}</b><span>{{ m[2] }}</span></figcaption></figure></div>
      <p class="muted">Kotak merah menandai letak kesalahannya, dan kotak kuning adalah perbesarannya. Foto: Ultralytics Construction-PPE (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>), diberi tanda dan dipotong.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="matriks">
      <header><span class="eyebrow">Confusion matrix</span><h2 id="matriks" class="big">Model lebih sering melewatkan daripada tertukar</h2>
        <p>Tiap baris adalah objek aslinya, dan tiap kolom adalah tebakan model. Kotak di garis diagonal berarti benar. Makin kuning, makin besar porsinya dalam baris itu.</p></header>
      <div class="table-wrap" tabindex="0"><table class="matrix-table"><thead><tr><th scope="col">Asli ↓ · Tebakan →</th><th v-for="n in NAMES" :key="n" scope="col"><span :class="{ 'is-bad': n.startsWith('no_') }">{{ n }}</span></th><th scope="col"><span>tidak terdeteksi</span></th></tr></thead>
        <tbody><tr v-for="r in ROWS" :key="r.name"><th scope="row" :class="{ 'is-bad': r.bad }">{{ r.name }}</th><td v-for="(c, i) in r.cells" :key="i" :class="{ 'is-hit': c.hit }" :style="c.style">{{ c.n || '' }}</td></tr></tbody></table></div>
      <ul class="points"><li><b>Paling sering: terlewat.</b> Ada 522 objek yang tidak terdeteksi, tetapi hanya 76 yang tertukar kelasnya.</li>
        <li><b>Paling berisiko: pelanggaran dikira APD dipakai.</b> Terjadi pada 50 dari 772 objek pelanggaran, terbanyak <code>no_boots</code> yang dikira <code>boots</code> (23).</li>
        <li><b>Baris terakhir</b> adalah tebakan di tempat yang tidak punya label, sebanyak 344.</li></ul>
      <p class="muted">Dihitung dengan model yang berjalan di website, pada confidence 0,25 dan IoU 0,5. Jumlah benarnya sedikit berbeda dari TP di atas karena cara memasangkan kotaknya berbeda. Hasil per foto sama persis dengan notebook.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="ambang">
      <header><span class="eyebrow">Pengaruh confidence</span><h2 id="ambang" class="big">Mengapa memakai 0,25?</h2>
        <p>Nilai 0,25 adalah bawaan Ultralytics. Ambang yang lebih rendah menangkap lebih banyak pelanggaran, tetapi tebakan salahnya ikut naik. Anda bisa mencobanya sendiri dengan slider di halaman <a href="#deteksi">Deteksi</a>.</p></header>
      <div class="table-wrap" tabindex="0"><table class="table"><thead><tr><th scope="col">Confidence</th><th scope="col" class="num">Pelanggaran tertangkap</th><th scope="col" class="num">Lolos</th><th scope="col" class="num">Alarm palsu</th><th scope="col" class="num">Precision objek</th><th scope="col" class="num">Recall objek</th></tr></thead>
        <tbody><tr v-for="t in THRESHOLDS" :key="t[0]"><th scope="row" :class="{ 'is-best': t[0] === 0.25 }">{{ id(t[0], 2) }}{{ t[0] === 0.25 ? ' (dipakai)' : '' }}</th><td class="num" :class="{ 'is-best': t[0] === 0.25 }">{{ t[1] }} dari {{ VIOLATING }}</td><td class="num" :class="{ 'is-best': t[0] === 0.25 }">{{ VIOLATING - t[1] }}</td><td class="num" :class="{ 'is-best': t[0] === 0.25 }">{{ t[2] }} dari {{ COMPLIANT }}</td><td class="num" :class="{ 'is-best': t[0] === 0.25 }">{{ id(t[3], 3) }}</td><td class="num" :class="{ 'is-best': t[0] === 0.25 }">{{ id(t[4], 3) }}</td></tr></tbody></table></div>
      <p class="muted">Tabel ini hanya menunjukkan pengaruhnya. Untuk mengganti ambang, pilihannya harus diambil dari data validasi, bukan dari data uji, supaya penilaiannya tetap adil. Nilai pada 0,25 berbeda tipis dari notebook (0,851) karena model dijalankan di browser.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="simpulan">
      <header><span class="eyebrow">Kesimpulan</span><h2 id="simpulan" class="big">Jawaban atas rumusan masalah</h2></header>
      <ol class="goals"><li v-for="(c, i) in CONCLUSIONS" :key="c[0]" class="box"><i>{{ i + 1 }}</i><h3>{{ c[0] }}</h3><p>{{ c[1] }}</p></li></ol>
      <div class="halves halves--tight">
        <article class="box"><h3>Keterbatasan penelitian</h3><ul class="points points--bad"><li v-for="s in SCOPE" :key="s">{{ s }}</li></ul></article>
        <article class="box"><h3>Saran penelitian berikutnya</h3><ul class="points points--ok"><li v-for="s in NEXT" :key="s">{{ s }}</li></ul></article></div>
    </section>

    <details class="card sources"><summary>Sumber rujukan</summary><ul><li v-for="s in SOURCES" :key="s[0]">{{ s[0] }} <a :href="s[1]" target="_blank" rel="noopener">Buka sumber</a></li></ul></details>

    <p class="note"><icon name="info"/><span>Notebook training dan evaluasi ada di <a href="https://github.com/mhdalfarisy/UAS-Computer-Vision-S2">repository UAS-Computer-Vision-S2</a>.</span></p>`,
}
