// Kerangka halaman: kepala, menu, dan footer. Tiap menu adalah satu hash, jadi bisa dibagikan sebagai tautan.

import { KeepAlive, createApp, nextTick, onBeforeUnmount, onMounted, ref } from '../vendor/vue.js'
import { ArchitectureView } from './arsitektur.js'
import { Icon } from './components.js'
import { DetectView } from './deteksi.js'
import { ResultsView } from './hasiluji.js'
import { HomeView } from './home.js'
import { CameraView } from './kamera.js'
import { SlideShow } from './presentasi.js'
import { TheoryView } from './teori.js'
import { TrainingView } from './training.js'

const PAGES = [
  { hash: '#home', label: 'Home', view: HomeView },
  { hash: '#teori', label: 'Teori YOLO', view: TheoryView },
  { hash: '#training', label: 'Data & Training', view: TrainingView },
  { hash: '#hasil', label: 'Hasil Uji', view: ResultsView },
  { hash: '#arsitektur', label: 'Arsitektur', view: ArchitectureView },
  { hash: '#deteksi', label: 'Deteksi', view: DetectView },
  { hash: '#kamera', label: 'Kamera Langsung', view: CameraView },
]
const find = () => PAGES.find((p) => p.hash === location.hash) ?? PAGES[0]

const App = {
  components: { Icon, KeepAlive, SlideShow },
  setup() {
    const page = ref(find().hash)
    // Alamat #presentasi langsung membuka slide, misalnya dari tombol di situs UAS-Computer-Vision-S2.
    const DECK = '#presentasi'
    const showing = ref(location.hash === DECK)
    let opener = null
    const present = (e) => { opener = e.currentTarget; showing.value = true }
    const stop = () => {
      showing.value = false
      if (location.hash === DECK) history.replaceState(null, '', location.pathname + location.search + page.value)
      nextTick(() => opener?.focus())
    }
    const visit = (hash) => { if (location.hash === hash) scrollTo(0, 0); else location.hash = hash }
    addEventListener('hashchange', async () => {
      if (location.hash === DECK) { showing.value = true; return }
      page.value = find().hash
      await nextTick()
      scrollTo(0, 0)
    })
    // Kepala halaman menempel di atas saat di-scroll. Bagian nama ikut tergulung, jadi yang terkunci hanya
    // baris menu. --lift = jarak dari atas kepala halaman sampai menu, dihitung ulang setiap ukurannya berubah.
    const header = ref(null)
    let watcher = null
    onMounted(() => {
      const top = header.value, nav = top.querySelector('nav')
      const measure = () => top.style.setProperty('--lift', Math.max(0, nav.getBoundingClientRect().top - top.getBoundingClientRect().top - 8) + 'px')
      watcher = new ResizeObserver(measure)
      watcher.observe(top)
      measure()
    })
    onBeforeUnmount(() => watcher?.disconnect())
    return { PAGES, page, showing, present, stop, visit, header, views: Object.fromEntries(PAGES.map((p) => [p.hash, p.view])) }
  },
  template: `
    <header ref="header" class="top"><div class="wrap">
      <a class="brand" href="#home"><span><icon name="pick"/></span><b>Muhammad Al farisy - 251012000019 <em>(S-2 Magister Teknik Informatika Universitas Pamulang)</em><small>Deteksi APD · Area Pertambangan</small></b></a>
      <div class="top__end"><nav aria-label="Menu utama"><a v-for="p in PAGES" :key="p.hash" :href="p.hash" :aria-current="p.hash === page ? 'page' : null">{{ p.label }}</a></nav>
        <button type="button" class="btn btn--deck" @click="present" title="Buka slide presentasi layar penuh"><icon name="play"/>Presentasi</button></div>
    </div></header>
    <slide-show v-if="showing" @close="stop" @go="visit"/>
    <main class="wrap">
      <keep-alive><component :is="views[page]" :key="page"/></keep-alive>
      <footer><span>© 2026 Muhammad Al farisy · S-2 Magister Teknik Informatika Universitas Pamulang</span><span>Model berjalan di browser Anda. Hasil deteksi adalah alat bantu, bukan pengganti inspeksi K3 tambang oleh pengawas.</span></footer>
    </main>`,
}

createApp(App).mount('#app')
