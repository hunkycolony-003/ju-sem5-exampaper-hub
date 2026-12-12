"""Run after adding papers, figures or other offline dependencies."""
import json
from pathlib import Path

root = Path(__file__).parent
files = ['./', 'index.html', 'progress.js', 'study.js', 'topic-names.js',
         'study.css', 'offline.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png',
         'icon-512.png', 'data/index.json', 'data/questions.json', 'data/topic-groups.json']
index = json.loads((root/'data/index.json').read_text())
files.extend(p['path'] for s in index['subjects'] for p in s['papers'])
for folder in ['vendor','data/assets']:
    files.extend(sorted(str(f.relative_to(root)) for f in (root/folder).rglob('*')
                        if f.suffix in {'.js','.css','.woff2','.jpg','.png','.svg','.webp'}))
(root/'offline-files.json').write_text(json.dumps(files, indent=2)+'\n')
