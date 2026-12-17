// Halaman Home: latar belakang, tujuan, dan manfaat penelitian. Isinya dari Bab I laporan UAS.

import { Hero } from './components.js'
import { COMPLIANT, MODELS, VIOLATING } from './metrics.js'

const CASES = [
  { year: '2022', n: 298137 },
  { year: '2023', n: 370747 },
  { year: '2024', n: 356383, note: 'Jan–Okt' },
].map((c) => ({ ...c, text: c.n.toLocaleString('id-ID') }))
const MAX_CASES = Math.max(...CASES.map((c) => c.n))

const YOLO = MODELS.find((m) => m.name === 'YOLO11s')
const DETR = MODELS.find((m) => m.name === 'RT-DETR-L')
const id = (v) => v.toLocaleString('id-ID')
const REASONS = [
  [id(YOLO.size) + ' MB', 'File paling kecil', 'RT-DETR-L ' + id(DETR.size) + ' MB. File kecil membuat model bisa diunduh dan dijalankan langsung di browser.'],
  [id(YOLO.fps) + ' FPS', 'Paling cepat', 'Diukur di GPU Tesla T4. RT-DETR-L ' + id(DETR.fps) + ' FPS. Di perangkat lain angkanya berbeda.'],
  [YOLO.falseAlarm + ' dari ' + COMPLIANT, 'Paling jarang salah alarm', 'Hanya ' + YOLO.falseAlarm + ' foto patuh yang keliru ditandai melanggar. RT-DETR-L ' + DETR.falseAlarm + ' foto.'],
]

const GOALS = [
  ['Mengukur akurasi', 'Mengukur dan membandingkan akurasi YOLO11s, RT-DETR-L, dan Faster R-CNN dengan metrik standar COCO (mAP), Precision, Recall, dan F1.'],
  ['Mengukur efisiensi', 'Mengukur efisiensi komputasi ketiga model pada perangkat yang sama: jumlah parameter, GFLOPs, ukuran file, latensi, dan FPS.'],
  ['Menguji pengecekan kepatuhan', 'Mengevaluasi kemampuan ketiga model dalam menandai gambar yang berisi pelanggaran APD.'],
  ['Memberi rekomendasi', 'Memberikan rekomendasi pemilihan model berdasarkan kebutuhan penerapan di lapangan.'],
]
const BENEFITS = [
  ['#4ADE80', 'Bagi pengelola proyek dan petugas K3', 'Hasil penelitian dapat menjadi dasar pemilihan model untuk sistem pemantauan APD otomatis.'],
  ['#FFC21A', 'Bagi peneliti', 'Tersedia pembanding tiga paradigma detektor dengan protokol evaluasi yang sama dan dapat direproduksi.'],
  ['#7DB3FF', 'Bagi penulis', 'Penelitian ini menjadi sarana menerapkan materi computer vision pada permasalahan nyata.'],
]
const SOURCES = [
  ['Susanto, V. Y. (2025, 14 Januari). Menteri Ketenagakerjaan soroti tren peningkatan jumlah kecelakaan kerja. Kontan.co.id.', 'https://nasional.kontan.co.id/news/menteri-ketenagakerjaan-soroti-tren-peningkatan-jumlah-kecelakaan-kerja'],
  ['Republik Indonesia. (1970). Undang-Undang Nomor 1 Tahun 1970 tentang Keselamatan Kerja.'],
  ['Kementerian Tenaga Kerja dan Transmigrasi RI. (2010). Peraturan Menteri Nomor PER.08/MEN/VII/2010 tentang Alat Pelindung Diri.'],
  ['Fang, Q., dkk. (2018). Detecting non-hardhat-use by a deep learning method from far-field surveillance videos. Automation in Construction, 85, 1–9.', 'https://doi.org/10.1016/j.autcon.2017.09.018'],
  ['Nath, N. D., dkk. (2020). Deep learning for site safety: Real-time detection of personal protective equipment. Automation in Construction, 112, 103085.', 'https://doi.org/10.1016/j.autcon.2020.103085'],
  ['Zhao, Y., dkk. (2024). DETRs beat YOLOs on real-time object detection. CVPR 2024, 16965–16974.', 'https://doi.org/10.1109/CVPR52733.2024.01605'],
  ['Naufaldihanif, R., dkk. (2025). Performance analysis of YOLO, Faster R-CNN, and DETR for automated personal protective equipment detection. JAIC, 9(6), 3810–3820.', 'https://doi.org/10.30871/jaic.v9i6.11593'],
  ['Ultralytics. (2026). Construction-PPE: Missing PPE detection dataset.', 'https://www.ultralytics.com/blog/missing-ppe-detection-yolo'],
]

export const HomeView = {
  components: { Hero },
  setup: () => ({ CASES, MAX_CASES, GOALS, BENEFITS, SOURCES, REASONS, YOLO, DETR, VIOLATING }),
  template: `
    <hero eyebrow="Penelitian · UAS Computer Vision" title="Deteksi Alat Pelindung Diri (APD) dengan YOLO11s"
          text="Website ini menjalankan YOLO11s untuk mengenali APD dan pelanggarannya dari foto atau kamera. Model ini dipilih dari penelitian yang membandingkan YOLO11s, RT-DETR-L, dan Faster R-CNN.">
      <a class="btn" href="#deteksi">Coba deteksi</a><a class="btn btn--line btn--tall" href="#hasil">Lihat hasil uji</a>
    </hero>

    <section class="card card--stack lesson" aria-labelledby="latar">
      <header><span class="eyebrow">Latar belakang</span><h2 id="latar" class="big">Mengapa pemakaian APD perlu dipantau otomatis?</h2></header>
      <div class="background">
        <div class="background__text">
          <p>Sektor konstruksi termasuk sektor dengan <b>risiko kecelakaan kerja yang tinggi</b>. Jumlah kasus kecelakaan kerja di Indonesia naik dari 298.137 pada 2022 menjadi 370.747 pada 2023, dan sudah mencapai 356.383 pada Januari sampai Oktober 2024 (Susanto, 2025).</p>
          <p>APD adalah salah satu pengendalian paling dasar dalam K3. UU Nomor 1 Tahun 1970 dan PER.08/MEN/VII/2010 mewajibkan pengusaha menyediakan APD dan pekerja memakainya. Namun pengawasannya masih banyak dilakukan <b>secara manual</b>, sehingga sulit menjangkau seluruh area terus-menerus dan pelanggaran bisa luput.</p>
          <p>Computer vision membuka peluang untuk memantau APD otomatis dari kamera. Penelitian awal memakai Faster R-CNN untuk menemukan pekerja tanpa helm (Fang dkk., 2018), lalu YOLO banyak dipakai karena cepat (Nath dkk., 2020), dan belakangan muncul detektor berbasis transformer seperti RT-DETR (Zhao dkk., 2024).</p>
          <p>Penelitian pembanding sebelumnya umumnya hanya berfokus pada helm dan rompi, atau memakai versi model yang lebih lama (Naufaldihanif dkk., 2025). Padahal APD wajib juga mencakup <b>sarung tangan, sepatu keselamatan, dan kacamata</b> yang jauh lebih kecil di dalam foto. Karena itu, penelitian ini membandingkan ketiga model secara adil pada dataset Construction-PPE dengan 12 kelas, termasuk lima kelas pelanggaran APD.</p>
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
      <header><span class="eyebrow">Model yang dipakai</span><h2 id="model" class="big">Penelitian menguji 3 model, website memakai YOLO11s</h2>
        <p class="muted">Dua model lain hanya menjadi pembanding dan tidak dijalankan di website. Laporan merekomendasikan YOLO11s untuk perangkat di lapangan dengan sumber daya terbatas.</p></header>
      <div class="models reasons"><div v-for="r in REASONS" :key="r[1]" class="box"><b>{{ r[0] }}</b><h3>{{ r[1] }}</h3><p>{{ r[2] }}</p></div></div>
      <p class="muted">Kekurangannya: YOLO11s menangkap {{ YOLO.caught }} dari {{ VIOLATING }} foto pelanggaran, sedangkan RT-DETR-L {{ DETR.caught }}. Karena itu hasilnya tetap perlu diperiksa pengawas. <a href="#hasil">Lihat perbandingan lengkap</a></p>
    </section>

    <section class="block" aria-labelledby="tujuan">
      <header class="block__head"><div><span class="eyebrow">Tujuan penelitian</span><h2 id="tujuan" class="big">Apa yang ingin dicapai?</h2><p class="muted">Tujuan ini untuk penelitiannya, yang membandingkan tiga model.</p></div></header>
      <ol class="goals"><li v-for="(g, i) in GOALS" :key="g[0]" class="card card--stack"><i>{{ i + 1 }}</i><h3>{{ g[0] }}</h3><p>{{ g[1] }}</p></li></ol>
    </section>

    <section class="block" aria-labelledby="manfaat">
      <header class="block__head"><div><span class="eyebrow">Manfaat penelitian</span><h2 id="manfaat" class="big">Siapa yang terbantu?</h2></div></header>
      <div class="models benefits"><article v-for="b in BENEFITS" :key="b[1]" class="card card--stack" :style="{ borderTop: '3px solid ' + b[0] }"><h3>{{ b[1] }}</h3><p>{{ b[2] }}</p></article></div>
    </section>

    <details class="card sources"><summary>Sumber rujukan</summary>
      <ul><li v-for="s in SOURCES" :key="s[0]">{{ s[0] }} <a v-if="s[1]" :href="s[1]" target="_blank" rel="noopener">Buka sumber</a></li></ul></details>`,
}
