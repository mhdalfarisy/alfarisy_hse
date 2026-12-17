"""Jalankan sebelum commit: python perbarui_versi.py

GitHub Pages menyuruh browser menyimpan file selama 10 menit. Nomor versi (?v=...) di index.html
membuat browser langsung mengambil js dan css yang baru setiap kali isinya berubah.
"""
import hashlib
import json
import re
from pathlib import Path

root = Path(__file__).parent
modules = sorted((root / 'js').glob('*.js'))
digest = hashlib.sha256()
for path in [*modules, root / 'css/style.css']:
    digest.update(path.read_bytes().replace(b'\r\n', b'\n'))
version = digest.hexdigest()[:10]

imports = {f'./js/{p.name}': f'./js/{p.name}?v={version}' for p in modules if p.name != 'yolo-worker.js'}
block = '<script type="importmap">' + json.dumps({'imports': imports}) + '</script>'

index = root / 'index.html'
html = index.read_text(encoding='utf-8')
html = re.sub(r'<script type="importmap">.*?</script>', lambda _: block, html, flags=re.S)
html = re.sub(r'(css/style\.css|src="js/app\.js)(\?v=\w+)?"', rf'\1?v={version}"', html)
index.write_text(html, encoding='utf-8', newline='\n')
print('versi', version)
