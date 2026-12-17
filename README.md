# Deteksi Alat Pelindung Diri (APD)

Website untuk mengecek kelengkapan APD pekerja konstruksi dari foto atau kamera: helm, kacamata, rompi, sarung tangan, dan sepatu.

**Coba website:** https://mhdalfarisy.github.io/alfarisy_hse/

Hijau = APD dipakai, merah = pelanggaran, biru = pekerja.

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

## Notebook, dataset, dan model lain
Training, evaluasi, dan perbandingan dengan RT-DETR-L dan Faster R-CNN ada di [UAS-Computer-Vision-S2](https://github.com/mhdalfarisy/UAS-Computer-Vision-S2).

Dataset dan foto contoh: Construction-PPE, Ultralytics.
