import linecache, server
fname = server.__file__
lines_cache = linecache.getlines(fname)
print('len linecache:', len(lines_cache))
print('last 40 cached lines:')
print(''.join(lines_cache[-60:]))

with open(fname, 'r', encoding='utf-8', errors='replace') as f:
    data = f.read().splitlines(True)
print('len file lines:', len(data))
print('last 60 file lines:')
print(''.join(data[-60:]))
