from pathlib import Path
import inspect
import server
p = Path('server.py')
raw = p.read_text(encoding='utf-8', errors='replace')
src = inspect.getsource(server)
print('--- file tail ---')
print(raw[-400:])
print('--- imported src tail ---')
print(src[-400:])
print('--- file header ---')
print(raw[:400])
print('--- imported src header ---')
print(src[:400])
