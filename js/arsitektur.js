// Halaman Arsitektur: enam tahap deteksi yang bisa diklik, contoh perhitungan, tensor, dan ekstraksi fitur.

import { computed, ref } from '../vendor/vue.js'

export const STAGES = [
  { title: '1 · Input gambar', short: 'Unggah foto, kamera, atau tempel dari clipboard',
    text: 'Mengambil gambar dari sumber yang dipilih pengguna dan menyiapkannya untuk diproses.',
    steps: ['Pilih sumber: unggah, kamera, atau tempel', 'Periksa file bisa dibuka sebagai gambar', 'Gambar dibaca ke kanvas browser', 'Sisi terpanjang dibatasi 1920 piksel'],
    input: 'File foto atau frame kamera', output: 'Gambar RGB' },
  { title: '2 · Pra-proses', short: 'Letterbox ke 640×640, normalisasi 0–1, jadi tensor',
    text: 'Menyamakan ukuran dan format gambar dengan yang dipakai model saat dilatih.',
    steps: ['Hitung skala agar sisi terpanjang = 640 px', 'Resize dengan rasio tetap', 'Tambah padding (letterbox) jadi 640×640', 'Bagi nilai piksel dengan 255 (0–1)', 'Susun jadi tensor 1×3×640×640'],
    input: 'Gambar RGB', output: 'Tensor + info skala dan padding' },
  { title: '3 · Inferensi YOLO11s', short: 'Berjalan di browser · 17.5 ms per gambar di GPU T4',
    text: 'Model YOLO11s membaca tensor dan memprediksi semua kotak kandidat sekaligus dalam satu kali jalan.',
    steps: ['Muat model sekali, simpan di memori', 'Backbone: ekstraksi fitur', 'Neck: gabung fitur multi-skala', 'Head: prediksi kotak dan skor kelas', 'Keluaran mentah: 8.400 kotak kandidat'],
    input: 'Tensor 1×3×640×640', output: '8.400 kandidat: 4 koordinat + skor tiap kelas' },
  { title: '4 · Pasca-proses', short: 'Saring confidence ≥ threshold, buang kotak ganda (NMS)',
    text: 'Menyaring ribuan kandidat menjadi beberapa deteksi yang benar-benar dipercaya.',
    steps: ['Ambil kelas dengan skor tertinggi per kandidat', 'Buang kandidat di bawah confidence threshold', 'NMS: buang kotak yang tumpang tindih', 'Kembalikan koordinat ke ukuran foto asli'],
    input: '8.400 kotak kandidat', output: 'Daftar deteksi final (kotak, kelas, skor)' },
  { title: '5 · Cek kepatuhan APD', short: 'Cocokkan APD ke kotak pekerja, hitung pelanggaran',
    text: 'Mengubah daftar deteksi menjadi penilaian K3: siapa patuh, siapa melanggar.',
    steps: ['Pisahkan kotak pekerja dan kotak APD', 'Cocokkan APD yang berada di dalam kotak pekerja', 'Ada kelas no_* → pelanggaran (merah)', 'APD terpasang → patuh (hijau)', 'Hitung jumlah per kelas dan status zona'],
    input: 'Daftar deteksi final', output: 'Status tiap pekerja + ringkasan zona' },
  { title: '6 · Tampilkan hasil', short: 'Kotak berwarna, grafik per kelas, log pelanggaran',
    text: 'Menyajikan hasil agar pengawas bisa langsung bertindak.',
    steps: ['Gambar kotak berwarna + label skor', 'Putar animasi deteksi', 'Grafik jumlah objek per kelas', 'Kartu ringkasan dan status zona', 'Catat ke log pelanggaran (kamera langsung)'],
    input: 'Status pekerja + ringkasan zona', output: 'Tampilan hasil di layar' },
  { title: 'Backbone', short: 'Ekstraksi fitur gambar (C3k2, SPPF, C2PSA)',
    text: 'Bagian awal model yang mengubah piksel menjadi peta fitur (pola tepi, bentuk, warna rompi, helm).',
    steps: ['Konvolusi awal memperkecil gambar', 'Blok C3k2 mengekstrak pola', 'SPPF menangkap konteks area luas', 'C2PSA (attention) fokus ke area penting'],
    input: 'Tensor 1×3×640×640', output: 'Peta fitur 3 skala: 80×80, 40×40, 20×20' },
  { title: 'Neck', short: 'Gabung fitur multi-skala (FPN + PAN)',
    text: 'Menggabungkan fitur detail dan fitur konteks supaya objek kecil (helm jauh) dan besar sama-sama terlihat.',
    steps: ['Upsample fitur dalam', 'Gabung dengan fitur dangkal (FPN, atas ke bawah)', 'Turunkan lagi dan gabung (PAN, bawah ke atas)'],
    input: 'Peta fitur 3 skala dari backbone', output: 'Fitur gabungan 3 skala' },
  { title: 'Head', short: 'Prediksi kotak, kelas dan skor pada 3 skala',
    text: 'Bagian akhir model yang menebak letak objek dan kelasnya di setiap titik peta fitur.',
    steps: ['Cabang kotak: prediksi koordinat', 'Cabang kelas: skor tiap kelas APD', 'Tanpa anchor (anchor-free)', 'Gabung 3 skala jadi 8.400 kandidat'],
    input: 'Fitur gabungan 3 skala', output: '8.400 kandidat kotak + skor' },
]
const INFERENCE = 2

export const RULES = [
  ['#7DB3FF', 'Biru · Person', 'pekerja yang terdeteksi'],
  ['#4ADE80', 'Hijau · APD dipakai', 'helmet, vest, boots, gloves, goggles'],
  ['#F87171', 'Merah · Pelanggaran', 'no_helmet, no_vest, no_boots, no_gloves, no_goggle'],
]
export const GRIDS = [['80 × 80', 'stride 8', '6.400', 120, 12], ['40 × 40', 'stride 16', '1.600', 80, 16], ['20 × 20', 'stride 32', '400', 48, 16]]
export const LOGITS = [['no_helmet', '1,05', 74, '0,74', true], ['helmet', '−2,94', 5, '0,05'], ['goggles', '−3,48', 3, '0,03'], ['vest', '−4,60', 1, '0,01']]
export const DIMS = [
  ['#7DB3FF', '1', 'Batch', 'Jumlah gambar yang diproses sekaligus. Satu foto berarti 1.'],
  ['#4ADE80', '3', 'Channel warna', 'Merah (R), hijau (G), dan biru (B). Tiap warna jadi satu lapisan sendiri.'],
  ['#FFC21A', '640', 'Tinggi', 'Jumlah baris piksel setelah gambar disamakan ukurannya.'],
  ['#FFC21A', '640', 'Lebar', 'Jumlah kolom piksel. Model YOLO11s dilatih dengan ukuran ini.'],
]
export const TENSOR_STEPS = [
  ['Letterbox', 'Foto 1920×1080 diperkecil dengan skala 640 ÷ 1920 = 0,333 → 640×360, lalu diberi padding abu-abu 140 px di atas dan bawah → 640×640. Rasio tidak berubah, jadi pekerja tidak tampak gepeng.'],
  ['Pisah channel', 'Setiap piksel punya 3 angka 0–255. Contoh piksel rompi oranye: R 255, G 140, B 0.'],
  ['Normalisasi', 'Setiap angka dibagi 255 → R 1,00, G 0,55, B 0,00. Rentang 0–1 membuat perhitungan model lebih stabil.'],
  ['Susun ulang', 'Gambar biasa disimpan baris × kolom × warna (640×640×3). Model butuh warna dulu (3×640×640), lalu ditambah dimensi batch di depan → 1×3×640×640.'],
]
export const FILTER = [-1, 0, 1, -1, 0, 1, -1, 0, 1]
export const PATCHES = [
  { values: [10, 10, 200, 10, 10, 200, 10, 10, 200], note: 'Ada tepi vertikal kuat, misalnya pinggir rompi' },
  { values: Array(9).fill(120), note: 'Area polos, tidak ada tepi' },
].map((p) => ({ ...p, sum: p.values.reduce((s, v, i) => s + v * FILTER[i], 0) }))
// Ukuran diperiksa langsung dari lapisan model yang dilatih (backbone lapisan 0, 1, 4, 6, 10).
export const MAPS = [
  ['640×640×3', 'Foto (piksel RGB)', '', 120, '#3A4652'],
  ['320×320×32', 'Tepi dan garis', '', 100, '#4A5662'],
  ['160×160×64', 'Sudut dan tekstur kain', '', 80, '#5E6C78'],
  ['80×80×256', 'Bagian objek: helm, lengan', 'P3 · objek kecil', 64, '#FFC21A'],
  ['40×40×256', 'Bentuk badan, rompi', 'P4 · objek sedang', 48, '#FFC21A'],
  ['20×20×512', 'Pekerja utuh + konteks area', 'P5 · objek besar', 36, '#FFC21A'],
]

export const ArchitectureView = {
  setup() {
    const at = ref(INFERENCE)
    const stage = computed(() => STAGES[at.value])
    const next = () => { at.value = (at.value + 1) % STAGES.length }
    const grey = (v) => ({ background: `rgb(${v},${v},${v})`, color: v > 110 ? '#0F1419' : '#E8ECEF' })
    return { STAGES, INFERENCE, RULES, GRIDS, LOGITS, DIMS, TENSOR_STEPS, FILTER, PATCHES, MAPS, at, stage, next, grey }
  },
  template: `
    <section class="arch">
      <header class="arch__head"><span class="eyebrow">Arsitektur · Alur deteksi</span><h1>Dari foto tambang sampai laporan pelanggaran</h1>
        <p>Enam tahap yang dijalankan setiap kali “Jalankan deteksi” ditekan. Klik salah satu kotak untuk melihat detail alurnya.</p></header>
      <div class="flow">
        <button v-for="(s, i) in STAGES.slice(0, 6)" :key="i" type="button" class="node" :class="'node--' + (i + 1)" :aria-pressed="at === i" aria-controls="detail-tahap" @click="at = i"><b>{{ s.title }}</b>{{ s.short }}</button>
        <div class="group group--model"><span class="eyebrow">Di dalam YOLO11s</span>
          <div><button v-for="i in [6, 7, 8]" :key="i" type="button" class="node node--part" :aria-pressed="at === i" aria-controls="detail-tahap" @click="at = i"><b>{{ STAGES[i].title }}</b>{{ STAGES[i].short }}</button></div></div>
        <div class="group group--rules"><span class="eyebrow">Aturan warna kelas</span><p v-for="r in RULES" :key="r[1]" :style="{ '--c': r[0] }"><b>{{ r[1] }}</b>: {{ r[2] }}</p></div>
      </div>
      <p class="muted">Tahap 1–6 ini juga yang ditampilkan di panel “Progres deteksi” pada halaman Deteksi.</p>
    </section>

    <section id="detail-tahap" class="card card--stack detail" aria-live="polite">
      <header class="card__head"><div><span class="eyebrow">Detail tahap · Klik kotak lain untuk mengganti</span><h2 class="big">{{ stage.title }}</h2><p>{{ stage.text }}</p></div>
        <button type="button" class="btn btn--line" @click="next">Tahap berikutnya →</button></header>
      <ol class="numbered numbered--row"><li v-for="(t, i) in stage.steps" :key="t"><i>{{ i + 1 }}</i><span>{{ t }}</span></li></ol>
      <div class="halves halves--tight"><div class="io"><span style="color: #7DB3FF">Masukan</span>{{ stage.input }}</div><div class="io"><span style="color: #4ADE80">Keluaran</span>{{ stage.output }}</div></div>

      <div v-if="at === INFERENCE" class="calc">
        <header><span class="eyebrow">Proses perhitungan · Contoh satu kandidat</span><h2>Dari angka tensor sampai skor “no_helmet 0.74”</h2></header>
        <div class="halves halves--tight">
          <article class="box"><h3>① Konvolusi + aktivasi SiLU</h3>
            <p>Setiap lapisan menghitung jumlah perkalian nilai piksel dengan bobot filter, ditambah bias, lalu dilewatkan ke fungsi aktivasi SiLU. Contoh disederhanakan untuk 1 piksel (R 0,83 · G 0,71 · B 0,16):</p>
            <pre>z = 0,83×0,60 + 0,71×(−0,20) + 0,16×0,90 + 0,10
  = 0,498 − 0,142 + 0,144 + 0,10 = <mark>0,600</mark>
SiLU(z) = z × sigmoid(z) = 0,600 × 0,646 = <mark class="is-ok">0,387</mark></pre>
            <small>Aslinya, filter 3×3 pada 3 channel berarti 27 perkalian per posisi, diulang untuk setiap posisi dan setiap filter di puluhan lapisan.</small></article>
          <article class="box"><h3>② Berapa banyak kandidat kotak?</h3>
            <p>Head menebak satu kandidat di setiap sel dari 3 peta fitur. Makin kecil stride, makin rapat gridnya, cocok untuk objek kecil seperti helm dari jauh.</p>
            <div class="cells"><template v-for="(g, i) in GRIDS" :key="g[0]"><em v-if="i">+</em><div><i class="grid" :style="{ width: g[3] + 'px', height: g[3] + 'px', '--s': g[4] + 'px', '--c': '#FFC21A' }"></i><code>{{ g[0] }}</code><small>{{ g[1] }}</small><b>{{ g[2] }}</b></div></template><em>=</em><div><b class="cells__total">8.400</b><small>kandidat</small></div></div></article>
          <article class="box"><h3>③ Menghitung koordinat kotak</h3>
            <p>Contoh kandidat di peta 80×80, kolom 39, baris 26. Head memprediksi jarak dari pusat sel ke empat sisi kotak (dalam satuan stride).</p>
            <div class="coords">
              <svg viewBox="0 0 300 240" role="img" aria-label="Kotak no_helmet dengan jarak kiri 32, kanan 32, atas 29, dan bawah 29 piksel dari pusat sel (316, 212)">
                <defs><pattern id="sel" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#3A4652" stroke-opacity=".4"/></pattern></defs>
                <rect width="300" height="240" rx="8" fill="#121820"/><rect width="300" height="240" rx="8" fill="url(#sel)"/>
                <rect x="140" y="100" width="20" height="20" fill="#FFC21A" fill-opacity=".35" stroke="#FFC21A"/><rect x="70" y="47" width="160" height="126" rx="3" fill="none" stroke="#EF4444" stroke-width="2.5"/>
                <path d="M72 110H146M154 110H228M150 49V106M150 114V171" stroke="#FFD65C" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="150" cy="110" r="4" fill="#FFC21A"/>
                <g fill="#FFD65C"><text x="82" y="102">kiri 32</text><text x="166" y="102">kanan 32</text><text x="156" y="76">atas 29</text><text x="156" y="150">bawah 29</text><text x="150" y="222" text-anchor="middle">pusat sel (316, 212)</text></g><text x="70" y="38" fill="#F87171">no_helmet 0.74</text></svg>
              <pre>pusat = ((39+0,5)×8, (26+0,5)×8)
      = (316, 212)
jarak = (4,0, 3,6, 4,0, 3,6) × 8
      ≈ (32, 29, 32, 29) px
x1 = 316 − 32 = <mark>284</mark>
y1 = 212 − 29 = <mark>183</mark>
x2 = 316 + 32 = <mark>348</mark>
y2 = 212 + 29 = <mark>241</mark>
ukuran kotak = 64 × 58 px</pre></div></article>
          <article class="box"><h3>④ Menghitung skor kelas (sigmoid)</h3>
            <p>Untuk kandidat yang sama, head mengeluarkan satu angka mentah (logit) per kelas. Sigmoid mengubahnya jadi peluang 0–1:</p>
            <pre>sigmoid(x) = 1 ÷ (1 + e<sup>−x</sup>)
no_helmet: 1 ÷ (1 + e<sup>−1,05</sup>) = 1 ÷ 1,350 = <mark class="is-bad">0,74</mark></pre>
            <div class="logits"><p><small>kelas</small><small>logit</small><small>peluang</small></p><p v-for="l in LOGITS" :key="l[0]" :style="{ '--c': l[4] ? '#F87171' : '#4ADE80' }"><code>{{ l[0] }}</code><span>{{ l[1] }}</span><i><b :style="{ width: l[2] + '%' }"></b></i><span>{{ l[3] }}</span></p></div>
            <small>Skor tertinggi = no_helmet 0,74 → lolos threshold 0,25 → diteruskan ke tahap 4 Pasca-proses.</small></article>
        </div>
        <p class="calc__sum"><span>Semua kandidat disusun jadi tensor keluaran <mark>1 × 16 × 8.400</mark></span><span>16 = 4 koordinat + 12 kelas · 8.400 = jumlah kandidat</span></p>
      </div>
    </section>

    <section class="card card--stack lesson">
      <header><span class="eyebrow">Penjelasan 1 · Tahap 2 Pra-proses</span><h2 class="big">Apa itu tensor 1×3×640×640?</h2>
        <p>Model tidak melihat “foto”, tetapi tumpukan angka. Tensor adalah susunan angka berdimensi banyak; di sini ada 4 dimensi, dan tiap angka menyatakan terangnya satu warna pada satu piksel.</p></header>
      <div class="dims"><article v-for="(d, i) in DIMS" :key="i" class="box" :style="{ borderTop: '3px solid ' + d[0] }"><b :style="{ color: d[0] }">{{ d[1] }}</b><h3>{{ d[2] }}</h3><p>{{ d[3] }}</p></article></div>
      <div class="halves halves--tight tensor">
        <article class="box tensor__stack"><div aria-hidden="true"><i class="grid" style="--c: #3B82F6"></i><i class="grid" style="--c: #22C55E"></i><i class="grid" style="--c: #EF4444"></i></div>
          <ul class="legend"><li style="--c: #EF4444">R</li><li style="--c: #22C55E">G</li><li style="--c: #3B82F6">B</li></ul><p>3 lapisan × 640×640 piksel</p>
          <code>1 × 3 × 640 × 640 = <mark>1.228.800 angka</mark></code><small>float32 · ±4,9 MB di memori</small></article>
        <article class="box"><h3>Dari foto ke tensor, langkah demi langkah</h3><ol class="numbered"><li v-for="(t, i) in TENSOR_STEPS" :key="t[0]"><i>{{ i + 1 }}</i><span><b>{{ t[0] }}</b>{{ t[1] }}</span></li></ol></article>
      </div>
    </section>

    <section class="card card--stack lesson">
      <header><span class="eyebrow">Penjelasan 2 · Backbone</span><h2 class="big">Bagaimana fitur gambar diekstrak?</h2>
        <p>Backbone menyapu tensor dengan filter kecil berukuran 3×3 (konvolusi). Setiap filter mencari satu pola. Lapisan demi lapisan, gambar makin kecil, tetapi jenis pola yang dikenali makin banyak dan makin “bermakna”.</p></header>
      <article class="box"><h3>Satu langkah konvolusi</h3>
        <p>Angka di potongan gambar dikalikan dengan angka filter pada posisi yang sama, lalu semuanya dijumlahkan. Filter digeser ke seluruh gambar, dan semua hasil penjumlahan membentuk satu <b>peta fitur</b>.</p>
        <div class="convs"><div v-for="p in PATCHES" :key="p.note" class="conv">
          <div><small>Potongan gambar 3×3</small><div class="matrix"><span v-for="(v, i) in p.values" :key="i" :style="grey(v)">{{ v }}</span></div></div><em>×</em>
          <div><small>Filter tepi vertikal</small><div class="matrix"><span v-for="(v, i) in FILTER" :key="i" :class="{ 'is-weight': v }">{{ v }}</span></div></div><em>=</em>
          <p><b :class="{ 'is-ok': p.sum }">{{ p.sum }}</b>{{ p.note }}</p></div></div></article>
      <article class="box"><h3>Dari piksel ke “pekerja tanpa helm”</h3>
        <ol class="maps"><li v-for="m in MAPS" :key="m[0]"><span><i class="grid" :style="{ width: m[3] + 'px', height: m[3] + 'px', '--s': m[3] / 6 + 'px', '--c': m[4] }"></i></span><code>{{ m[0] }}</code><p>{{ m[1] }}</p><em v-if="m[2]" class="chip">{{ m[2] }}</em></li></ol>
        <small>Angka terakhir pada ukuran (32, 64, 256…) adalah jumlah filter atau jenis pola di lapisan itu. Nilai filter tidak dibuat manual, tetapi dipelajari sendiri saat training dari 680 foto berlabel. Tiga peta terakhir (P3, P4, P5) diteruskan ke <b>Neck</b> untuk digabung, lalu ke <b>Head</b> untuk menebak kotak dan kelas.</small></article>
    </section>`,
}
