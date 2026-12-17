// Halaman Home: latar belakang, tujuan, dan manfaat penelitian. Isinya dari Bab I laporan UAS, difokuskan ke YOLO11s.

import { Hero } from './components.js'
import { COMPLIANT, VIOLATING, YOLO } from './metrics.js'

const CASES = [
  { year: '2022', n: 298137 },
  { year: '2023', n: 370747 },
  { year: '2024', n: 356383, note: 'Jan–Okt' },
].map((c) => ({ ...c, text: c.n.toLocaleString('id-ID') }))
const MAX_CASES = Math.max(...CASES.map((c) => c.n))

const id = (v) => v.toLocaleString('id-ID')
const REASONS = [
  [id(YOLO.size) + ' MB', 'File kecil', 'Model bisa diunduh dan dijalankan langsung di browser, tanpa server.'],
  [id(YOLO.fps) + ' FPS', 'Cepat', 'Diukur di GPU Tesla T4. Di perangkat lain angkanya berbeda.'],
  [YOLO.falseAlarm + ' dari ' + COMPLIANT, 'Jarang salah alarm', 'Hanya ' + YOLO.falseAlarm + ' dari ' + COMPLIANT + ' foto patuh yang keliru ditandai melanggar.'],
]

const GOALS = [
  ['Mengukur akurasi', 'Mengukur akurasi YOLO11s dalam mendeteksi APD dengan metrik standar COCO (mAP), Precision, Recall, dan F1.'],
  ['Mengukur efisiensi', 'Mengukur efisiensi komputasi YOLO11s: jumlah parameter, GFLOPs, ukuran file, latensi, dan FPS.'],
  ['Menguji pengecekan kepatuhan', 'Mengevaluasi kemampuan YOLO11s dalam menandai gambar yang berisi pelanggaran APD.'],
  ['Memberi rekomendasi', 'Memberikan rekomendasi penerapan YOLO11s sesuai kelebihan dan keterbatasannya di lapangan.'],
]
const BENEFITS = [
  ['#4ADE80', 'Bagi pengelola proyek dan petugas K3', 'Hasil penelitian dapat menjadi dasar pertimbangan memakai YOLO11s untuk sistem pemantauan APD otomatis.'],
  ['#FFC21A', 'Bagi peneliti', 'Tersedia hasil uji YOLO11s pada 12 kelas APD dengan protokol evaluasi yang dapat direproduksi.'],
  ['#7DB3FF', 'Bagi penulis', 'Penelitian ini menjadi sarana menerapkan materi computer vision pada permasalahan nyata.'],
]
const SOURCES = [
  ['Susanto, V. Y. (2025, 14 Januari). Menteri Ketenagakerjaan soroti tren peningkatan jumlah kecelakaan kerja. Kontan.co.id.', 'https://nasional.kontan.co.id/news/menteri-ketenagakerjaan-soroti-tren-peningkatan-jumlah-kecelakaan-kerja'],
  ['Republik Indonesia. (1970). Undang-Undang Nomor 1 Tahun 1970 tentang Keselamatan Kerja.'],
  ['Kementerian Tenaga Kerja dan Transmigrasi RI. (2010). Peraturan Menteri Nomor PER.08/MEN/VII/2010 tentang Alat Pelindung Diri.'],
  ['Fang, Q., dkk. (2018). Detecting non-hardhat-use by a deep learning method from far-field surveillance videos. Automation in Construction, 85, 1–9.', 'https://doi.org/10.1016/j.autcon.2017.09.018'],
  ['Nath, N. D., dkk. (2020). Deep learning for site safety: Real-time detection of personal protective equipment. Automation in Construction, 112, 103085.', 'https://doi.org/10.1016/j.autcon.2020.103085'],
  ['Ultralytics. (2026). Construction-PPE: Missing PPE detection dataset.', 'https://www.ultralytics.com/blog/missing-ppe-detection-yolo'],
]

export const HomeView = {
  components: { Hero },
  setup: () => ({ CASES, MAX_CASES, GOALS, BENEFITS, SOURCES, REASONS, YOLO, VIOLATING }),
  template: `
    <hero eyebrow="Penelitian · UAS Computer Vision" title="Deteksi Alat Pelindung Diri (APD) dengan YOLO11s"
          text="Website ini menjalankan YOLO11s untuk mengenali APD dan pelanggarannya dari foto atau kamera. Hasilnya membantu pengawas K3 menemukan pekerja yang APD-nya belum lengkap.">
      <a class="btn" href="#deteksi">Coba deteksi</a><a class="btn btn--line btn--tall" href="#hasil">Lihat hasil uji</a>
    </hero>

    <section class="card card--stack lesson" aria-labelledby="latar">
      <header><span class="eyebrow">Latar belakang</span><h2 id="latar" class="big">Mengapa pemakaian APD perlu dipantau otomatis?</h2></header>
      <div class="background">
        <div class="background__text">
          <p>Sektor konstruksi termasuk sektor dengan <b>risiko kecelakaan kerja yang tinggi</b>. Jumlah kasus kecelakaan kerja di Indonesia naik dari 298.137 pada 2022 menjadi 370.747 pada 2023, dan sudah mencapai 356.383 pada Januari sampai Oktober 2024 (Susanto, 2025).</p>
          <p>APD adalah salah satu pengendalian paling dasar dalam K3. UU Nomor 1 Tahun 1970 dan PER.08/MEN/VII/2010 mewajibkan pengusaha menyediakan APD dan pekerja memakainya. Namun pengawasannya masih banyak dilakukan <b>secara manual</b>, sehingga sulit menjangkau seluruh area terus-menerus dan pelanggaran bisa luput.</p>
          <p>Computer vision membuka peluang untuk memantau APD otomatis dari kamera. Deep learning sudah dipakai untuk menemukan pekerja tanpa helm dari video pengawas (Fang dkk., 2018), dan YOLO banyak dipakai karena cepat sehingga cocok untuk deteksi secara langsung (Nath dkk., 2020).</p>
          <p>Namun penelitian sebelumnya umumnya berfokus pada helm dan rompi. Padahal APD wajib juga mencakup <b>sarung tangan, sepatu keselamatan, dan kacamata</b> yang jauh lebih kecil di dalam foto. Karena itu, penelitian ini melatih dan menguji YOLO11s pada dataset Construction-PPE dengan 12 kelas, termasuk lima kelas pelanggaran APD.</p>
        </div>
        <figure class="box cases">
          <figcaption><h3>Kasus kecelakaan kerja di Indonesia</h3></figcaption>
          <div v-for="c in CASES" :key="c.year" class="cases__row"><span>{{ c.year }}<small v-if="c.note">{{ c.note }}</small></span><i><b :class="{ 'is-partial': c.note }" :style="{ width: c.n / MAX_CASES * 100 + '%' }"></b></i><em>{{ c.text }}</em></div>
          <small>Data 2024 baru 10 bulan. Sumber: Kementerian Ketenagakerjaan, dikutip Susanto (2025).</small>
        </figure>
      </div>
      <p class="muted">Model dilatih dan diuji dengan foto area konstruksi. Website ini menerapkannya untuk skenario area pertambangan, yang memakai jenis APD serupa.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="model">
      <header><span class="eyebrow">Model yang dipakai</span><h2 id="model" class="big">Mengapa YOLO11s?</h2>
        <p class="muted">YOLO11s ringan, jadi cocok untuk perangkat di lapangan dengan sumber daya terbatas.</p></header>
      <div class="models reasons"><div v-for="r in REASONS" :key="r[1]" class="box"><b>{{ r[0] }}</b><h3>{{ r[1] }}</h3><p>{{ r[2] }}</p></div></div>
      <p class="muted">Pada pengujian, YOLO11s menangkap {{ YOLO.caught }} dari {{ VIOLATING }} foto pelanggaran. Sisanya lolos, jadi hasilnya tetap perlu diperiksa pengawas. <a href="#hasil">Lihat hasil uji lengkap</a></p>
    </section>

    <section class="block" aria-labelledby="tujuan">
      <header class="block__head"><div><span class="eyebrow">Tujuan penelitian</span><h2 id="tujuan" class="big">Apa yang ingin dicapai?</h2></div></header>
      <ol class="goals"><li v-for="(g, i) in GOALS" :key="g[0]" class="card card--stack"><i>{{ i + 1 }}</i><h3>{{ g[0] }}</h3><p>{{ g[1] }}</p></li></ol>
    </section>

    <section class="block" aria-labelledby="manfaat">
      <header class="block__head"><div><span class="eyebrow">Manfaat penelitian</span><h2 id="manfaat" class="big">Siapa yang terbantu?</h2></div></header>
      <div class="models benefits"><article v-for="b in BENEFITS" :key="b[1]" class="card card--stack" :style="{ borderTop: '3px solid ' + b[0] }"><h3>{{ b[1] }}</h3><p>{{ b[2] }}</p></article></div>
    </section>

    <details class="card sources"><summary>Sumber rujukan</summary>
      <ul><li v-for="s in SOURCES" :key="s[0]">{{ s[0] }} <a v-if="s[1]" :href="s[1]" target="_blank" rel="noopener">Buka sumber</a></li></ul></details>`,
}
