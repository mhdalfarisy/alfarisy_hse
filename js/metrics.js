// Hasil uji YOLO11s pada 200 gambar test, dari notebook. Latensi dan FPS diukur di GPU Tesla T4.
export const YOLO = { caught: 153, falseAlarm: 2, map50: 0.769, map: 0.564, small: 0.213,
  precision: 0.851, recall: 0.800, f1: 0.825, ms: 17.5, fps: 57.1, params: 9.4, gflops: 21.4, size: 19.2 }
export const VIOLATING = 168
export const COMPLIANT = 32

// AP@0.5:0.95 per kelas
export const AP = [
  ['Person', 0.806], ['vest', 0.734], ['gloves', 0.675], ['helmet', 0.666], ['goggles', 0.663], ['boots', 0.612],
  ['forklift', 0.572], ['no_boots', 0.554], ['no_vest', 0.481], ['no_gloves', 0.450], ['no_helmet', 0.411], ['no_goggle', 0.146],
]

export const METRICS = [
  ['map50', 'mAP@0.5', 3, 'Akurasi rata-rata semua kelas, kotak dianggap benar jika tumpang tindihnya minimal 50%.'],
  ['map', 'mAP@0.5:0.95', 3, 'Sama, tetapi dengan syarat letak kotak yang makin ketat.'],
  ['small', 'mAP objek kecil', 3, 'Akurasi untuk objek kecil di foto. Ini bagian yang paling lemah.'],
  ['precision', 'Precision', 3, 'Dari semua yang dideteksi, berapa bagian yang benar.'],
  ['recall', 'Recall', 3, 'Dari semua objek yang ada, berapa bagian yang ditemukan.'],
  ['f1', 'F1', 3, 'Keseimbangan antara Precision dan Recall.'],
  ['ms', 'Latensi (ms)', 1, 'Waktu untuk satu foto di GPU Tesla T4.'],
  ['fps', 'FPS', 1, 'Jumlah foto per detik di GPU Tesla T4. Di perangkat lain berbeda.'],
  ['params', 'Parameter (juta)', 1, 'Jumlah bobot yang dipelajari model.'],
  ['gflops', 'GFLOPs', 1, 'Jumlah perhitungan untuk satu gambar 640×640, dalam miliar operasi. Notebook menulis 10,7 karena satu kali-tambah dihitung sebagai satu operasi, bukan dua.'],
  ['size', 'Ukuran file (MB)', 1, 'Ukuran file hasil training.'],
]
