from pathlib import Path
import json,hashlib
names=['scan.js','engine.js','filters.js','auto.js','painel.js','painel.html','worker.js','manifest.json']
files={n:Path('radar',n).read_text() for n in names}
hashes={n:hashlib.sha256(t.encode()).hexdigest() for n,t in files.items()}
Path('general-rato').mkdir(exist_ok=True)
Path('general-rato/release.json').write_text(json.dumps(dict(Version=json.loads(files['manifest.json'])['version'],Files=files,Hashes=hashes),ensure_ascii=False))
Path('site/extension.json').write_bytes(Path('general-rato/release.json').read_bytes())
