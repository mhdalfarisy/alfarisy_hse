// Halaman Teori YOLO: konsep, perkembangan, arsitektur YOLO11s per layer, blok penyusun, dan rumus.

import { computed, ref } from '../vendor/vue.js'
import { Hero } from './components.js'
import { YOLO } from './metrics.js'

export const CONCEPT = [
  ['Bagi gambar jadi sel', 'Gambar dilihat sebagai kisi-kisi. Tiap sel bertugas menebak objek yang pusatnya jatuh di sel itu.'],
  ['Tebak kotak dan kelas', 'Tiap sel langsung menebak letak kotak dan peluang tiap kelas, semuanya dalam satu kali proses jaringan.'],
  ['Saring yang ragu', 'Tebakan dengan skor di bawah confidence threshold dibuang.'],
  ['Buang kotak ganda', 'NMS menyisakan satu kotak terbaik untuk tiap objek.'],
]
export const COMPARE = [
  ['Ukuran gambar masuk', '448 × 448', '640 × 640'],
  ['Kisi-kisi (grid)', 'Satu: 7 × 7', 'Tiga: 80 × 80, 40 × 40, 20 × 20'],
  ['Jumlah tebakan', '98 kotak', '8.400 kandidat'],
  ['Cara menebak kotak', 'Titik pusat, lebar, dan tinggi', 'Jarak dari titik tengah sel ke empat sisi kotak'],
  ['Angka per tebakan', '4 koordinat + 1 skor, dan 20 kelas per sel', '4 koordinat + 12 kelas APD'],
]
export const HISTORY = [
  ['2016', 'YOLO', 'Deteksi objek dijadikan satu kali proses oleh satu jaringan.'],
  ['2018', 'YOLOv3', 'Menebak pada tiga skala, jadi objek kecil lebih tertangkap.'],
  ['2023', 'YOLOv8', 'Tanpa anchor, dan cabang kotak terpisah dari cabang kelas.'],
  ['2024', 'YOLO11', 'Blok C3k2 dan C2PSA. Versi inilah yang dipakai website ini.'],
]

// Susunan layer dan jumlah parameter dibaca langsung dari best.pt hasil training.
// [tipe, masukan dari, ukuran keluaran, parameter, peran]
export const LAYERS = [
  ['Conv', 'Gambar', '320×320×32', 928, 'Menangkap pola paling sederhana, seperti tepi dan garis, sambil memperkecil gambar menjadi setengahnya.'],
  ['Conv', '0', '160×160×64', 18560, 'Memperkecil peta fitur lagi dan menggabungkan tepi menjadi sudut dan tekstur.'],
  ['C3k2', '1', '160×160×128', 26080, 'Mengolah pola dasar tanpa mengubah ukuran peta fitur.'],
  ['Conv', '2', '80×80×128', 147712, 'Memperkecil peta fitur ke skala P3.'],
  ['C3k2', '3', '80×80×256', 103360, 'Menghasilkan fitur P3 yang masih detail. Fitur ini dikirim ke Neck untuk objek kecil.'],
  ['Conv', '4', '40×40×256', 590336, 'Memperkecil peta fitur ke skala P4.'],
  ['C3k2', '5', '40×40×256', 346112, 'Menghasilkan fitur P4, yang dikirim ke Neck untuk objek sedang.'],
  ['Conv', '6', '20×20×512', 1180672, 'Memperkecil peta fitur ke skala P5, yaitu skala paling kecil.'],
  ['C3k2', '7', '20×20×512', 1380352, 'Mengenali pola besar, misalnya bentuk pekerja secara utuh.'],
  ['SPPF', '8', '20×20×512', 656896, 'Melihat area sempit sampai luas sekaligus, jadi model paham konteks di sekitar objek.'],
  ['C2PSA', '9', '20×20×512', 990976, 'Attention: memberi bobot lebih pada bagian gambar yang penting. Hasilnya fitur P5.'],
  ['Upsample', '10', '40×40×512', 0, 'Memperbesar peta fitur dua kali supaya bisa digabung dengan P4.'],
  ['Concat', '11 dan 6', '40×40×768', 0, 'Menumpuk konteks dari P5 dengan detail dari P4.'],
  ['C3k2', '12', '40×40×256', 443776, 'Meleburkan hasil gabungan menjadi fitur P4 yang lebih kaya.'],
  ['Upsample', '13', '80×80×256', 0, 'Memperbesar lagi supaya bisa digabung dengan P3.'],
  ['Concat', '14 dan 4', '80×80×512', 0, 'Menumpuk konteks dengan detail halus dari P3.'],
  ['C3k2', '15', '80×80×128', 127680, 'Fitur akhir untuk objek kecil, misalnya helm, kacamata, dan sarung tangan. Dikirim ke Head.'],
  ['Conv', '16', '40×40×128', 147712, 'Mulai jalur bawah ke atas: peta fitur diperkecil lagi sambil membawa detail letak.'],
  ['Concat', '17 dan 13', '40×40×384', 0, 'Menumpuk detail letak dengan fitur P4 dari layer 13.'],
  ['C3k2', '18', '40×40×256', 345472, 'Fitur akhir untuk objek sedang, misalnya rompi dan sepatu. Dikirim ke Head.'],
  ['Conv', '19', '20×20×256', 590336, 'Memperkecil peta fitur ke skala P5.'],
  ['Concat', '20 dan 10', '20×20×768', 0, 'Menumpuk detail letak dengan fitur P5 dari backbone.'],
  ['C3k2', '21', '20×20×512', 1511424, 'Fitur akhir untuk objek besar, misalnya pekerja yang dekat kamera. Dikirim ke Head.'],
  ['Detect', '16, 19, dan 22', '8.400 × 16', 824052, 'Menebak kotak dan kelas di ketiga skala, lalu menggabungkannya menjadi 8.400 kandidat.'],
].map(([type, from, out, params, role], id) => ({ id, type, from, out, params, role, part: id < 11 ? 0 : id < 23 ? 1 : 2 }))
export const TOTAL = LAYERS.reduce((sum, l) => sum + l.params, 0)
const num = (v) => v.toLocaleString('id-ID')

export const PARTS = [
  ['Backbone', '#7DB3FF', 'Layer 0–10', 'Mengekstrak fitur', 'Mengubah piksel menjadi peta fitur. Makin dalam, petanya makin kecil tetapi maknanya makin kaya.'],
  ['Neck', '#FFC21A', 'Layer 11–22', 'Menggabungkan skala', 'Jalur FPN membawa konteks ke peta yang detail, lalu jalur PAN membawa detail letak kembali ke peta yang dalam.'],
  ['Head', '#4ADE80', 'Layer 23', 'Menebak hasil', 'Cabang kotak dan cabang kelas bekerja terpisah, dan langsung menebak tanpa anchor.'],
].map(([name, color, layers, job, text], i) => {
  const params = LAYERS.filter((l) => l.part === i).reduce((sum, l) => sum + l.params, 0)
  return { name, color, layers, job, text, params: num(params), share: Math.round(params / TOTAL * 100) }
})

const BLOCKS = {
  Conv: { name: 'Conv', chain: ['Konvolusi', 'Batch Normalization', 'SiLU'], text: 'Blok dasar YOLO. Konvolusi mencari pola, Batch Normalization menstabilkan angka, dan SiLU membuat jaringan bisa mempelajari pola yang rumit.' },
  C3k2: { name: 'C3k2', chain: ['Conv 1×1', 'Bagi dua jalur', 'Bottleneck di satu jalur', 'Gabung', 'Conv 1×1'], text: 'Hanya separuh fitur yang diproses berat, separuhnya lagi lewat langsung. Perhitungannya jadi lebih hemat, tetapi informasinya tetap terjaga.' },
  SPPF: { name: 'SPPF (Spatial Pyramid Pooling Fast)', chain: ['Conv 1×1', 'MaxPool 5×5, tiga kali', 'Gabung 4 hasil', 'Conv 1×1'], text: 'MaxPool berulang membuat tiap titik melihat area yang makin luas. Hasilnya digabung supaya konteks dekat dan jauh terbaca bersama.' },
  C2PSA: { name: 'C2PSA (Parallel Spatial Attention)', chain: ['Conv 1×1', 'Bagi dua jalur', 'Attention di satu jalur', 'Gabung', 'Conv 1×1'], text: 'Attention membandingkan setiap posisi dengan posisi lain, lalu memberi bobot lebih pada bagian yang saling berkaitan, misalnya kepala dan helm.' },
  Upsample: { name: 'Upsample', chain: ['Tiap sel disalin jadi 2×2'], text: 'Memperbesar peta fitur dua kali dengan menyalin nilai terdekat. Tidak ada bobot yang dipelajari.' },
  Concat: { name: 'Concat', chain: ['Dua peta fitur', 'Ditumpuk', 'Channel bertambah'], text: 'Menumpuk dua peta fitur yang lebar dan tingginya sama, jadi jumlah channel-nya dijumlahkan. Tidak ada bobot yang dipelajari.' },
  Detect: { name: 'Detect', chain: ['Fitur 3 skala', 'Cabang kotak dan cabang kelas', 'Kotak + 12 skor'], text: 'Dua cabang terpisah (decoupled). Cabang kotak menebak jarak ke empat sisi, cabang kelas menebak skor 12 kelas.' },
}
export const BLOCK_CARDS = ['Conv', 'C3k2', 'SPPF', 'C2PSA', 'Concat', 'Detect'].map((k) => BLOCKS[k])

// Letak kotak pada diagram: kolom (0–3) dan baris. Baris dipilih supaya sambungan antarskala tidak saling menimpa.
export const X = [0, 340, 650, 960], W = 230, H = 40
const y = (row) => 62 + 56 * row
const PLACE = { 11: [1, 11], 12: [1, 8], 13: [1, 7], 14: [1, 6], 15: [1, 5], 16: [1, 4], 17: [2, 6], 18: [2, 7], 19: [2, 8], 20: [2, 9], 21: [2, 10], 22: [2, 11] }
const node = (layer, col, row, title, out) => ({ key: `${layer}-${row}`, layer, x: X[col], y: y(row) - H / 2, title, out, color: PARTS[LAYERS[layer].part].color })
export const NODES = [
  ...LAYERS.slice(0, 23).map((l) => node(l.id, ...(PLACE[l.id] ?? [0, l.id + 1]), `${l.id} · ${l.type}`, l.out)),
  node(23, 3, 4, '23 · Detect P3', '80×80'), node(23, 3, 8, '23 · Detect P4', '40×40'), node(23, 3, 11, '23 · Detect P5', '20×20'),
]
const mid = (col) => X[col] + W / 2, right = (col) => X[col] + W
const down = (col, a, b) => `M${mid(col)} ${y(a) + H / 2}V${y(b) - H / 2 - 3}`
const up = (col, a, b) => `M${mid(col)} ${y(a) - H / 2}V${y(b) + H / 2 + 3}`
const across = (a, b, row) => `M${right(a)} ${y(row)}H${X[b] - 3}`
export const LINES = [
  ...Array.from({ length: 11 }, (_, i) => down(0, i, i + 1)),
  across(0, 1, 11), up(1, 11, 8), up(1, 8, 7), up(1, 7, 6), up(1, 6, 5), up(1, 5, 4),
  down(2, 6, 7), down(2, 7, 8), down(2, 8, 9), down(2, 9, 10), down(2, 10, 11),
  `M${mid(2)} ${y(4)}V${y(6) - H / 2 - 3}`,
]
// Sambungan antarskala, digambar putus-putus.
export const SKIPS = [
  across(0, 1, 5), `M${right(0)} ${y(7)}H${right(0) + 55}V${y(8)}H${X[1] - 3}`, across(1, 2, 7),
  `M${mid(0)} ${y(11) + H / 2}V${y(12)}H${right(1) + 40}V${y(10)}H${X[2] - 3}`,
]
export const OUTS = [across(1, 3, 4), across(2, 3, 8), across(2, 3, 11)]
// Label pada garis dari Backbone ke Neck. Klik label untuk membaca kenapa fitur itu dipindahkan.
// [garis, titik tengah label x dan y, label, judul, penjelasan]
const gap = (right(0) + X[1]) / 2
export const LINKS = [
  [LINES[11], gap, y(11), 'P5: konteks', 'Kenapa Backbone berlanjut ke Neck di layer 11?', 'Backbone selesai di layer 10 dengan peta 20×20. Peta ini paling paham isi gambar, tetapi terlalu kasar untuk benda kecil. Neck mengambilnya lalu memperbesarnya dua kali (Upsample) supaya ukurannya sama dengan P4 dan bisa digabung dengan detail dari Backbone. Inilah jalur FPN (Lin dkk., 2017).'],
  [SKIPS[1], gap, (y(7) + y(8)) / 2, 'P4: detail', 'Kenapa layer 6 dikirim ke layer 12?', 'Layer 6 adalah peta 40×40 yang masih menyimpan letak bagian badan dengan cukup tepat. Peta P5 yang diperbesar di layer 11 hanya tahu letak pekerja secara kasar, jadi perlu dilengkapi detail ini. Keduanya berukuran 40×40, sehingga bisa ditumpuk di layer 12.'],
  [SKIPS[0], gap, y(5), 'P3: detail', 'Kenapa layer 4 dikirim ke layer 15?', 'Layer 4 adalah peta 80×80, peta paling detail di Backbone. Helm, kacamata, dan sarung tangan masih terlihat di sini. Setelah layer 4, Backbone terus memperkecil peta, jadi detail ini hilang kalau tidak dikirim langsung. Layer 14 juga berukuran 80×80, jadi keduanya bisa ditumpuk di layer 15.'],
  [SKIPS[3], 420, y(12), 'P5 ke PAN', 'Kenapa layer 10 juga dikirim ke layer 21?', 'Jalur PAN membawa detail letak dari P3 dan P4 turun kembali ke skala 20×20. Di layer 21 detail itu ditumpuk dengan fitur P5 asli dari Backbone, jadi peta untuk objek besar punya konteks yang kuat sekaligus letak yang tepat (Liu dkk., 2018).'],
].map(([d, cx, cy, label, title, text]) => ({ d, skip: d !== LINES[11], label, title, text, cx, cy, w: Math.round(label.length * 6.6 + 20) }))
export const HEADS = [[0, 'Backbone', 0], [1, 'Neck · FPN (naik)', 1], [2, 'Neck · PAN (turun)', 1], [3, 'Head', 2]].map(([col, text, part]) => ({ x: mid(col), text, color: PARTS[part].color }))

// Gambar contoh dibuat dari keluaran layer model ini untuk samples/contoh-3.jpg (confidence 0,25, NMS IoU 0,7).
// [file, judul, ukuran, penjelasan]
export const BACKBONE = [
  ['foto', 'Foto masuk', '640×360 + padding', 'Tiga pekerja. Yang di tengah tidak memakai helm.'],
  ['backbone-tepi', 'Garis tepi', 'Layer 0 · 320×320', 'Filter ini menyala di pinggir badan, alat, dan batu.'],
  ['backbone-warna', 'Warna', 'Layer 0 · 320×320', 'Filter lain menyala di rompi kuning. Rompi oranye tetap redup.'],
  ['backbone-p3', 'Potongan objek (P3)', 'Layer 4 · 80×80', 'Mulai menyala di kepala dan tangan, tetapi masih banyak bercak lain.'],
  ['backbone-p4', 'Bagian badan (P4)', 'Layer 6 · 40×40', 'Menyala di badan dan lengan pekerja. Latar belakang mulai diabaikan.'],
  ['backbone-p5', 'Pekerja utuh (P5)', 'Layer 10 · 20×20', 'Tinggal tiga titik panas, satu untuk tiap pekerja. Posisinya benar, tetapi gambarnya kasar.'],
]
export const FUSION = [
  ['backbone-p5', 'Konteks dari P5', 'Layer 10 · 20×20', 'Tahu di mana pekerjanya, tetapi kasar.'],
  ['backbone-p3', 'Detail dari P3', 'Layer 4 · 80×80', 'Halus, tetapi belum tahu mana yang penting.'],
  ['neck-p3', 'Setelah digabung', 'Layer 16 · 80×80', 'Halus dan tepat: yang paling menyala adalah kepala dan tangan ketiga pekerja.'],
]
export const NECK_OUT = [
  ['neck-p3', 'Objek kecil (P3)', 'Layer 16 · 80×80', 'Menyorot kepala dan tangan.'],
  ['neck-p4', 'Objek sedang (P4)', 'Layer 19 · 40×40', 'Menyorot sepatu.'],
  ['neck-p5', 'Objek besar (P5)', 'Layer 22 · 20×20', 'Menyorot badan pekerja secara utuh.'],
]
export const HEAD_OUT = [
  ['head-p3', 'Grid 80×80', '11 objek', 'Benda kecil: helm, kacamata, dan sarung tangan.'],
  ['head-p4', 'Grid 40×40', '10 objek', 'Rompi, sepatu, dan kepala tanpa helm (merah).'],
  ['head-p5', 'Grid 20×20', '3 objek', 'Ketiga pekerja.'],
]
export const NMS_OUT = [
  ['head-sebelum', 'Sebelum NMS', '222 kotak', 'Satu objek ditebak oleh banyak sel, jadi kotaknya bertumpuk.'],
  ['head-sesudah', 'Setelah NMS', '24 kotak', 'Tersisa satu kotak terbaik untuk tiap objek, termasuk satu pelanggaran: tanpa helm.'],
]
export const EXAMPLES = [
  { part: 0, title: 'Backbone: dari garis menjadi pekerja', text: 'Dari gambar pertama sampai terakhir, peta makin kecil sehingga kotak-kotaknya makin besar. Yang dikenali pun berubah, dari garis dan warna menjadi pekerja utuh.', rows: [{ items: BACKBONE, cols: 3 }] },
  { part: 1, title: 'Neck: menggabungkan konteks dan detail', text: 'P5 tahu letak pekerja tetapi kasar, sedangkan P3 halus tetapi ramai. Neck menggabungkan keduanya, juga dengan P4.', rows: [{ items: FUSION, cols: 3, signs: ['+', '='] }, { head: 'Hasil Neck: tiga peta untuk tiga ukuran objek', items: NECK_OUT, cols: 3 }] },
  { part: 2, title: 'Head: menebak kotak dan kelas', text: 'Tiap peta menebak objek dengan ukuran yang cocok. Sel kuning adalah sel yang menebak objek dengan skor minimal 0,25.', rows: [{ items: HEAD_OUT, cols: 3 }, { head: 'Terakhir, kotak ganda dibuang', items: NMS_OUT, cols: 2, signs: ['→'] }] },
].map((e) => ({ ...e, ...PARTS[e.part], title: e.title, text: e.text }))

// Contoh DFL: peluang jarak 3, 4, dan 5 sel.
export const DFL = [[2, 0], [3, 0.2], [4, 0.7], [5, 0.1], [6, 0]]
export const LOSSES = [
  ['7,5', 'CIoU', 'Kotak', 'Seberapa pas kotak tebakan dengan kotak asli: luas irisan, jarak titik tengah, dan bentuknya.'],
  ['0,5', 'BCE', 'Kelas', 'Seberapa benar skor tiap kelas, misalnya helmet atau no_helmet.'],
  ['1,5', 'DFL', 'Sisi kotak', 'Seberapa yakin model pada letak tiap sisi kotak.'],
]
export const STRENGTHS = ['Cepat, karena gambar hanya diproses satu kali.', 'Ringan, jadi bisa berjalan di browser atau perangkat lapangan.', 'Melihat gambar secara utuh, jadi konteks di sekitar objek ikut dipakai.']
export const LIMITS = [`Objek kecil masih sulit. Pada data uji, mAP objek kecil hanya ${num(YOLO.small)}.`, 'Objek yang saling menutupi bisa terlewat atau terbuang saat NMS.', 'Hanya mengenali 12 kelas yang ada di data training.']

export const TERMS = [
  ['Kotak (bounding box)', 'Persegi yang menandai letak objek di foto.'],
  ['Confidence', 'Skor 0 sampai 1 tentang seberapa yakin model. Di sini tebakan di bawah 0,25 diabaikan.'],
  ['Layer', 'Satu tahap perhitungan di dalam jaringan. YOLO11s punya 24 layer.'],
  ['Filter dan channel', 'Filter mencari satu pola, misalnya garis tegak. Hasil satu filter disebut satu channel.'],
  ['Peta fitur', 'Kumpulan channel dari satu layer. Nilainya tinggi di tempat pola ditemukan.'],
  ['Stride', 'Berapa piksel foto yang diwakili satu sel. Stride 8 berarti satu sel mewakili 8×8 piksel.'],
  ['P3, P4, dan P5', 'Peta fitur berukuran 80×80, 40×40, dan 20×20 untuk objek kecil, sedang, dan besar.'],
  ['Anchor-free', 'Model langsung menebak jarak ke empat sisi kotak, tanpa contoh ukuran kotak yang disiapkan dulu.'],
  ['IoU', 'Luas irisan dibagi luas gabungan dua kotak. Nilai 1 berarti persis sama.'],
  ['NMS', 'Penyaring yang membuang kotak ganda untuk objek yang sama.'],
  ['Loss', 'Angka kesalahan saat belajar. Training berusaha menurunkannya.'],
  ['Epoch', 'Satu putaran belajar dengan semua foto latih.'],
]

export const SOURCES = [
  ['Redmon, J., dkk. (2016). You only look once: Unified, real-time object detection. Proceedings of CVPR, 779–788.', 'https://doi.org/10.1109/CVPR.2016.91'],
  ['Redmon, J., & Farhadi, A. (2018). YOLOv3: An incremental improvement. arXiv:1804.02767.', 'https://arxiv.org/abs/1804.02767'],
  ['Ultralytics. Dokumentasi YOLOv8.', 'https://docs.ultralytics.com/models/yolov8/'],
  ['Ultralytics. Dokumentasi YOLO11.', 'https://docs.ultralytics.com/models/yolo11/'],
  ['Khanam, R., & Hussain, M. (2024). YOLOv11: An overview of the key architectural enhancements. arXiv:2410.17725.', 'https://arxiv.org/abs/2410.17725'],
  ['Lin, T.-Y., dkk. (2017). Feature pyramid networks for object detection. Proceedings of CVPR, 936–944.', 'https://doi.org/10.1109/CVPR.2017.106'],
  ['Liu, S., dkk. (2018). Path aggregation network for instance segmentation. Proceedings of CVPR, 8759–8768.', 'https://doi.org/10.1109/CVPR.2018.00913'],
  ['Zheng, Z., dkk. (2020). Distance-IoU loss: Faster and better learning for bounding box regression. Proceedings of AAAI, 34(7), 12993–13000.', 'https://doi.org/10.1609/aaai.v34i07.6999'],
  ['Li, X., dkk. (2020). Generalized focal loss: Learning qualified and distributed bounding boxes for dense object detection. arXiv:2006.04388.', 'https://arxiv.org/abs/2006.04388'],
]

export const TheoryView = {
  components: { Hero },
  setup() {
    const at = ref(0)
    const layer = computed(() => {
      const l = LAYERS[at.value]
      return { ...l, params: l.params ? num(l.params) : 'Tidak ada', block: BLOCKS[l.type], group: PARTS[l.part] }
    })
    const link = ref(null)
    const pick = (id) => { at.value = id; link.value = null }
    const step = (by) => pick((at.value + by + LAYERS.length) % LAYERS.length)
    return { TERMS, CONCEPT, COMPARE, HISTORY, PARTS, EXAMPLES, BLOCK_CARDS, NODES, LINES, SKIPS, OUTS, HEADS, LINKS, DFL, LOSSES, STRENGTHS, LIMITS, SOURCES, W, H, TOTAL: num(TOTAL), COUNT: LAYERS.length, at, layer, link, pick, step }
  },
  template: `
    <hero eyebrow="Teori YOLO · YOLO11s" title="Apa itu YOLO dan bagaimana cara kerjanya?"
          text="YOLO singkatan dari You Only Look Once: cukup sekali melihat gambar untuk tahu ada objek apa dan di mana letaknya. Halaman ini menjelaskan teorinya sampai arsitektur YOLO11s yang dipakai di website.">
      <a class="btn" href="#deteksi">Coba deteksi</a><a class="btn btn--line btn--tall" href="#arsitektur">Lihat alur sistem</a>
    </hero>

    <section class="card card--stack lesson" aria-labelledby="konsep">
      <header><span class="eyebrow">Konsep dasar</span><h2 id="konsep" class="big">Cukup sekali melihat</h2>
        <p>Deteksi objek menjawab dua pertanyaan: objek apa, dan di mana. YOLO menjawab keduanya sekaligus dengan satu jaringan saraf konvolusi (Redmon dkk., 2016). Itulah alasan YOLO cepat dan cocok untuk kamera langsung.</p></header>
      <ol class="numbered numbered--row"><li v-for="(c, i) in CONCEPT" :key="c[0]" class="concept"><i>{{ i + 1 }}</i><span><b>{{ c[0] }}</b>{{ c[1] }}</span></li></ol>
      <div class="compare"><table><caption class="papers__title">YOLO pertama dibanding YOLO11s di website ini</caption>
        <thead><tr><th scope="col">Bagian</th><th scope="col">YOLO pertama (2016)</th><th scope="col">YOLO11s</th></tr></thead>
        <tbody><tr v-for="r in COMPARE" :key="r[0]"><th scope="row">{{ r[0] }}</th><td>{{ r[1] }}</td><td>{{ r[2] }}</td></tr></tbody></table></div>
      <h3 class="papers__title">Perkembangan singkat</h3>
      <ol class="goals history"><li v-for="h in HISTORY" :key="h[0]" class="box"><b>{{ h[0] }}</b><h4>{{ h[1] }}</h4><p>{{ h[2] }}</p></li></ol>
    </section>

    <section class="card card--stack lesson" aria-labelledby="istilah">
      <header><span class="eyebrow">Istilah penting</span><h2 id="istilah" class="big">Kamus singkat sebelum lanjut</h2></header>
      <dl class="terms"><div v-for="t in TERMS" :key="t[0]"><dt>{{ t[0] }}</dt><dd>{{ t[1] }}</dd></div></dl>
    </section>

    <section class="card card--stack lesson" aria-labelledby="susunan">
      <header><span class="eyebrow">Arsitektur YOLO11s</span><h2 id="susunan" class="big">Backbone, Neck, dan Head</h2>
        <p>Model di website ini punya {{ COUNT }} layer dan {{ TOTAL }} parameter. Angkanya dibaca langsung dari file model hasil training.</p></header>
      <div class="models"><article v-for="p in PARTS" :key="p.name" class="box" :style="{ borderTop: '3px solid ' + p.color }">
        <h3 :style="{ color: p.color }">{{ p.name }}</h3><p><b>{{ p.job }}.</b> {{ p.text }}</p><small>{{ p.layers }} · {{ p.params }} parameter ({{ p.share }}%)</small></article></div>

      <div class="box net">
        <h3>Diagram lengkap</h3><p>Klik salah satu kotak untuk melihat tugas dan isinya. Angka di kanan adalah tinggi × lebar × channel.</p>
        <div class="net__scroll" tabindex="0" role="region" aria-label="Diagram arsitektur YOLO11s, bisa digeser ke samping">
          <svg viewBox="-2 0 1194 762" role="group" aria-label="Arsitektur YOLO11s: backbone layer 0 sampai 10, neck layer 11 sampai 22, dan head layer 23">
            <defs><marker id="ujung" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#8796A3"/></marker>
              <marker id="ujung-on" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8z" fill="#FFC21A"/></marker></defs>
            <text v-for="h in HEADS" :key="h.text" :x="h.x" y="22" text-anchor="middle" class="net__head" :fill="h.color">{{ h.text }}</text>
            <path v-for="d in LINES" :key="d" :d="d" class="net__line" marker-end="url(#ujung)"/>
            <path v-for="d in SKIPS" :key="d" :d="d" class="net__line net__line--skip" marker-end="url(#ujung)"/>
            <path v-for="d in OUTS" :key="d" :d="d" class="net__line" marker-end="url(#ujung)"/>
            <path v-if="link" :d="link.d" class="net__line net__line--on" :class="{ 'net__line--skip': link.skip }" marker-end="url(#ujung-on)"/>
            <g v-for="k in LINKS" :key="k.label" class="net__tag" role="button" tabindex="0" :aria-pressed="link?.label === k.label" :aria-label="k.title"
               @click="link = k" @keydown.enter.prevent="link = k" @keydown.space.prevent="link = k">
              <rect :x="k.cx - k.w / 2" :y="k.cy - 11" :width="k.w" height="22" rx="11"/><text :x="k.cx" :y="k.cy + 4" text-anchor="middle">{{ k.label }}</text></g>
            <foreignObject x="340" y="42" width="850" :height="link ? 160 : 126">
              <div v-if="link" class="net__now" style="--c: #FFC21A"><b>{{ link.title }}</b><p>{{ link.text }}</p></div>
              <div v-else class="net__now" :style="{ '--c': layer.group.color }"><b>Layer {{ layer.id }} · {{ layer.type }}</b><p>{{ layer.role }}</p><small>Detail lengkapnya ada di bawah diagram.</small></div></foreignObject>
            <g><rect x="0" y="42" :width="W" :height="H" rx="9" fill="#1F2830" stroke="#3A4652"/><text x="12" y="67" class="net__name">Gambar</text><text :x="W - 12" y="67" text-anchor="end" class="net__out">640×640×3</text></g>
            <g v-for="n in NODES" :key="n.key" class="net__node" :style="{ '--c': n.color }" role="button" tabindex="0" :aria-pressed="!link && at === n.layer" :aria-label="'Layer ' + n.title + ', keluaran ' + n.out"
               @click="pick(n.layer)" @keydown.enter.prevent="pick(n.layer)" @keydown.space.prevent="pick(n.layer)">
              <rect :x="n.x" :y="n.y" :width="W" :height="H" rx="9"/><text :x="n.x + 12" :y="n.y + 25" class="net__name">{{ n.title }}</text><text :x="n.x + W - 12" :y="n.y + 25" text-anchor="end" class="net__out">{{ n.out }}</text></g>
          </svg>
        </div>
        <p class="net__why"><b>Kenapa fitur pindah dari Backbone ke Neck?</b> Makin dalam, peta Backbone makin kecil: makin paham isi gambar, tetapi detail letaknya makin hilang. Karena itu Neck mengambil peta dari tiga kedalaman, yaitu P3 (layer 4), P4 (layer 6), dan P5 (layer 10), lalu menggabungkan konteks dan detail. Dua peta hanya bisa ditumpuk kalau lebar dan tingginya sama, jadi tiap garis selalu menuju layer Neck dengan ukuran yang cocok.</p>
        <small>Garis putus-putus adalah sambungan yang membawa fitur ke layer yang lebih jauh, supaya detailnya tidak hilang. Klik label kuning pada garis untuk membaca alasannya.</small>
      </div>

      <article class="detail card card--stack net__detail" aria-live="polite" :style="{ '--c': layer.group.color }">
        <header class="card__head"><div><span class="eyebrow">{{ layer.group.name }} · Layer {{ layer.id }} dari 0–{{ COUNT - 1 }}</span><h3 class="big">{{ layer.type }}</h3><p>{{ layer.role }}</p></div>
          <div class="net__nav"><button type="button" class="btn btn--line" @click="step(-1)">← Sebelumnya</button><button type="button" class="btn btn--line" @click="step(1)">Berikutnya →</button></div></header>
        <div class="net__facts"><div class="io"><span>Masukan dari</span>{{ /^\\d/.test(layer.from) ? 'Layer ' + layer.from : layer.from }}</div><div class="io"><span>Keluaran</span>{{ layer.out }}</div><div class="io"><span>Parameter</span>{{ layer.params }}</div></div>
        <div class="net__inside"><b>Di dalam blok {{ layer.type }}</b><ol class="chain"><li v-for="c in layer.block.chain" :key="c">{{ c }}</li></ol><p>{{ layer.block.text }}</p></div>
      </article>
    </section>

    <section class="card card--stack lesson" aria-labelledby="contoh">
      <header><span class="eyebrow">Contoh nyata</span><h2 id="contoh" class="big">Satu foto melewati Backbone, Neck, dan Head</h2>
        <p>Gambar di bawah bukan ilustrasi. Foto ini dijalankan lewat model YOLO11s hasil training, lalu isi tiap layernya diambil.</p>
        <p class="heatkey"><span>Tidak menyala</span><i aria-hidden="true"></i><span>Menyala kuat</span></p></header>
      <article v-for="e in EXAMPLES" :key="e.name" class="box shots" :style="{ '--c': e.color, borderTop: '3px solid ' + e.color }">
        <h3>{{ e.title }}</h3><p>{{ e.text }}</p>
        <template v-for="(r, n) in e.rows" :key="n"><h4 v-if="r.head">{{ r.head }}</h4>
          <div class="shots__row" :class="['shots__row--' + r.cols, { 'has-signs': r.signs }]"><figure v-for="(s, i) in r.items" :key="s[0]">
            <a :href="'img/teori/' + s[0] + '.jpg'" target="_blank" rel="noopener" :aria-label="'Perbesar gambar ' + s[1]"><img :src="'img/teori/' + s[0] + '.jpg'" width="640" height="360" loading="lazy" :alt="s[1] + '. ' + s[3]"></a>
            <figcaption><b>{{ s[1] }}</b><code>{{ s[2] }}</code><span>{{ s[3] }}</span></figcaption><em v-if="r.signs && r.signs[i]" aria-hidden="true">{{ r.signs[i] }}</em></figure></div></template>
      </article>
      <p class="muted">Tiap layer punya puluhan sampai ratusan peta fitur. Yang ditampilkan adalah satu peta yang paling mudah dibaca dari tiap layer. Klik gambar untuk memperbesar.</p>
    </section>

    <section class="card card--stack lesson" aria-labelledby="blok">
      <header><span class="eyebrow">Blok penyusun</span><h2 id="blok" class="big">Apa isi tiap blok?</h2>
        <p>YOLO11 disusun dari beberapa blok yang dipakai berulang. C3k2 dan C2PSA adalah ciri khas YOLO11 (Khanam & Hussain, 2024).</p></header>
      <div class="halves halves--tight"><article v-for="b in BLOCK_CARDS" :key="b.name" class="box"><h3>{{ b.name }}</h3><ol class="chain"><li v-for="c in b.chain" :key="c">{{ c }}</li></ol><p>{{ b.text }}</p></article></div>
    </section>

    <section class="card card--stack lesson" aria-labelledby="rumus">
      <header><span class="eyebrow">Rumus penting</span><h2 id="rumus" class="big">Bagaimana YOLO belajar dan memutuskan?</h2></header>
      <div class="halves halves--tight">
        <article class="box"><h3>① IoU: seberapa pas dua kotak</h3>
          <p>Luas irisan dibagi luas gabungan. Nilainya 0 kalau tidak bersentuhan dan 1 kalau sama persis.</p>
          <div class="coords"><svg viewBox="0 0 200 170" role="img" aria-label="Dua kotak 100 kali 100 piksel yang bergeser 20 piksel">
              <rect width="200" height="170" rx="8" fill="#121820"/><rect x="30" y="20" width="110" height="110" fill="none" stroke="#4ADE80" stroke-width="2"/><rect x="52" y="42" width="110" height="110" fill="none" stroke="#7DB3FF" stroke-width="2"/><rect x="52" y="42" width="88" height="88" fill="#FFC21A" fill-opacity=".3"/>
              <text x="36" y="36" fill="#4ADE80">asli</text><text x="156" y="146" text-anchor="end" fill="#7DB3FF">tebakan</text><text x="96" y="90" text-anchor="middle" fill="#FFD65C">irisan</text></svg>
            <pre>kotak 100×100, geser 20 px
irisan   = 80×80 = 6.400
gabungan = 2×10.000 − 6.400
         = 13.600
IoU = 6.400 ÷ 13.600 = <mark>0,47</mark></pre></div></article>
        <article class="box"><h3>② NMS: membuang kotak ganda</h3>
          <p>Satu helm bisa ditebak oleh beberapa sel sekaligus. Non-Maximum Suppression menyisakan yang terbaik:</p>
          <ol class="numbered"><li><i>1</i><span>Urutkan kotak dari skor tertinggi.</span></li><li><i>2</i><span>Simpan kotak pertama.</span></li><li><i>3</i><span>Buang kotak lain yang kelasnya sama dan IoU-nya lebih dari 0,7.</span></li><li><i>4</i><span>Ulangi untuk kotak berikutnya sampai habis.</span></li></ol>
          <small>Batas 0,7 adalah nilai yang dipakai website ini.</small></article>
        <article class="box"><h3>③ DFL: menebak letak sisi kotak</h3>
          <p>Model tidak menebak satu angka jarak, tetapi peluang untuk 16 pilihan jarak (0 sampai 15 sel). Jarak akhirnya adalah rata-rata berbobot (Li dkk., 2020).</p>
          <div class="dfl" role="img" aria-label="Peluang jarak: 3 sel 0,2, 4 sel 0,7, dan 5 sel 0,1"><div v-for="d in DFL" :key="d[0]"><small>{{ d[1] ? String(d[1]).replace('.', ',') : '0' }}</small><i :style="{ height: d[1] * 90 + 2 + 'px' }"></i><code>{{ d[0] }}</code></div></div>
          <pre>jarak = 3×0,2 + 4×0,7 + 5×0,1 = <mark>3,9 sel</mark>
pada peta 80×80 (stride 8):
3,9 × 8 = <mark>31,2 piksel</mark></pre></article>
        <article class="box"><h3>④ Loss: nilai kesalahan saat belajar</h3>
          <p>Saat training, tebakan dibandingkan dengan label asli. Makin kecil loss, makin benar tebakannya.</p>
          <pre>Loss = 7,5×CIoU + 0,5×BCE + 1,5×DFL</pre>
          <ul class="losses"><li v-for="l in LOSSES" :key="l[1]"><code>{{ l[0] }}</code><span><b>{{ l[1] }} · {{ l[2] }}</b>{{ l[3] }}</span></li></ul>
          <small>Bobot 7,5, 0,5, dan 1,5 diambil dari pengaturan training model ini. Training berjalan 50 epoch, mulai dari bobot pretrained (transfer learning).</small></article>
      </div>
    </section>

    <section class="halves halves--tight">
      <article class="card card--stack"><h2 class="papers__title">Kelebihan YOLO</h2><ul class="points points--ok"><li v-for="s in STRENGTHS" :key="s">{{ s }}</li></ul></article>
      <article class="card card--stack"><h2 class="papers__title">Keterbatasan</h2><ul class="points points--bad"><li v-for="s in LIMITS" :key="s">{{ s }}</li></ul></article>
    </section>

    <details class="card sources"><summary>Sumber rujukan</summary>
      <ul><li v-for="s in SOURCES" :key="s[0]">{{ s[0] }} <a :href="s[1]" target="_blank" rel="noopener">Buka sumber</a></li></ul></details>`,
}
