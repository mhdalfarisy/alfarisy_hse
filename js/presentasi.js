// Mode presentasi: slide layar penuh yang mengikuti urutan bab laporan, isinya sama dengan file PowerPoint.
// Angka dan teks diambil dari halaman lain, jadi slide selalu sama dengan isi website.

import { computed, nextTick, onBeforeUnmount, onMounted, ref } from '../vendor/vue.js'
import { DIMS, FILTER, GRIDS, LOGITS, MAPS, PATCHES, STAGES, TENSOR_STEPS } from './arsitektur.js'
import { Icon } from './components.js'
import * as hasil from './hasiluji.js'
import * as home from './home.js'
import { AP, COMPLIANT, METRICS, VIOLATING, YOLO } from './metrics.js'
import { ITEMS, LOW_CONF, MIN_IOA } from './rules.js'
import * as teori from './teori.js'
import * as training from './training.js'

const id = (v, d = 0) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
const pct = (a, b, d = 1) => id(a / b * 100, d) + '%'

// Urutan slide. [kunci, bab, judul]
const LIST = [
  ['sampul', 'UAS Computer Vision', 'Judul'], ['agenda', 'Agenda', 'Isi presentasi'],
  ['bab1', 'Bab I', 'Pendahuluan'], ['latar', 'Pendahuluan · Latar belakang', 'Pengawasan APD masih manual'],
  ['hse', 'Pendahuluan · Dasar dari jurnal', 'APD melindungi, tetapi sering tidak dipakai'], ['yolo', 'Pendahuluan · Model yang dipakai', 'Mengapa memakai YOLO?'],
  ['jurnal', 'Pendahuluan · Penelitian terdahulu', 'Jurnal yang memakai YOLO untuk APD'], ['rumusan', 'Pendahuluan · Rumusan masalah', 'Apa yang ingin dijawab?'],
  ['manfaat', 'Pendahuluan · Manfaat penelitian', 'Siapa yang terbantu?'],
  ['bab2', 'Bab II', 'Teori YOLO'], ['konsep', 'Teori · Konsep dasar', 'YOLO: cukup sekali melihat'],
  ['banding', 'Teori · Perkembangan', 'YOLO pertama dibanding YOLO11s'], ['istilah', 'Teori · Istilah penting', 'Kamus singkat sebelum lanjut'],
  ['bnh', 'Teori · Arsitektur YOLO11s', 'Backbone, Neck, dan Head'], ['diagram', 'Teori · Arsitektur YOLO11s', 'Diagram lengkap 24 layer'],
  ['pindah', 'Teori · Sambungan Backbone ke Neck', 'Kenapa fitur pindah dari Backbone ke Neck?'],
  ['layer1', 'Teori · Isi tiap layer (1 dari 3)', 'Layer 0 sampai 7'], ['layer2', 'Teori · Isi tiap layer (2 dari 3)', 'Layer 8 sampai 15'],
  ['layer3', 'Teori · Isi tiap layer (3 dari 3)', 'Layer 16 sampai 23'], ['blok', 'Teori · Blok penyusun', 'Apa isi tiap blok?'],
  ['exBackbone', 'Teori · Contoh nyata', 'Backbone: dari garis menjadi pekerja'], ['exNeck', 'Teori · Contoh nyata', 'Neck: menggabungkan konteks dan detail'],
  ['exHead', 'Teori · Contoh nyata', 'Head: menebak kotak dan kelas'], ['iou', 'Teori · Rumus penting', 'IoU dan NMS'],
  ['dfl', 'Teori · Rumus penting', 'DFL dan loss saat training'], ['plusMinus', 'Teori · Ringkasan', 'Kelebihan dan keterbatasan YOLO'],
  ['bab3', 'Bab III', 'Data & Training'], ['dataset', 'Data · Dataset', 'Construction-PPE dari Ultralytics'],
  ['sebaran', 'Data · Sebaran kelas', 'Jumlah data tiap kelas tidak seimbang'], ['bagi', 'Data · Pembagian data', 'Belajar, memilih, lalu diuji'],
  ['atur', 'Training · Pengaturan', 'Bagaimana YOLO11s dilatih?'], ['augmentasi', 'Training · Augmentasi', 'Foto diubah-ubah saat latihan'],
  ['kurva', 'Training · Proses belajar', 'Kemampuan model dari epoch ke epoch'],
  ['bab4', 'Bab IV', 'Hasil Uji'], ['tertangkap', 'Hasil · Foto pelanggaran', `${YOLO.caught} dari ${VIOLATING} foto pelanggaran tertangkap`],
  ['perFoto', 'Hasil · Hitungan per foto', `Dari mana angka ${pct(YOLO.caught, VIOLATING)} berasal?`], ['metrik', 'Hasil · Akurasi dan efisiensi', 'Metrik YOLO11s pada data uji'],
  ['perObjek', 'Hasil · Hitungan per objek', 'Bagaimana Precision, Recall, dan mAP dihitung?'], ['ap', 'Hasil · AP per kelas', 'Kelas pelanggaran lebih sulit dikenali'],
  ['ukuran', 'Hasil · Analisis kesalahan', `Mengapa ${hasil.MISSED} foto pelanggaran lolos?`], ['salah', 'Hasil · Analisis kesalahan', 'Contoh foto yang lolos dan salah alarm'],
  ['matriks', 'Hasil · Confusion matrix', 'Model lebih sering melewatkan daripada tertukar'], ['ambang', 'Hasil · Pengaruh confidence', 'Mengapa memakai ambang 0,25?'],
  ['simpulan', 'Bab V · Kesimpulan', 'Jawaban atas rumusan masalah'], ['saran', 'Bab V · Keterbatasan dan saran', 'Apa yang belum, dan apa berikutnya?'],
  ['bab5', 'Implementasi', 'Arsitektur Sistem'], ['alur', 'Arsitektur · Alur deteksi', 'Dari foto tambang sampai laporan pelanggaran'],
  ['tahapA', 'Arsitektur · Tahap 1 sampai 3', 'Input, pra-proses, inferensi'], ['tahapB', 'Arsitektur · Tahap 4 sampai 6', 'Pasca-proses, cek kepatuhan, tampilan'],
  ['hitung', 'Arsitektur · Contoh satu kandidat', 'Dari angka tensor sampai skor no_helmet 0,74'], ['tensor', 'Arsitektur · Tahap 2 pra-proses', 'Apa itu tensor 1×3×640×640?'],
  ['fitur', 'Arsitektur · Backbone', 'Bagaimana fitur gambar diekstrak?'],
  ['bab6', 'Implementasi', 'Deteksi & Kamera Langsung'], ['deteksi', 'Website · Halaman Deteksi', 'Unggah foto, lihat enam tahap berjalan'],
  ['hasil', 'Website · Contoh hasil nyata', 'Satu pekerja tanpa helm langsung ditandai'], ['laporan', 'Website · Laporan per pekerja', 'Kelengkapan APD dan penjelasan otomatis'],
  ['aturan', 'Website · Aturan kepatuhan', 'Bagaimana website menilai patuh atau tidak?'], ['kamera', 'Website · Kamera Langsung', 'Awasi area tambang langsung dari kamera'],
  ['demo', 'Website · Demo', 'Mari coba langsung'],
  ['terima', 'Penutup', 'Terima kasih'], ['pustaka1', 'Sumber rujukan (1 dari 2)', 'Daftar pustaka'], ['pustaka2', 'Sumber rujukan (2 dari 2)', 'Daftar pustaka'],
]
const SLIDES = LIST.map(([key, chapter, title], n) => ({ key, chapter, title, n }))

const DIVIDERS = {
  bab1: ['01', 'Pendahuluan', 'Mengapa pemakaian APD perlu dipantau otomatis, dasar dari jurnal, alasan memakai YOLO, serta rumusan masalah dan tujuan penelitian.'],
  bab2: ['02', 'Teori YOLO', 'Konsep YOLO, istilah penting, arsitektur YOLO11s per layer, isi model untuk satu foto, blok penyusun, dan rumus.'],
  bab3: ['03', 'Data & Training', 'Dataset Construction-PPE: 1.000 foto, 14.863 kotak berlabel, 12 kelas. Pembagian data, pengaturan training, augmentasi, dan kurva belajar.'],
  bab4: ['04', 'Hasil Uji', `Model diuji pada ${VIOLATING + COMPLIANT} foto yang tidak dipakai saat training: ${VIOLATING} berisi pelanggaran dan ${COMPLIANT} patuh.`],
  bab5: ['05', 'Arsitektur Sistem', 'Enam tahap yang dijalankan website setiap kali deteksi dijalankan, contoh perhitungan satu kandidat, tensor, dan ekstraksi fitur.'],
  bab6: ['06', 'Deteksi & Kamera Langsung', 'Website yang sudah berjalan: deteksi foto dengan hasil nyata, aturan kepatuhan APD, dan pemantauan langsung dari kamera.'],
}
const AGENDA = [
  ['Pendahuluan', 'Latar belakang, dasar dari jurnal HSE, alasan memakai YOLO, rumusan masalah.'],
  ['Teori YOLO', 'Cara kerja, arsitektur 24 layer, isi model untuk satu foto, rumus penting.'],
  ['Data & Training', 'Dataset, sebaran kelas, pembagian data, pengaturan, kurva belajar.'],
  ['Hasil Uji', 'Pelanggaran yang tertangkap, metrik, analisis kesalahan, kesimpulan.'],
  ['Arsitektur Sistem', 'Enam tahap deteksi di website, perhitungan, tensor, ekstraksi fitur.'],
  ['Deteksi & Kamera', 'Hasil deteksi nyata, aturan kepatuhan, kamera langsung, demo.'],
]

const PART_ROWS = teori.PARTS.map((p, i) => ({ ...p, count: teori.LAYERS.filter((l) => l.part === i).length }))
const LAYER_ROWS = [0, 1, 2].map((k) => teori.LAYERS.slice(k * 8, k * 8 + 8).map((l) => ({ ...l, color: teori.PARTS[l.part].color, fromText: /^\d/.test(l.from) ? 'Layer ' + l.from : l.from, paramText: l.params ? id(l.params) : 'tidak ada' })))
const DIAGRAM_NOTES = [
  ['Backbone (0–10)', 'Peta makin kecil: 320, 160, 80, 40, lalu 20. Keluarannya P3 (layer 4), P4 (layer 6), P5 (layer 10).', '#7DB3FF'],
  ['Neck FPN (11–16)', 'Konteks dari P5 diperbesar dan ditumpuk dengan detail P4 dan P3.', '#FFC21A'],
  ['Neck PAN (17–22)', 'Detail letak dibawa turun lagi ke 40×40 dan 20×20.', '#FFC21A'],
  ['Head (23)', 'Menebak di 80×80, 40×40, dan 20×20, lalu digabung jadi 8.400 kandidat.', '#4ADE80'],
]
const FACTS = [['640 × 640', 'Ukuran gambar masuk model.'], ['3 grid', '80 × 80, 40 × 40, dan 20 × 20 untuk objek kecil, sedang, dan besar.'], ['8.400', 'Kandidat kotak per gambar, sebelum disaring dan NMS.']]
const NUMBERS = [[id(YOLO.map50, 3), 'mAP@0.5'], [id(YOLO.map, 3), 'mAP@0.5:0.95'], [id(YOLO.precision, 3), 'Precision'], [id(YOLO.recall, 3), 'Recall']]
const CLASSES_AP = AP.map(([name, v]) => ({ name, v, text: id(v, 2), bad: name.startsWith('no_') }))
const METRIC_ROWS = METRICS.map(([key, label, digits, meaning]) => ({ label, value: id(YOLO[key], digits), meaning }))
const SIZE_ROWS = hasil.SIZES[0].rows.map(([size], i) => ({ size, all: hasil.SIZES[0].rows[i][1] / hasil.SIZES[0].rows[i][2], bad: hasil.SIZES[1].rows[i][1] / hasil.SIZES[1].rows[i][2] }))
const SPREAD = training.CLASSES.map((c) => ({ ...c, parts: c.n.map((v) => v / training.MOST * 100) }))
const SPLIT_COLORS = ['#FFC21A', '#7DB3FF', '#4ADE80']
const TP_CARDS = [[id(hasil.TP), 'TP: tebakan benar', 'Objek ditemukan, kelas dan letaknya tepat.', 'is-ok'], [String(hasil.FP), 'FP: tebakan salah', 'Menandai sesuatu yang tidak ada atau salah kelas.', 'is-yellow'], [String(hasil.FN), 'FN: terlewat', 'Objeknya ada, tetapi tidak ditemukan.', 'is-bad']]
const MAP_STEPS = ['Semua tebakan satu kelas diurutkan dari yang paling yakin.', 'Precision dan Recall dihitung berulang dari urutan teratas, lalu digambar sebagai kurva.', 'Luas di bawah kurva itu adalah AP untuk kelas tersebut.', 'Rata-rata AP dari 12 kelas adalah mAP. mAP@0.5:0.95 merata-rata sepuluh syarat IoU, 0,5 sampai 0,95.']
const NMS_STEPS = ['Urutkan kotak dari skor tertinggi.', 'Simpan kotak pertama.', 'Buang kotak lain yang kelasnya sama dan IoU-nya lebih dari 0,7.', 'Ulangi untuk kotak berikutnya sampai habis.']
const CALC = [
  ['① Konvolusi + aktivasi SiLU', 'Jumlah perkalian piksel dengan bobot filter, ditambah bias, lalu SiLU. Contoh 1 piksel (R 0,83 · G 0,71 · B 0,16):',
    ['z = 0,83×0,60 + 0,71×(−0,20) + 0,16×0,90 + 0,10', '  = 0,498 − 0,142 + 0,144 + 0,10 = 0,600', 'SiLU(z) = z × sigmoid(z) = 0,600 × 0,646 = 0,387']],
  ['② Berapa banyak kandidat kotak?', 'Head menebak satu kandidat di setiap sel dari 3 peta fitur. Stride kecil berarti grid rapat, cocok untuk objek kecil.',
    [...GRIDS.map((g) => `${g[0]} (${g[1]})`.padEnd(20) + '= ' + g[2]), 'jumlah'.padEnd(20) + '= 8.400 kandidat']],
  ['③ Menghitung koordinat kotak', 'Kandidat di peta 80×80, kolom 39, baris 26. Head memprediksi jarak dari pusat sel ke empat sisi kotak.',
    ['pusat = ((39+0,5)×8, (26+0,5)×8) = (316, 212)', 'jarak ≈ (32, 29, 32, 29) px', 'x1 = 284   y1 = 183', 'x2 = 348   y2 = 241   (64 × 58 px)']],
  ['④ Menghitung skor kelas (sigmoid)', 'Satu angka mentah (logit) per kelas diubah sigmoid menjadi peluang 0 sampai 1:',
    ['sigmoid(x) = 1 ÷ (1 + e^−x)', ...LOGITS.map((l) => `${l[0].padEnd(10)} logit ${l[1].padStart(5)} → ${l[3]}`)]],
]
const FEATURES = [
  ['Sumber foto', 'Unggah file, ambil dari kamera, tempel dari clipboard, atau klik salah satu dari enam foto contoh.'],
  ['Pengaturan', 'Zona kerja (pit, jalan hauling, workshop, crusher) dan slider confidence 0,05 sampai 0,95, bawaan 0,25.'],
  ['Tiga tampilan hasil', 'Gambar dengan kotak berwarna, animasi deteksi satu per satu, dan plot interaktif yang bisa di-zoom.'],
  ['Laporan otomatis', 'Jumlah per kelas, kelengkapan APD tiap pekerja, penjelasan, daftar objek, dan foto hasil yang bisa diunduh.'],
]
const CAMERA = [
  ['Diproses di perangkat', 'YOLO11s berjalan di browser. Gambar kamera tidak diunggah ke server.'],
  ['Deteksi terus-menerus', 'Setiap frame dicek; jumlah pekerja, pelanggaran aktif, latensi, dan durasi pantau tampil langsung.'],
  ['Bunyi peringatan', 'Berbunyi saat ada pelanggaran; ambang bawaan 0,40 supaya tidak terlalu sering salah alarm.'],
  ['Log pelanggaran', 'Setiap pelanggaran dicatat dengan waktu dan zona, lalu bisa diunduh sebagai CSV.'],
]
const RULE_CARDS = [
  ['Satu pelanggaran cukup', 'Satu saja kelas no_ dengan confidence di atas ambang membuat foto atau zona berstatus TIDAK PATUH.'],
  ['APD dicocokkan ke pekerja', `Kotak APD dianggap milik seorang pekerja jika minimal ${Math.round(MIN_IOA * 100)}% luasnya berada di dalam kotak pekerja itu.`],
  ['Ragu, cek manual', `Deteksi dengan confidence di bawah ${id(LOW_CONF, 2)} ditandai perlu dicek manual oleh petugas.`],
]
const PAPER_LINKS = (() => {
  const seen = new Set(), all = []
  for (const src of [home.SOURCES, teori.SOURCES, hasil.SOURCES]) for (const [t, u] of src) { const k = t.slice(0, 40); if (!seen.has(k)) { seen.add(k); all.push([t, u]) } }
  const half = Math.ceil(all.length / 2)
  return [all.slice(0, half), all.slice(half)]
})()
const grey = (v) => ({ background: `rgb(${v},${v},${v})`, color: v > 110 ? '#0F1419' : '#E8ECEF' })

// Grafik garis kurva belajar, satu per kurva.
const CHARTS = training.CURVES.map((c) => {
  const L = 40, R = 520, T = 10, B = 190
  const x = (i, n) => L + i / (n - 1) * (R - L), y = (v) => B - (v - c.min) / (c.max - c.min) * (B - T)
  return {
    title: c.title, note: c.note, text: c.text, L, R,
    lines: c.series.map((s) => ({ name: s.name, color: s.color === '#C98F00' ? '#FFC21A' : '#7DB3FF', d: 'M' + s.v.map((v, i) => x(i, s.v.length).toFixed(1) + ' ' + y(v).toFixed(1)).join('L') })),
    ticks: c.ticks.map((t) => ({ t: id(t, 1), y: y(t) })), epochs: [1, 10, 20, 30, 40, 50].map((e) => ({ e, x: x(e - 1, 50) })),
  }
})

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
      if (e.altKey || e.ctrlKey || e.metaKey || e.target?.tagName === 'SELECT') return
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
      SLIDES, DIVIDERS, AGENDA, home, teori, training, hasil, PART_ROWS, LAYER_ROWS, DIAGRAM_NOTES, FACTS, NUMBERS, CLASSES_AP, METRIC_ROWS, SIZE_ROWS, SPREAD, SPLIT_COLORS,
      TP_CARDS, MAP_STEPS, NMS_STEPS, CALC, FEATURES, CAMERA, RULE_CARDS, PAPER_LINKS, CHARTS, STAGES, DIMS, FILTER, PATCHES, MAPS, TENSOR_STEPS, ITEMS, YOLO, VIOLATING, COMPLIANT,
      at, slide, scale, root, full, go, close, toggleFull, open, touchStart, touchEnd, id, pct, grey,
    }
  },
  template: `
    <div ref="root" class="deck" tabindex="-1" role="dialog" aria-modal="true" aria-label="Presentasi" @touchstart.passive="touchStart" @touchend="touchEnd">
      <div class="deck__room">
        <article class="deck__slide" :style="{ transform: 'translate(-50%, -50%) scale(' + scale + ')' }" :aria-label="'Slide ' + (at + 1) + ' dari ' + SLIDES.length + ': ' + slide.title">
          <transition name="deck" mode="out-in"><div :key="at" class="deck__body" :class="'deck__body--' + slide.key">

            <template v-if="slide.key === 'sampul'">
              <div class="deck__cover">
                <div><span class="eyebrow">UAS Computer Vision · S-2 Magister Teknik Informatika</span>
                  <h1>Deteksi Alat Pelindung Diri (APD) di Area Pertambangan dengan YOLO11s</h1>
                  <p>Model deteksi objek yang mengenali APD dan pelanggarannya dari foto atau kamera, langsung di browser.</p>
                  <dl><div><dt>Nama</dt><dd>Muhammad Al farisy</dd></div><div><dt>NIM</dt><dd>251012000019</dd></div><div><dt>Program studi</dt><dd>S-2 Magister Teknik Informatika, Universitas Pamulang</dd></div></dl></div>
                <figure><img src="img/teori/head-sesudah.jpg" alt="Hasil deteksi YOLO11s: tiga pekerja dengan kotak APD, satu pekerja tanpa helm ditandai merah"><figcaption>Hasil model pada foto contoh: 24 objek, satu pelanggaran tanpa helm.</figcaption></figure>
              </div>
            </template>

            <template v-else-if="DIVIDERS[slide.key]">
              <div class="deck__divider"><b>{{ DIVIDERS[slide.key][0] }}</b><h1>{{ DIVIDERS[slide.key][1] }}</h1><p>{{ DIVIDERS[slide.key][2] }}</p></div>
            </template>

            <template v-else-if="slide.key === 'terima'">
              <div class="deck__thanks"><span class="eyebrow">Penutup</span><h1>Terima kasih</h1><p>Silakan bertanya.</p>
                <dl><div><dt>Website</dt><dd>mhdalfarisy.github.io/alfarisy_hse</dd></div><div><dt>Kode dan notebook</dt><dd>github.com/mhdalfarisy/UAS-Computer-Vision-S2</dd></div></dl>
                <small>Muhammad Al farisy · 251012000019 · S-2 Magister Teknik Informatika Universitas Pamulang</small></div>
            </template>

            <template v-else>
              <header><span class="eyebrow">{{ slide.chapter }}</span><h2>{{ slide.title }}</h2></header>

              <div v-if="slide.key === 'agenda'" class="deck__cards deck__cards--3"><div v-for="(a, i) in AGENDA" :key="a[0]" class="deck__box deck__agenda"><b class="deck__big">{{ String(i + 1).padStart(2, '0') }}</b><h3>{{ a[0] }}</h3><p>{{ a[1] }}</p></div></div>

              <div v-else-if="slide.key === 'latar'" class="deck__two">
                <ul class="deck__points">
                  <li><b>Risiko tinggi.</b> Kasus kecelakaan kerja naik dari 298.137 (2022) menjadi 370.747 (2023), dan 356.383 pada Januari sampai Oktober 2024 (Susanto, 2025).</li>
                  <li><b>APD wajib.</b> UU No. 1 Tahun 1970 dan PER.08/MEN/VII/2010 mewajibkan APD disediakan dan dipakai.</li>
                  <li><b>Pengawasan manual</b> sulit menjangkau semua area terus-menerus, sehingga pelanggaran bisa luput.</li>
                  <li><b>Computer vision</b> sudah dipakai untuk menemukan pekerja tanpa helm (Fang dkk., 2018), dan YOLO cocok untuk deteksi langsung (Nath dkk., 2020).</li>
                  <li><b>Celah penelitian:</b> studi sebelumnya fokus pada helm dan rompi. Penelitian ini memakai 12 kelas, termasuk sarung tangan, sepatu, kacamata, dan lima kelas pelanggaran.</li>
                </ul>
                <figure class="deck__box"><h3>Kasus kecelakaan kerja di Indonesia</h3>
                  <div v-for="c in home.CASES" :key="c.year" class="deck__bar"><span>{{ c.year }}<small v-if="c.note">{{ c.note }}</small></span><i><b :style="{ width: c.n / home.MAX_CASES * 100 + '%' }" :class="{ 'is-partial': c.note }"></b></i><em>{{ c.text }}</em></div>
                  <small>Data 2024 baru 10 bulan. Sumber: Kemnaker, dikutip Susanto (2025). Model dilatih dengan foto konstruksi, lalu diterapkan untuk area tambang yang memakai APD serupa.</small></figure>
              </div>

              <template v-else-if="slide.key === 'hse'">
                <div class="deck__cards deck__cards--3"><div v-for="e in home.EVIDENCE" :key="e[1]" class="deck__box"><b class="deck__big">{{ e[0] }}</b><h3>{{ e[1] }}</h3><p>{{ e[2] }}</p><small>{{ e[3] }}</small></div></div>
                <p class="deck__note"><b>Cara membaca:</b> odds adalah perbandingan peluang terjadi dengan peluang tidak terjadi, dan AOR adalah odds setelah faktor lain diperhitungkan, jadi odds 58% lebih rendah tidak sama dengan risiko turun 58%. Penelitian ini tidak mengukur penurunan angka kecelakaan; tindak lanjut tetap dilakukan petugas HSE.</p>
              </template>

              <div v-else-if="slide.key === 'yolo'" class="deck__cards deck__cards--3 deck__cards--fill"><div v-for="r in home.REASONS" :key="r[1]" class="deck__box"><b class="deck__big deck__big--m">{{ r[0] }}</b><h3>{{ r[1] }}</h3><p class="is-small">{{ r[2] }}</p></div></div>

              <template v-else-if="slide.key === 'jurnal'">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Penelitian</th><th scope="col">Jurnal</th><th scope="col">Bidang</th><th scope="col">Temuan</th></tr></thead>
                  <tbody><tr v-for="p in home.PAPERS" :key="p[0]"><th scope="row">{{ p[0] }}</th><td class="is-soft">{{ p[1] }}</td><td class="is-yellow">{{ p[2] }}</td><td class="is-soft">{{ p[3] }}</td></tr></tbody></table>
                <p class="deck__plain"><b>Keterbatasan:</b> {{ VIOLATING - YOLO.caught }} dari {{ VIOLATING }} foto pelanggaran masih lolos, dan objek kecil seperti kacamata paling sulit dikenali. Hasil tetap perlu diperiksa petugas.</p>
              </template>

              <ol v-else-if="slide.key === 'rumusan'" class="deck__cards deck__cards--2"><li v-for="(g, i) in home.GOALS" :key="g[0]" class="deck__box deck__goal"><i>{{ i + 1 }}</i><div><h3>{{ g[2] }}</h3><p><b class="is-yellow">{{ g[0] }}.</b> {{ g[1] }}</p></div></li></ol>

              <template v-else-if="slide.key === 'manfaat'">
                <div class="deck__cards deck__cards--3"><div v-for="b in home.BENEFITS" :key="b[1]" class="deck__box"><i class="deck__dot" :style="{ background: b[0] }"></i><h3>{{ b[1] }}</h3><p>{{ b[2] }}</p></div></div>
                <div class="deck__box deck__box--well"><h3>Batasan penelitian</h3><ul class="deck__points deck__points--s">
                  <li>Model: YOLO11s (versi kecil YOLO11) dengan transfer learning dari bobot COCO.</li><li>Data: Construction-PPE (Ultralytics), 1.000 foto, 12 kelas, lisensi CC BY 4.0.</li>
                  <li>Penerapan: website untuk skenario area tambang; model berjalan di browser, foto tidak dikirim ke server.</li></ul></div>
              </template>

              <template v-else-if="slide.key === 'konsep'">
                <p class="deck__lead">Deteksi objek menjawab dua pertanyaan: objek apa, dan di mana. YOLO menjawab keduanya sekaligus dengan satu jaringan saraf konvolusi (Redmon dkk., 2016).</p>
                <ol class="deck__steps"><li v-for="(c, i) in teori.CONCEPT" :key="c[0]"><i>{{ i + 1 }}</i><b>{{ c[0] }}</b><p>{{ c[1] }}</p></li></ol>
                <div class="deck__cards deck__cards--3 deck__facts"><div v-for="f in FACTS" :key="f[0]" class="deck__box"><b class="deck__big">{{ f[0] }}</b><p>{{ f[1] }}</p></div></div>
              </template>

              <div v-else-if="slide.key === 'banding'" class="deck__two deck__two--wide">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Bagian</th><th scope="col">YOLO pertama (2016)</th><th scope="col">YOLO11s</th></tr></thead>
                  <tbody><tr v-for="r in teori.COMPARE" :key="r[0]"><th scope="row">{{ r[0] }}</th><td>{{ r[1] }}</td><td class="is-yellow">{{ r[2] }}</td></tr></tbody></table>
                <div><h3 class="deck__sub">Perkembangan singkat</h3><ol class="deck__time"><li v-for="(h, i) in teori.HISTORY" :key="h[0]" :class="{ 'is-now': i === 3 }"><b>{{ h[0] }} <span>{{ h[1] }}</span></b><p>{{ h[2] }}</p></li></ol></div>
              </div>

              <div v-else-if="slide.key === 'istilah'" class="deck__cards deck__cards--3 deck__terms"><div v-for="t in teori.TERMS" :key="t[0]" class="deck__box"><h3>{{ t[0] }}</h3><p>{{ t[1] }}</p></div></div>

              <template v-else-if="slide.key === 'bnh'">
                <p class="deck__lead">{{ teori.LAYERS.length }} layer dan {{ id(teori.TOTAL) }} parameter, dibaca langsung dari file model hasil training (best.pt).</p>
                <div class="deck__flow"><template v-for="(p, i) in PART_ROWS" :key="p.name"><div class="deck__box deck__part" :style="{ '--c': p.color }">
                  <h3>{{ p.name }}</h3><b>{{ p.job }}</b><p>{{ p.text }}</p><small>{{ p.layers }} · {{ p.params }} parameter ({{ p.share }}%)</small><i class="deck__share"><b :style="{ width: p.share + '%' }"></b></i></div><span v-if="i < 2" class="deck__arrow" aria-hidden="true">→</span></template></div>
              </template>

              <div v-else-if="slide.key === 'diagram'" class="deck__diagram">
                <svg viewBox="-2 0 1194 762" role="img" aria-label="Diagram arsitektur YOLO11s: backbone layer 0 sampai 10, neck layer 11 sampai 22, head layer 23">
                  <defs><marker id="ujung-deck" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#8796A3"/></marker></defs>
                  <text v-for="h in teori.HEADS" :key="h.text" :x="h.x" y="22" text-anchor="middle" class="net__head" :fill="h.color">{{ h.text }}</text>
                  <path v-for="d in teori.LINES" :key="d" :d="d" class="net__line" marker-end="url(#ujung-deck)"/>
                  <path v-for="d in teori.SKIPS" :key="d" :d="d" class="net__line net__line--skip" marker-end="url(#ujung-deck)"/>
                  <path v-for="d in teori.OUTS" :key="d" :d="d" class="net__line" marker-end="url(#ujung-deck)"/>
                  <g><rect x="0" y="42" :width="teori.W" :height="teori.H" rx="9" fill="#1F2830" stroke="#3A4652"/><text x="12" y="67" class="net__name">Gambar</text><text :x="teori.W - 12" y="67" text-anchor="end" class="net__out">640×640×3</text></g>
                  <g v-for="n in teori.NODES" :key="n.key" class="net__node" :style="{ '--c': n.color }"><rect :x="n.x" :y="n.y" :width="teori.W" :height="teori.H" rx="9"/><text :x="n.x + 12" :y="n.y + 25" class="net__name">{{ n.title }}</text><text :x="n.x + teori.W - 12" :y="n.y + 25" text-anchor="end" class="net__out">{{ n.out }}</text></g>
                  <g v-for="k in teori.LINKS" :key="k.label" class="net__tag"><rect :x="k.cx - k.w / 2" :y="k.cy - 11" :width="k.w" height="22" rx="11"/><text :x="k.cx" :y="k.cy + 4" text-anchor="middle">{{ k.label }}</text></g>
                </svg>
                <div class="deck__stack"><div v-for="d in DIAGRAM_NOTES" :key="d[0]" class="deck__box deck__box--s"><h3 :style="{ color: d[2] }">{{ d[0] }}</h3><p>{{ d[1] }}</p></div></div>
              </div>

              <template v-else-if="slide.key === 'pindah'">
                <p class="deck__note">Makin dalam, peta Backbone makin kecil: makin paham isi gambar, tetapi detail letaknya makin hilang. Karena itu Neck mengambil P3 (layer 4), P4 (layer 6), dan P5 (layer 10), lalu menggabungkan konteks dan detail. Dua peta hanya bisa ditumpuk kalau lebar dan tingginya sama.</p>
                <div class="deck__cards deck__cards--2"><div v-for="k in teori.LINKS" :key="k.label" class="deck__box deck__link"><div><span class="deck__chip">{{ k.label }}</span><h3>{{ k.title }}</h3></div><p>{{ k.text }}</p></div></div>
              </template>

              <table v-else-if="slide.key.startsWith('layer')" class="deck__table deck__table--layers"><thead><tr><th scope="col">Layer</th><th scope="col">Tipe</th><th scope="col">Masukan dari</th><th scope="col">Keluaran</th><th scope="col" class="num">Parameter</th><th scope="col">Tugas</th></tr></thead>
                <tbody><tr v-for="l in LAYER_ROWS[+slide.key.slice(-1) - 1]" :key="l.id"><th scope="row" :style="{ color: l.color }">{{ l.id }}</th><td><b>{{ l.type }}</b></td><td class="is-soft">{{ l.fromText }}</td><td><code>{{ l.out }}</code></td><td class="num" :class="{ 'is-faint': !l.params }">{{ l.paramText }}</td><td class="is-soft">{{ l.role }}</td></tr></tbody></table>

              <div v-else-if="slide.key === 'blok'" class="deck__cards deck__cards--3 deck__cards--fill"><div v-for="b in teori.BLOCK_CARDS" :key="b.name" class="deck__box"><h3 class="is-yellow">{{ b.name }}</h3><code class="deck__chain">{{ b.chain.join('  →  ') }}</code><p class="is-small">{{ b.text }}</p></div></div>

              <div v-else-if="slide.key === 'exBackbone'" class="deck__shots deck__shots--3 deck__shots--s"><figure v-for="s in teori.BACKBONE" :key="s[0]"><img :src="'img/teori/' + s[0] + '.jpg'" :alt="s[1] + '. ' + s[3]"><figcaption><b>{{ s[1] }} <code>{{ s[2] }}</code></b>{{ s[3] }}</figcaption></figure></div>

              <template v-else-if="slide.key === 'exNeck'">
                <div class="deck__shots deck__shots--3 deck__shots--s deck__signs"><figure v-for="(s, i) in teori.FUSION" :key="s[0]"><img :src="'img/teori/' + s[0] + '.jpg'" :alt="s[1] + '. ' + s[3]"><figcaption><b>{{ s[1] }} <code>{{ s[2] }}</code></b>{{ s[3] }}</figcaption><em v-if="i < 2" aria-hidden="true">{{ ['+', '='][i] }}</em></figure></div>
                <h3 class="deck__sub">Hasil Neck: tiga peta untuk tiga ukuran objek</h3>
                <div class="deck__shots deck__shots--3 deck__shots--xs"><figure v-for="s in teori.NECK_OUT" :key="s[0]"><img :src="'img/teori/' + s[0] + '.jpg'" :alt="s[1] + '. ' + s[3]"><figcaption><b>{{ s[1] }} <code>{{ s[2] }}</code></b>{{ s[3] }}</figcaption></figure></div>
              </template>

              <template v-else-if="slide.key === 'exHead'">
                <div class="deck__shots deck__shots--3 deck__shots--s"><figure v-for="s in teori.HEAD_OUT" :key="s[0]"><img :src="'img/teori/' + s[0] + '.jpg'" :alt="s[1] + '. ' + s[3]"><figcaption><b>{{ s[1] }} <code>{{ s[2] }}</code></b>{{ s[3] }}</figcaption></figure></div>
                <h3 class="deck__sub">Terakhir, kotak ganda dibuang (NMS)</h3>
                <div class="deck__shots deck__shots--nms deck__signs"><figure v-for="(s, i) in teori.NMS_OUT" :key="s[0]"><img :src="'img/teori/' + s[0] + '.jpg'" :alt="s[1] + '. ' + s[3]"><figcaption><b>{{ s[1] }} <code>{{ s[2] }}</code></b>{{ s[3] }}</figcaption><em v-if="!i" aria-hidden="true">→</em></figure></div>
              </template>

              <div v-else-if="slide.key === 'iou'" class="deck__cards deck__cards--2 deck__cards--fill">
                <div class="deck__box"><h3>① IoU: seberapa pas dua kotak</h3><p class="is-small">Luas irisan dibagi luas gabungan. Nilainya 0 kalau tidak bersentuhan dan 1 kalau sama persis.</p>
                  <div class="deck__iou"><svg viewBox="0 0 200 170" role="img" aria-label="Dua kotak 100 kali 100 piksel yang bergeser 20 piksel">
                    <rect width="200" height="170" rx="8" fill="#121820"/><rect x="30" y="20" width="110" height="110" fill="none" stroke="#4ADE80" stroke-width="2"/><rect x="52" y="42" width="110" height="110" fill="none" stroke="#7DB3FF" stroke-width="2"/><rect x="52" y="42" width="88" height="88" fill="#FFC21A" fill-opacity=".3"/>
                    <text x="36" y="36" fill="#4ADE80">asli</text><text x="156" y="146" text-anchor="end" fill="#7DB3FF">tebakan</text><text x="96" y="90" text-anchor="middle" fill="#FFD65C">irisan</text></svg>
                    <pre>kotak 100×100, geser 20 px
irisan   = 80×80 = 6.400
gabungan = 2×10.000 − 6.400
         = 13.600
IoU = 6.400 ÷ 13.600 = <mark>0,47</mark></pre></div>
                  <small>Dipakai untuk menilai tebakan benar (IoU ≥ 0,5), untuk NMS, dan di dalam loss CIoU.</small></div>
                <div class="deck__box"><h3>② NMS: membuang kotak ganda</h3><p class="is-small">Satu helm bisa ditebak oleh beberapa sel sekaligus. Non-Maximum Suppression menyisakan yang terbaik:</p>
                  <ol class="deck__num"><li v-for="(t, i) in NMS_STEPS" :key="t"><i>{{ i + 1 }}</i>{{ t }}</li></ol>
                  <small>Contoh nyata: 222 kotak sebelum NMS menjadi 24 kotak sesudahnya. Batas 0,7 adalah nilai yang dipakai website.</small></div>
              </div>

              <div v-else-if="slide.key === 'dfl'" class="deck__cards deck__cards--2 deck__cards--fill">
                <div class="deck__box"><h3>③ DFL: menebak letak sisi kotak</h3><p class="is-small">Model tidak menebak satu angka jarak, tetapi peluang untuk 16 pilihan jarak (0 sampai 15 sel). Jarak akhirnya adalah rata-rata berbobot (Li dkk., 2020).</p>
                  <div class="deck__iou"><div class="dfl deck__dfl" role="img" aria-label="Peluang jarak: 3 sel 0,2, 4 sel 0,7, dan 5 sel 0,1"><div v-for="d in teori.DFL" :key="d[0]"><small>{{ d[1] ? String(d[1]).replace('.', ',') : '0' }}</small><i :style="{ height: d[1] * 120 + 2 + 'px' }"></i><code>{{ d[0] }}</code></div></div>
                    <pre>jarak = 3×0,2 + 4×0,7
      + 5×0,1 = <mark>3,9 sel</mark>
peta 80×80 (stride 8):
3,9 × 8 = <mark>31,2 piksel</mark></pre></div></div>
                <div class="deck__box"><h3>④ Loss: nilai kesalahan saat belajar</h3><p class="is-small">Saat training, tebakan dibandingkan dengan label asli. Makin kecil loss, makin benar tebakannya.</p>
                  <p class="deck__formula">Loss = 7,5×CIoU + 0,5×BCE + 1,5×DFL</p>
                  <ul class="deck__losses"><li v-for="l in teori.LOSSES" :key="l[1]"><code>{{ l[0] }}</code><span><b>{{ l[1] }} · {{ l[2] }}</b> {{ l[3] }}</span></li></ul>
                  <small>Bobot diambil dari pengaturan training model ini: 50 epoch, mulai dari bobot pretrained.</small></div>
              </div>

              <div v-else-if="slide.key === 'plusMinus'" class="deck__cards deck__cards--2 deck__cards--fill">
                <div class="deck__box"><h3 class="is-ok">Kelebihan YOLO</h3><ul class="deck__marks deck__marks--ok"><li v-for="s in teori.STRENGTHS" :key="s">{{ s }}</li></ul></div>
                <div class="deck__box"><h3 class="is-bad">Keterbatasan</h3><ul class="deck__marks deck__marks--bad"><li v-for="s in teori.LIMITS" :key="s">{{ s }}</li></ul></div>
              </div>

              <template v-else-if="slide.key === 'dataset'">
                <div class="deck__intro"><p>Dataset terbuka berlisensi CC BY 4.0 berisi foto konstruksi, gudang, dan bengkel. Labelnya mencakup APD yang dipakai dan yang <b>tidak</b> dipakai, jadi model bisa langsung menebak pelanggaran.</p>
                  <div class="deck__figs"><div><b>1.000</b>foto</div><div><b>14.863</b>kotak berlabel</div><div><b>12</b>kelas</div></div></div>
                <div class="deck__shots deck__shots--3"><figure v-for="p in training.PHOTOS" :key="p[0]"><img :src="'img/uji/' + p[0] + '.jpg'" :alt="p[1] + '. ' + p[2]"><figcaption><b>{{ p[1] }}</b>{{ p[2] }}</figcaption></figure></div>
                <p class="deck__credit"><span class="deck__key" style="--c: #3B82F6">Pekerja</span><span class="deck__key" style="--c: #22C55E">APD dipakai</span><span class="deck__key" style="--c: #EF4444">Pelanggaran</span> Foto latih dengan kotak label aslinya. Ultralytics Construction-PPE, CC BY 4.0.</p>
              </template>

              <div v-else-if="slide.key === 'sebaran'" class="deck__two deck__two--wide">
                <div class="deck__box"><ul class="deck__legend"><li v-for="(n, i) in ['Latih', 'Validasi', 'Uji']" :key="n" :style="{ '--c': SPLIT_COLORS[i] }">{{ n }}</li></ul>
                  <div v-for="c in SPREAD" :key="c.name" class="deck__stackbar"><span :class="{ 'is-bad': c.bad }">{{ c.name }}</span><i><b v-for="(w, k) in c.parts" :key="k" :style="{ width: w + '%', background: SPLIT_COLORS[k] }"></b></i><em>{{ id(c.total) }}</em></div></div>
                <div class="deck__stack">
                  <div class="deck__box"><b class="deck__big">{{ id(SPREAD[0].total) }}</b><h3>{{ SPREAD[0].name }}</h3><p>kelas dengan contoh terbanyak</p></div>
                  <div class="deck__box"><b class="deck__big is-bad">{{ id(SPREAD[11].total) }}</b><h3>{{ SPREAD[11].name }}</h3><p>sekitar {{ Math.round(SPREAD[0].total / SPREAD[11].total) }} kali lebih sedikit</p></div>
                  <p class="is-small is-soft">Contoh yang sedikit membuat kelas lebih sulit dipelajari. Sekitar 32% objek berukuran kecil (kurang dari 32×32 piksel). Merah = kelas pelanggaran.</p></div>
              </div>

              <template v-else-if="slide.key === 'bagi'">
                <p class="deck__lead">Dataset aslinya punya 800 foto latih dan 200 foto validasi. Dalam penelitian ini, 200 foto validasi dijadikan data uji, lalu sebagian foto latih dipisahkan untuk validasi.</p>
                <div class="deck__cards deck__cards--3"><div v-for="s in training.SPLITS" :key="s[1]" class="deck__box" :style="{ borderTopColor: s[2] }"><b class="deck__big deck__big--l" :style="{ color: s[2] }">{{ s[0] }}</b><h3>{{ s[1] }}</h3><p>{{ s[3] }}</p></div></div>
                <div class="deck__splitbar"><b style="width: 68%; background: #FFC21A">68% latih</b><b style="width: 12%; background: #7DB3FF">12% val</b><b style="width: 20%; background: #4ADE80">20% uji</b></div>
                <p class="deck__plain"><b>Pemeriksaan kebocoran data:</b> file semua foto dibandingkan, dan tidak ada foto uji yang sama atau nyaris sama dengan foto latih maupun validasi.</p>
              </template>

              <table v-else-if="slide.key === 'atur'" class="deck__table deck__table--grid"><thead><tr><th scope="col">Pengaturan</th><th scope="col">Nilai</th><th scope="col">Artinya</th></tr></thead>
                <tbody><tr v-for="s in training.SETTINGS" :key="s[0]"><th scope="row">{{ s[0] }}</th><td><code>{{ s[1] }}</code></td><td class="is-soft">{{ s[2] }}</td></tr></tbody></table>

              <div v-else-if="slide.key === 'augmentasi'" class="deck__two">
                <div class="deck__stack"><p class="is-soft">Dengan hanya 680 foto latih, model mudah menghafal. Karena itu fotonya diubah secara acak setiap kali dipakai.</p>
                  <div v-for="a in training.AUGMENTS" :key="a[0]" class="deck__box deck__box--s"><p><b class="is-yellow">{{ a[0] }}.</b> {{ a[1] }}</p></div></div>
                <figure class="deck__shot"><img src="img/uji/mosaic.jpg" alt="Empat foto berbeda digabung menjadi satu gambar latihan"><figcaption><b>Contoh mosaic dari training ini.</b> Empat foto menjadi satu gambar latihan. Angka pada kotak adalah nomor kelas. Mosaic dimatikan pada 10 epoch terakhir.</figcaption></figure>
              </div>

              <div v-else-if="slide.key === 'kurva'" class="deck__cards deck__cards--2 deck__cards--fill"><figure v-for="c in CHARTS" :key="c.title" class="deck__box"><h3>{{ c.title }} <small>{{ c.note }}</small></h3>
                <ul class="deck__legend"><li v-for="l in c.lines" :key="l.name" :style="{ '--c': l.color }">{{ l.name }}</li></ul>
                <svg class="deck__chart" viewBox="0 0 540 214" role="img" :aria-label="c.title + ' per epoch'"><g v-for="t in c.ticks" :key="t.t"><path :d="'M' + c.L + ' ' + t.y + 'H' + c.R" class="deck__grid"/><text :x="c.L - 8" :y="t.y + 4" text-anchor="end">{{ t.t }}</text></g>
                  <text v-for="e in c.epochs" :key="e.e" :x="e.x" y="208" text-anchor="middle">{{ e.e }}</text><path v-for="l in c.lines" :key="l.name" :d="l.d" :stroke="l.color" class="deck__line"/></svg>
                <p class="is-small">{{ c.text }}</p></figure></div>

              <div v-else-if="slide.key === 'tertangkap'" class="deck__two">
                <div class="deck__box"><div class="deck__figures"><div><b class="is-ok">{{ YOLO.caught }}</b><span>tertangkap</span></div><div><b class="is-bad">{{ hasil.MISSED }}</b><span>lolos</span></div><div><b>{{ YOLO.falseAlarm }}</b><span>alarm palsu</span></div></div>
                  <div class="dots deck__dots" role="img" :aria-label="YOLO.caught + ' tertangkap dan ' + hasil.MISSED + ' lolos'"><i v-for="n in VIOLATING" :key="n" :class="{ 'is-missed': n > YOLO.caught }"></i></div>
                  <small>Satu kotak = satu foto pelanggaran. Hijau tertangkap, merah lolos.</small></div>
                <div class="deck__box"><h3>Cara membacanya</h3><ul class="deck__points deck__points--s">
                  <li>{{ pct(YOLO.caught, VIOLATING) }} foto pelanggaran tertangkap, yaitu {{ YOLO.caught }} dari {{ VIOLATING }} foto.</li>
                  <li>{{ hasil.MISSED }} foto pelanggaran lolos, jadi pemeriksaan oleh pengawas K3 tetap diperlukan.</li>
                  <li>Jarang salah alarm: hanya {{ YOLO.falseAlarm }} dari {{ COMPLIANT }} foto patuh yang keliru ditandai melanggar.</li>
                  <li>Aturannya: satu saja pelanggaran dengan confidence minimal 0,25 membuat foto dinilai tidak patuh.</li></ul></div>
              </div>

              <div v-else-if="slide.key === 'perFoto'" class="deck__two">
                <div class="deck__stack"><table class="deck__table deck__quad"><thead><tr><th></th><th scope="col">Model: melanggar</th><th scope="col">Model: patuh</th></tr></thead>
                  <tbody><tr><th scope="row">Aslinya melanggar</th><td><b class="is-ok">{{ YOLO.caught }}</b> tertangkap (TP)</td><td><b class="is-bad">{{ hasil.MISSED }}</b> lolos (FN)</td></tr>
                    <tr><th scope="row">Aslinya patuh</th><td><b class="is-bad">{{ YOLO.falseAlarm }}</b> alarm palsu (FP)</td><td><b class="is-ok">{{ hasil.CLEAN }}</b> benar patuh (TN)</td></tr></tbody></table>
                  <p class="is-small is-faint">Specificity dan akurasi dihitung dari hanya 32 foto patuh, jadi angkanya masih kasar. Menjawab “melanggar” untuk semua foto pun sudah benar 168 dari 200 (84%).</p></div>
                <div class="deck__stack"><div v-for="m in hasil.IMAGE_METRICS" :key="m[0]" class="deck__box deck__metric"><div><h3>{{ m[0] }}</h3><code>{{ m[1] }}</code></div><b>{{ m[2] }}</b><p>{{ m[3] }}</p></div></div>
              </div>

              <table v-else-if="slide.key === 'metrik'" class="deck__table deck__table--compact"><thead><tr><th scope="col">Metrik</th><th scope="col" class="num">Nilai</th><th scope="col">Artinya</th></tr></thead>
                <tbody><tr v-for="r in METRIC_ROWS" :key="r.label"><th scope="row">{{ r.label }}</th><td class="num deck__val">{{ r.value }}</td><td class="is-soft">{{ r.meaning }}</td></tr></tbody></table>

              <template v-else-if="slide.key === 'perObjek'">
                <p class="deck__plain is-soft">Satu tebakan dianggap benar jika kelasnya sama dan IoU-nya minimal 0,5 dengan kotak asli (Padilla dkk., 2020). Dari 2.961 objek di foto uji:</p>
                <div class="deck__cards deck__cards--3"><div v-for="c in TP_CARDS" :key="c[1]" class="deck__box deck__box--s"><b class="deck__big deck__big--m" :class="c[3]">{{ c[0] }}</b><h3>{{ c[1] }}</h3><p class="is-small">{{ c[2] }}</p></div></div>
                <div class="deck__two">
                  <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Metrik</th><th scope="col">Rumus</th><th scope="col" class="num">Hasil</th></tr></thead>
                    <tbody><tr v-for="f in hasil.FORMULAS" :key="f[0]"><th scope="row">{{ f[0] }}</th><td><code>{{ f[1] }}</code><br><small>{{ f[2] }}</small></td><td class="num deck__val">{{ f[3] }}</td></tr></tbody></table>
                  <div class="deck__box deck__box--s"><h3>Lalu apa itu mAP?</h3><ol class="deck__num deck__num--s"><li v-for="(t, i) in MAP_STEPS" :key="t"><i>{{ i + 1 }}</i>{{ t }}</li></ol></div>
                </div>
              </template>

              <div v-else-if="slide.key === 'ap'" class="deck__two deck__two--wide">
                <div class="deck__box"><h3>AP@0.5:0.95 per kelas <small>makin panjang makin akurat</small></h3>
                  <div v-for="c in CLASSES_AP" :key="c.name" class="deck__ap"><span :class="{ 'is-bad': c.bad }">{{ c.name }}</span><i><b :style="{ width: c.v * 100 + '%', background: c.bad ? '#F87171' : '#FFC21A' }"></b></i><em>{{ c.text }}</em></div></div>
                <div class="deck__stack">
                  <div class="deck__box"><b class="deck__big">0,81</b><h3>Person</h3><p>paling mudah dikenali</p></div>
                  <div class="deck__box"><b class="deck__big is-bad">0,15</b><h3>no_goggle</h3><p>paling sulit dikenali</p></div>
                  <p class="is-small is-soft">Kelas berawalan no_ adalah pelanggaran. no_goggle paling sulit: contohnya paling sedikit, dan 65% objeknya di data uji lebih kecil dari 16 piksel.</p></div>
              </div>

              <template v-else-if="slide.key === 'ukuran'">
                <p class="deck__plain is-soft">Penyebab utamanya adalah ukuran. Pada <b>13 dari {{ hasil.MISSED }} foto yang lolos, pelanggaran terbesarnya hanya 14 piksel atau kurang</b> setelah foto diperkecil ke 640 piksel. Pekerjanya terlalu jauh dari kamera.</p>
                <div class="deck__two deck__two--wide">
                  <div class="deck__box"><h3>Porsi objek yang ditemukan menurut ukuran <small>akar luas kotak, gambar 640 px</small></h3>
                    <ul class="deck__legend"><li style="--c: #FFC21A">Semua objek</li><li style="--c: #F87171">Hanya pelanggaran</li></ul>
                    <div v-for="r in SIZE_ROWS" :key="r.size" class="deck__pair"><span>{{ r.size }} px</span><div><p><i><b :style="{ width: r.all * 100 + '%', background: '#FFC21A' }"></b></i><em>{{ pct(r.all, 1, 0) }}</em></p><p><i><b :style="{ width: r.bad * 100 + '%', background: '#F87171' }"></b></i><em>{{ pct(r.bad, 1, 0) }}</em></p></div></div></div>
                  <div class="deck__box"><h3>Cara membacanya</h3><ul class="deck__points deck__points--s"><li>Pelanggaran di bawah 8 piksel hanya {{ pct(SIZE_ROWS[0].bad, 1, 0) }} yang ditemukan.</li><li>Yang 64 piksel ke atas hampir selalu ditemukan ({{ pct(SIZE_ROWS[4].bad, 1, 0) }}).</li><li>Jadi kamera yang terlalu jauh adalah batas utama model ini.</li></ul></div>
                </div>
              </template>

              <template v-else-if="slide.key === 'salah'">
                <div class="deck__mistakes"><figure v-for="m in hasil.MISTAKES" :key="m[0]"><img :src="'img/uji/' + m[0] + '.jpg'" :alt="m[1] + '. ' + m[2]"><figcaption><b :class="m[1].startsWith('Lolos') ? 'is-bad' : 'is-yellow'">{{ m[1] }}</b>{{ m[2] }}</figcaption></figure></div>
                <p class="deck__credit">Kotak merah menandai letak kesalahan, kotak kuning adalah perbesarannya. Foto: Ultralytics Construction-PPE (CC BY 4.0).</p>
              </template>

              <template v-else-if="slide.key === 'matriks'">
                <table class="matrix-table deck__matrix"><thead><tr><th scope="col">Asli ↓ · Tebakan →</th><th v-for="n in hasil.NAMES" :key="n" scope="col"><span :class="{ 'is-bad': n.startsWith('no_') }">{{ n }}</span></th><th scope="col"><span>tidak terdeteksi</span></th></tr></thead>
                  <tbody><tr v-for="r in hasil.ROWS" :key="r.name"><th scope="row" :class="{ 'is-bad': r.bad }">{{ r.name }}</th><td v-for="(c, i) in r.cells" :key="i" :class="{ 'is-hit': c.hit }" :style="c.style">{{ c.n || '' }}</td></tr></tbody></table>
                <p class="deck__plain"><b>Paling sering terlewat:</b> 522 objek tidak terdeteksi, hanya 76 yang tertukar kelasnya. <b>Paling berisiko:</b> pelanggaran dikira APD dipakai pada 50 dari 772 objek, terbanyak no_boots dikira boots (23).</p>
              </template>

              <template v-else-if="slide.key === 'ambang'">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">Confidence</th><th scope="col" class="num">Tertangkap</th><th scope="col" class="num">Lolos</th><th scope="col" class="num">Alarm palsu</th><th scope="col" class="num">Precision objek</th><th scope="col" class="num">Recall objek</th></tr></thead>
                  <tbody><tr v-for="t in hasil.THRESHOLDS" :key="t[0]" :class="{ 'is-pick': t[0] === 0.25 }"><th scope="row">{{ id(t[0], 2) }}{{ t[0] === 0.25 ? ' (dipakai)' : '' }}</th><td class="num">{{ t[1] }} dari {{ VIOLATING }}</td><td class="num">{{ VIOLATING - t[1] }}</td><td class="num">{{ t[2] }} dari {{ COMPLIANT }}</td><td class="num">{{ id(t[3], 3) }}</td><td class="num">{{ id(t[4], 3) }}</td></tr></tbody></table>
                <p class="deck__plain is-soft">Nilai 0,25 adalah bawaan Ultralytics. Untuk mengganti ambang, pilihannya harus diambil dari data validasi, bukan data uji. Coba sendiri dengan slider di halaman Deteksi.</p>
              </template>

              <ol v-else-if="slide.key === 'simpulan'" class="deck__cards deck__cards--2"><li v-for="(c, i) in hasil.CONCLUSIONS" :key="c[0]" class="deck__box deck__goal"><i>{{ i + 1 }}</i><div><h3>{{ c[0] }}</h3><p class="is-small">{{ c[1] }}</p></div></li></ol>

              <div v-else-if="slide.key === 'saran'" class="deck__cards deck__cards--2 deck__cards--fill">
                <div class="deck__box"><h3 class="is-bad">Keterbatasan penelitian</h3><ul class="deck__marks deck__marks--bad deck__marks--s"><li v-for="s in hasil.SCOPE" :key="s">{{ s }}</li></ul></div>
                <div class="deck__box"><h3 class="is-ok">Saran penelitian berikutnya</h3><ul class="deck__marks deck__marks--ok deck__marks--s"><li v-for="s in hasil.NEXT" :key="s">{{ s }}</li></ul></div>
              </div>

              <figure v-else-if="slide.key === 'alur'" class="deck__shot deck__shot--wide"><img src="img/presentasi/web-arsitektur.jpg" alt="Halaman Arsitektur: enam tahap deteksi, isi YOLO11s, dan aturan warna kelas"><figcaption>Tangkapan layar halaman Arsitektur. Kotak 3 (inferensi) berisi Backbone, Neck, dan Head; kotak 5 memakai aturan warna kelas.</figcaption></figure>

              <div v-else-if="slide.key === 'tahapA' || slide.key === 'tahapB'" class="deck__cards deck__cards--3 deck__cards--fill">
                <div v-for="t in STAGES.slice(slide.key === 'tahapA' ? 0 : 3, slide.key === 'tahapA' ? 3 : 6)" :key="t.title" class="deck__box deck__stage"><h3 class="is-yellow">{{ t.title }}</h3><p class="is-small">{{ t.text }}</p>
                  <ol class="deck__num deck__num--s"><li v-for="(s, i) in t.steps" :key="s"><i>{{ i + 1 }}</i>{{ s }}</li></ol>
                  <p class="deck__io"><b class="is-worker">Masukan</b> {{ t.input }}<br><b class="is-ok">Keluaran</b> {{ t.output }}</p></div>
              </div>

              <template v-else-if="slide.key === 'hitung'">
                <div class="deck__cards deck__cards--2"><div v-for="c in CALC" :key="c[0]" class="deck__box deck__box--s"><h3>{{ c[0] }}</h3><p class="is-small">{{ c[1] }}</p><pre>{{ c[2].join('\\n') }}</pre></div></div>
                <p class="deck__plain is-yellow"><b>Skor tertinggi no_helmet 0,74 lolos ambang 0,25. Semua kandidat disusun jadi tensor keluaran 1 × 16 × 8.400 (16 = 4 koordinat + 12 kelas).</b></p>
              </template>

              <template v-else-if="slide.key === 'tensor'">
                <div class="deck__cards deck__cards--4"><div v-for="d in DIMS" :key="d[2]" class="deck__box deck__box--s"><b class="deck__big deck__big--m" :style="{ color: d[0] }">{{ d[1] }}</b><h3>{{ d[2] }}</h3><p class="is-small">{{ d[3] }}</p></div></div>
                <div class="deck__two deck__two--narrow">
                  <div class="deck__box deck__box--well deck__rgb"><div aria-hidden="true"><i style="--c: #3B82F6"></i><i style="--c: #22C55E"></i><i style="--c: #EF4444"></i></div><p>3 lapisan × 640×640 piksel<br><b class="is-yellow">= 1.228.800 angka</b><br><small>float32 · ±4,9 MB</small></p></div>
                  <div><h3 class="deck__sub">Dari foto ke tensor, langkah demi langkah</h3><ol class="deck__num deck__num--s"><li v-for="(t, i) in TENSOR_STEPS" :key="t[0]"><i>{{ i + 1 }}</i><span><b>{{ t[0] }}.</b> {{ t[1] }}</span></li></ol></div>
                </div>
              </template>

              <div v-else-if="slide.key === 'fitur'" class="deck__two">
                <div class="deck__stack"><p class="is-small is-soft">Angka di potongan gambar dikalikan dengan angka filter pada posisi yang sama, lalu dijumlahkan. Filter digeser ke seluruh gambar, dan hasilnya membentuk satu peta fitur.</p>
                  <div v-for="p in PATCHES" :key="p.note" class="deck__box deck__conv"><div class="matrix"><span v-for="(v, i) in p.values" :key="i" :style="grey(v)">{{ v }}</span></div><em>×</em>
                    <div class="matrix"><span v-for="(v, i) in FILTER" :key="i" :class="{ 'is-weight': v }">{{ v }}</span></div><em>=</em><p><b :class="{ 'is-ok': p.sum }">{{ p.sum }}</b>{{ p.note }}</p></div></div>
                <div class="deck__box"><h3>Dari piksel ke “pekerja tanpa helm”</h3>
                  <ol class="deck__maps"><li v-for="m in MAPS" :key="m[0]"><i :style="{ width: 12 + m[3] / 3 + 'px', height: 12 + m[3] / 3 + 'px', borderColor: m[4], background: m[4] + '55' }"></i><code>{{ m[0] }}</code><span>{{ m[1] }}</span><em v-if="m[2]" class="deck__chip">{{ m[2].split(' · ')[0] }}</em></li></ol>
                  <small>Angka terakhir (32, 64, 256…) adalah jumlah filter di layer itu. P3, P4, dan P5 diteruskan ke Neck, lalu ke Head.</small></div>
              </div>

              <template v-else-if="slide.key === 'deteksi'">
                <figure class="deck__shot"><img src="img/presentasi/web-progres.jpg" alt="Panel Progres deteksi: enam tahap selesai dengan waktunya"></figure>
                <div class="deck__cards deck__cards--2"><div v-for="f in FEATURES" :key="f[0]" class="deck__box deck__box--s"><h3>{{ f[0] }}</h3><p class="is-small">{{ f[1] }}</p></div></div>
              </template>

              <div v-else-if="slide.key === 'hasil'" class="deck__two deck__two--shot">
                <figure class="deck__shot"><img src="img/presentasi/web-hasil.jpg" alt="Hasil deteksi: kotak pekerja biru, APD hijau, dan tanpa helm merah"></figure>
                <div class="deck__stack"><div v-for="r in [['3', 'pekerja terdeteksi', 'is-worker'], ['20', 'APD dipakai', 'is-ok'], ['1', 'pelanggaran: tanpa helm', 'is-bad']]" :key="r[1]" class="deck__box deck__stat"><b :class="r[2]">{{ r[0] }}</b><span>{{ r[1] }}</span></div>
                  <div class="deck__box deck__alarm"><small>Status zona</small><b>Stop &amp; tegur pekerja</b><small>Pekerja 2 tidak memakai helm (confidence 0,91).</small></div></div>
              </div>

              <template v-else-if="slide.key === 'laporan'">
                <div class="deck__two deck__two--even">
                  <div class="deck__stack deck__stack--tight"><img class="deck__img" src="img/presentasi/web-kelas.jpg" alt="Jumlah objek per kelas"><img class="deck__img" src="img/presentasi/web-pekerja.jpg" alt="Tabel kelengkapan APD per pekerja: Pekerja 2 tidak memakai helm">
                    <p class="is-small"><b>Kiri:</b> jumlah objek per kelas dan kelengkapan APD tiap pekerja; Pekerja 2 tidak memakai helm.</p></div>
                  <div class="deck__stack deck__stack--tight"><img class="deck__img" src="img/presentasi/web-penjelasan.jpg" alt="Penjelasan otomatis dan daftar objek">
                    <p class="is-small"><b>Kanan:</b> penjelasan otomatis (status, ringkasan per pekerja, alasan, catatan) dan daftar 24 objek beserta confidence.</p></div>
                </div>
                <p class="deck__note">Catatan otomatis: “1 deteksi memiliki confidence di bawah 0,50 (kacamata), sebaiknya dicek manual.” Penjelasan dibuat otomatis dari hasil deteksi, bukan pengganti pemeriksaan K3 oleh petugas.</p>
              </template>

              <template v-else-if="slide.key === 'aturan'">
                <table class="deck__table deck__table--grid"><thead><tr><th scope="col">APD</th><th scope="col">Kelas dipakai</th><th scope="col">Kelas pelanggaran</th><th scope="col">Mengapa penting</th></tr></thead>
                  <tbody><tr v-for="it in ITEMS" :key="it.key"><th scope="row">{{ it.label }}</th><td><code class="is-ok">{{ it.key }}</code></td><td><code class="is-bad">{{ it.bad }}</code></td><td class="is-soft">{{ it.why[0].toUpperCase() + it.why.slice(1) }}</td></tr></tbody></table>
                <div class="deck__cards deck__cards--3"><div v-for="r in RULE_CARDS" :key="r[0]" class="deck__box deck__box--s"><h3>{{ r[0] }}</h3><p class="is-small">{{ r[1] }}</p></div></div>
              </template>

              <div v-else-if="slide.key === 'kamera'" class="deck__two deck__two--shot">
                <figure class="deck__shot"><img src="img/presentasi/web-kamera-atas.jpg" alt="Halaman Kamera Langsung: judul, pengaturan kamera, dan layar kamera"><figcaption>Tangkapan layar halaman Kamera Langsung sebelum kamera dinyalakan.</figcaption></figure>
                <div class="deck__stack deck__stack--tight"><div v-for="c in CAMERA" :key="c[0]" class="deck__box deck__box--s"><h3>{{ c[0] }}</h3><p class="is-small">{{ c[1] }}</p></div></div>
              </div>

              <div v-else-if="slide.key === 'demo'" class="deck__cards deck__cards--2 deck__demo">
                <button type="button" class="deck__box" @click="open('#deteksi')"><icon name="image"/><h3>Deteksi foto</h3><p>Unggah atau pilih foto contoh. Enam tahap deteksi terlihat satu per satu, dan confidence bisa diatur dengan slider.</p><span>Buka halaman Deteksi →</span></button>
                <button type="button" class="deck__box" @click="open('#kamera')"><icon name="camera"/><h3>Kamera langsung</h3><p>Deteksi terus-menerus dari kamera, dengan bunyi peringatan dan log pelanggaran yang bisa diunduh.</p><span>Buka halaman Kamera Langsung →</span></button>
              </div>

              <div v-else-if="slide.key.startsWith('pustaka')" class="deck__refs"><ul v-for="(col, c) in [PAPER_LINKS[+slide.key.slice(-1) - 1].slice(0, Math.ceil(PAPER_LINKS[+slide.key.slice(-1) - 1].length / 2)), PAPER_LINKS[+slide.key.slice(-1) - 1].slice(Math.ceil(PAPER_LINKS[+slide.key.slice(-1) - 1].length / 2))]" :key="c"><li v-for="p in col" :key="p[0]">{{ p[0] }} <span v-if="p[1]">{{ p[1] }}</span></li></ul></div>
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
