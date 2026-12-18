// Halaman Home: latar belakang, tujuan, dan manfaat penelitian. Isinya dari Bab I laporan UAS, difokuskan ke YOLO11s, ditambah jurnal pendukung dari sisi HSE.

import { Hero } from './components.js'
import { COMPLIANT, VIOLATING, YOLO } from './metrics.js'

export const CASES = [
  { year: '2022', n: 298137 },
  { year: '2023', n: 370747 },
  { year: '2024', n: 356383, note: 'Jan–Okt' },
].map((c) => ({ ...c, text: c.n.toLocaleString('id-ID') }))
export const MAX_CASES = Math.max(...CASES.map((c) => c.n))

const id = (v) => v.toLocaleString('id-ID')
export const REASONS = [
  ['1 kali proses', 'Sekali lihat langsung jadi', 'YOLO menentukan jenis dan letak objek dalam satu kali proses jaringan (Redmon dkk., 2016). Karena itu hasilnya cepat keluar.'],
  [id(YOLO.fps) + ' FPS', 'Sanggup mengikuti video', 'Lebih cepat dari video biasa (30 FPS). Diukur di GPU Tesla T4, jadi di perangkat lain angkanya berbeda.'],
  [id(YOLO.size) + ' MB', 'Ringan untuk di lapangan', 'YOLO11s adalah versi kecil dari YOLO11. Model berjalan langsung di browser, jadi foto pekerja tidak dikirim ke server.'],
  [YOLO.caught + ' dari ' + VIOLATING, 'Menangkap pelanggaran', 'Sebanyak ' + Math.round(YOLO.caught / VIOLATING * 100) + '% foto pelanggaran pada data uji berhasil ditandai.'],
  [YOLO.falseAlarm + ' dari ' + COMPLIANT, 'Jarang salah alarm', 'Hanya ' + YOLO.falseAlarm + ' dari ' + COMPLIANT + ' foto patuh yang keliru ditandai melanggar, jadi petugas tidak sering terganggu.'],
  ['5 jurnal', 'Sudah dipakai peneliti lain', 'YOLO sudah diteliti untuk deteksi APD di konstruksi, pekerjaan di ketinggian, dan tambang bawah tanah. Daftarnya ada di bawah.'],
]

// Bukti dari jurnal K3: mengapa APD dan pengawasannya penting.
export const EVIDENCE = [
  ['58%', 'Helm berkaitan dengan cedera lebih sedikit', 'Dari 1.298 korban jatuh saat bekerja, pemakai helm punya odds cedera dalam kepala 58% lebih rendah (AOR 0,42). Angka kematiannya tidak berbeda signifikan.', 'Kim dkk., 2016', 'https://doi.org/10.3390/ijerph13111063'],
  ['38%', 'Banyak pekerja tidak memakai APD', 'Dari 206 pekerja konstruksi di Addis Ababa, Ethiopia, hanya 38% yang memakai minimal satu APD.', 'Alemu dkk., 2020', 'https://doi.org/10.1186/s12889-020-08889-x'],
  ['5 kali', 'Pengawasan berkaitan dengan kepatuhan', 'Pada penelitian yang sama, odds memakai APD 5 kali lebih tinggi di proyek yang diawasi (AOR 5,00).', 'Alemu dkk., 2020', 'https://doi.org/10.1186/s12889-020-08889-x'],
]
// Jurnal yang memakai YOLO untuk APD.
export const PAPERS = [
  ['Nath dkk., 2020', 'Automation in Construction', 'Konstruksi', 'YOLOv3 untuk memeriksa helm dan rompi secara langsung (real-time).', 'https://doi.org/10.1016/j.autcon.2020.103085'],
  ['Wang dkk., 2021', 'Sensors', 'Konstruksi', 'Menguji delapan model YOLO untuk helm, rompi, dan pekerja. Yang tercepat mencapai 52 FPS.', 'https://doi.org/10.3390/s21103478'],
  ['Chen dkk., 2023', 'Frontiers in Public Health', 'Pekerjaan di ketinggian', 'Menyebut pemeriksaan manual tidak efisien, lalu mengembangkan YOLOv5s untuk mendeteksi APD.', 'https://doi.org/10.3389/fpubh.2023.1225478'],
  ['Fu dkk., 2024', 'Sensors', 'Tambang bawah tanah', 'Mengembangkan YOLOv8n untuk helm penambang, supaya beban petugas pemantau video berkurang.', 'https://doi.org/10.3390/s24123767'],
  ['Imam dkk., 2024', 'IEEE Access', 'Tambang bawah tanah', 'Memakai YOLO untuk helm, rompi, sarung tangan, dan sepatu di tambang Draa Sfar, Maroko.', 'https://doi.org/10.1109/ACCESS.2024.3470558'],
]

// [tujuan, penjelasan, rumusan masalah]
export const GOALS = [
  ['Mengukur akurasi', 'Mengukur akurasi YOLO11s dalam mendeteksi APD dengan metrik standar COCO (mAP), Precision, Recall, dan F1.', 'Seberapa akurat YOLO11s mengenali APD dan pelanggarannya?'],
  ['Mengukur efisiensi', 'Mengukur efisiensi komputasi YOLO11s: jumlah parameter, GFLOPs, ukuran file, latensi, dan FPS.', 'Apakah YOLO11s cukup ringan dan cepat untuk pemantauan langsung?'],
  ['Menguji pengecekan kepatuhan', 'Mengevaluasi kemampuan YOLO11s dalam menandai gambar yang berisi pelanggaran APD.', 'Berapa banyak foto pelanggaran yang tertangkap, lolos, dan salah ditandai?'],
  ['Memberi rekomendasi', 'Memberikan rekomendasi penerapan YOLO11s sesuai kelebihan dan keterbatasannya di lapangan.', 'Di kondisi apa YOLO11s layak dipakai, dan apa batasnya?'],
]
export const BENEFITS = [
  ['#4ADE80', 'Bagi pengelola proyek dan petugas K3', 'Hasil penelitian dapat menjadi dasar pertimbangan memakai YOLO11s untuk sistem pemantauan APD otomatis.'],
  ['#FFC21A', 'Bagi peneliti', 'Tersedia hasil uji YOLO11s pada 12 kelas APD dengan protokol evaluasi yang dapat direproduksi.'],
  ['#7DB3FF', 'Bagi penulis', 'Penelitian ini menjadi sarana menerapkan materi computer vision pada permasalahan nyata.'],
]
export const SOURCES = [
  ['Susanto, V. Y. (2025, 14 Januari). Menteri Ketenagakerjaan soroti tren peningkatan jumlah kecelakaan kerja. Kontan.co.id.', 'https://nasional.kontan.co.id/news/menteri-ketenagakerjaan-soroti-tren-peningkatan-jumlah-kecelakaan-kerja'],
  ['Republik Indonesia. (1970). Undang-Undang Nomor 1 Tahun 1970 tentang Keselamatan Kerja.'],
  ['Kementerian Tenaga Kerja dan Transmigrasi RI. (2010). Peraturan Menteri Nomor PER.08/MEN/VII/2010 tentang Alat Pelindung Diri.'],
  ['Fang, Q., dkk. (2018). Detecting non-hardhat-use by a deep learning method from far-field surveillance videos. Automation in Construction, 85, 1–9.', 'https://doi.org/10.1016/j.autcon.2017.09.018'],
  ['Nath, N. D., dkk. (2020). Deep learning for site safety: Real-time detection of personal protective equipment. Automation in Construction, 112, 103085.', 'https://doi.org/10.1016/j.autcon.2020.103085'],
  ['Kim, S., dkk. (2016). Preventive effects of safety helmets on traumatic brain injury after work-related falls. International Journal of Environmental Research and Public Health, 13(11), 1063.', 'https://doi.org/10.3390/ijerph13111063'],
  ['Alemu, A. A., dkk. (2020). Utilization of personal protective equipment and associated factors among building construction workers in Addis Ababa, Ethiopia, 2019. BMC Public Health, 20, 794.', 'https://doi.org/10.1186/s12889-020-08889-x'],
  ['Redmon, J., dkk. (2016). You only look once: Unified, real-time object detection. Proceedings of CVPR, 779–788.', 'https://doi.org/10.1109/CVPR.2016.91'],
  ['Wang, Z., dkk. (2021). Fast personal protective equipment detection for real construction sites using deep learning approaches. Sensors, 21(10), 3478.', 'https://doi.org/10.3390/s21103478'],
  ['Chen, H., dkk. (2023). YOLOv5s-gnConv: Detecting personal protective equipment for workers at height. Frontiers in Public Health, 11, 1225478.', 'https://doi.org/10.3389/fpubh.2023.1225478'],
  ['Fu, Z., dkk. (2024). Yolov8n-FADS: A study for enhancing miners’ helmet detection accuracy in complex underground environments. Sensors, 24(12), 3767.', 'https://doi.org/10.3390/s24123767'],
  ['Imam, M., dkk. (2024). Ensuring miners’ safety in underground mines through edge computing: Real-time PPE compliance analysis based on pose estimation. IEEE Access, 12, 145721–145739.', 'https://doi.org/10.1109/ACCESS.2024.3470558'],
  ['Ultralytics. (2026). Construction-PPE: Missing PPE detection dataset.', 'https://www.ultralytics.com/blog/missing-ppe-detection-yolo'],
]

export const HomeView = {
  components: { Hero },
  setup: () => ({ CASES, MAX_CASES, GOALS, BENEFITS, SOURCES, REASONS, EVIDENCE, PAPERS, YOLO, VIOLATING }),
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

    <section class="card card--stack lesson" aria-labelledby="hse">
      <header><span class="eyebrow">Dasar penelitian dari jurnal</span><h2 id="hse" class="big">Mengapa ini penting untuk HSE?</h2>
        <p>APD berkaitan dengan risiko cedera yang lebih rendah, tetapi masih sering tidak dipakai. Pengawasan berkaitan dengan kepatuhan yang lebih baik, sedangkan petugas tidak bisa melihat semua area sekaligus. Di sinilah deteksi otomatis membantu.</p></header>
      <div class="models reasons"><div v-for="e in EVIDENCE" :key="e[1]" class="box"><b>{{ e[0] }}</b><h3>{{ e[1] }}</h3><p>{{ e[2] }}</p><small><a :href="e[4]" target="_blank" rel="noopener">{{ e[3] }}</a></small></div></div>
      <p class="muted"><b>Odds</b> adalah perbandingan peluang terjadi dengan peluang tidak terjadi, dan AOR adalah perbandingan odds setelah faktor lain diperhitungkan. Jadi odds 58% lebih rendah tidak sama dengan risiko turun 58%.</p>
      <p class="muted">YOLO membantu menemukan pelanggaran lebih cepat. Penelitian ini tidak mengukur penurunan angka kecelakaan, dan tindak lanjut di lapangan tetap dilakukan petugas HSE.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="model">
      <header><span class="eyebrow">Model yang dipakai</span><h2 id="model" class="big">Mengapa memakai YOLO?</h2>
        <p>Pengawasan APD butuh model yang cepat, ringan, dan jarang salah alarm. YOLO (You Only Look Once) memenuhi ketiganya, dan versi yang dipakai di sini adalah YOLO11s.</p></header>
      <div class="models reasons"><div v-for="r in REASONS" :key="r[1]" class="box"><b>{{ r[0] }}</b><h3>{{ r[1] }}</h3><p>{{ r[2] }}</p></div></div>
      <h3 class="papers__title">Jurnal yang memakai YOLO untuk APD</h3>
      <ul class="papers"><li v-for="p in PAPERS" :key="p[0]"><span><a :href="p[4]" target="_blank" rel="noopener">{{ p[0] }}</a><small>{{ p[1] }}</small></span><em>{{ p[2] }}</em><p>{{ p[3] }}</p></li></ul>
      <p class="muted"><b>Keterbatasan:</b> {{ VIOLATING - YOLO.caught }} dari {{ VIOLATING }} foto pelanggaran masih lolos, dan objek kecil seperti kacamata paling sulit dikenali. Hasilnya tetap perlu diperiksa petugas. <a href="#hasil">Lihat hasil uji lengkap</a></p>
    </section>

    <section class="block" aria-labelledby="tujuan">
      <header class="block__head"><div><span class="eyebrow">Rumusan masalah dan tujuan</span><h2 id="tujuan" class="big">Apa yang ingin dijawab?</h2></div><a href="#hasil">Lihat jawabannya di kesimpulan</a></header>
      <ol class="goals"><li v-for="(g, i) in GOALS" :key="g[0]" class="card card--stack"><i>{{ i + 1 }}</i><h3>{{ g[2] }}</h3><p><b>Tujuan:</b> {{ g[1] }}</p></li></ol>
    </section>

    <section class="block" aria-labelledby="manfaat">
      <header class="block__head"><div><span class="eyebrow">Manfaat penelitian</span><h2 id="manfaat" class="big">Siapa yang terbantu?</h2></div></header>
      <div class="models benefits"><article v-for="b in BENEFITS" :key="b[1]" class="card card--stack" :style="{ borderTop: '3px solid ' + b[0] }"><h3>{{ b[1] }}</h3><p>{{ b[2] }}</p></article></div>
    </section>

    <details class="card sources"><summary>Sumber rujukan</summary>
      <ul><li v-for="s in SOURCES" :key="s[0]">{{ s[0] }} <a v-if="s[1]" :href="s[1]" target="_blank" rel="noopener">Buka sumber</a></li></ul></details>`,
}
