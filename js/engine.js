// Menjalankan YOLO11s di Web Worker. Foto tidak pernah meninggalkan perangkat pengguna.

import { reactive } from '../vendor/vue.js'

/** Keadaan model untuk ditampilkan di halaman. device: 'GPU' | 'CPU' setelah model siap. */
export const model = reactive({ device: '', loading: false, progress: 0 })

let worker = null
let nextId = 0
const waiting = new Map()

function start() {
  worker = new Worker(new URL('./yolo-worker.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }) => {
    if ('progress' in data) return Object.assign(model, { loading: true, progress: data.progress })
    if (data.device) return Object.assign(model, { loading: false, device: data.device })
    const job = waiting.get(data.id)
    if (data.stage) return job.onStage?.(data.stage)
    waiting.delete(data.id)
    if (data.ok) return job.resolve(data.result)
    model.loading = false
    job.reject(new Error(data.error))
  }
  worker.onerror = () => {
    for (const { reject } of waiting.values()) reject(new Error('Mesin deteksi di browser gagal dimuat. Muat ulang halaman ini.'))
    waiting.clear()
    worker = null
    model.loading = false
  }
}

/** Deteksi satu gambar. onStage dipanggil dengan 'pra', 'inferensi', lalu 'pasca'. */
export async function detect(canvas, onStage) {
  const bitmap = await createImageBitmap(canvas)
  if (!worker) start()
  return new Promise((resolve, reject) => {
    const id = nextId++
    waiting.set(id, { resolve, reject, onStage })
    worker.postMessage({ id, bitmap }, [bitmap])
  })
}
