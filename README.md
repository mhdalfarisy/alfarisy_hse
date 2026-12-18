# Deteksi APD Area Pertambangan

Muhammad Al farisy - 251012000019 (S-2 Magister Teknik Informatika Universitas Pamulang)

Website untuk mengecek kelengkapan APD pekerja dari foto atau kamera: helm, kacamata, rompi, sarung tangan, dan sepatu.

**Coba website:** https://mhdalfarisy.github.io/alfarisy_hse/

Hijau = APD dipakai, merah = pelanggaran, biru = pekerja.

## Isi website
- **Home**: latar belakang, dasar dari jurnal HSE, alasan memakai YOLO, tujuan, dan manfaat penelitian.
- **Teori YOLO**: konsep, arsitektur YOLO11s per layer (diagram yang bisa diklik), contoh gambar isi Backbone, Neck, dan Head, blok penyusun, rumus, dan kamus istilah.
- **Data & Training**: dataset, pembagian data, pengaturan training, augmentasi, dan kurva belajar.
- **Hasil Uji**: akurasi dan kecepatan YOLO11s pada 200 foto test, cara menghitungnya, analisis kesalahan, confusion matrix, kesimpulan, dan saran.
- **Arsitektur**: alur dari foto sampai hasil, contoh perhitungan, tensor, dan ekstraksi fitur.
- **Deteksi**: unggah, foto, tempel, atau pilih foto contoh. Enam tahap deteksi terlihat satu per satu, lalu hasilnya bisa dilihat sebagai gambar, animasi, atau plot interaktif.
- **Kamera Langsung**: deteksi terus-menerus dari kamera, dengan bunyi peringatan dan log pelanggaran yang bisa diunduh sebagai CSV.

Urutan menu mengikuti bab laporan: pendahuluan, teori, metodologi, hasil, lalu implementasi website.

Tombol **Presentasi** di kepala halaman membuka 62 slide layar penuh dengan urutan yang sama (`js/presentasi.js`), isinya sama dengan file PowerPoint presentasi UAS. Angka di slide diambil dari halaman lain, jadi selalu sama dengan isi website. Kontrol: panah kiri dan kanan, spasi, Page Up dan Page Down (cocok untuk clicker), Home dan End, F untuk layar penuh, Esc untuk keluar. Slide Demo punya tombol yang langsung membuka halaman Deteksi dan Kamera Langsung.

Zona kerja (pit, jalan hauling, workshop, crusher) hanya label untuk hasil dan log. Zona tidak mengubah cara model mendeteksi.

## Cara kerja
- Model YOLO11s (format ONNX) berjalan langsung di browser, jadi foto tidak dikirim ke server.
- Foto pertama lebih lama karena browser mengunduh model dan mesinnya dulu (sekitar 67 MB).
- Tampilan memakai Vue 3 tanpa proses build. Semua file di repo ini adalah file yang tampil di website.

## Menjalankan di laptop
```
git clone https://github.com/mhdalfarisy/alfarisy_hse.git
cd alfarisy_hse
python -m http.server 8080
```
Lalu buka http://localhost:8080.

## Mengubah tampilan
Setelah mengubah file di `js/` atau `css/`, jalankan `python perbarui_versi.py` sebelum commit supaya pengunjung langsung mendapat versi terbaru.

## Notebook dan dataset
Notebook training dan evaluasi ada di [UAS-Computer-Vision-S2](https://github.com/mhdalfarisy/UAS-Computer-Vision-S2).

Dataset dan foto contoh: [Construction-PPE, Ultralytics](https://docs.ultralytics.com/datasets/detect/construction-ppe/), lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Foto di `img/uji/` diberi kotak penanda dan dipotong.
