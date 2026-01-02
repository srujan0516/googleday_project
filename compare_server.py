import hashlib
from pathlib import Path
p = Path('server.py')
raw = p.read_bytes()
print('file path:', p.resolve())
print('file bytes len:', len(raw))
print('file sha1:', hashlib.sha1(raw).hexdigest())

import importlib, inspect
import server
src = inspect.getsource(server).encode('utf-8')
print('imported module src len:', len(src))
print('imported module sha1:', hashlib.sha1(src).hexdigest())
print('module file:', server.__file__)
print('routes:', list(server.app.url_map.iter_rules()))
