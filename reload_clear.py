import importlib, inspect, server, linecache
linecache.clearcache()
importlib.invalidate_caches()
server = importlib.reload(server)
print('After clear reload routes:', list(server.app.url_map.iter_rules()))
print('Source len:', len(inspect.getsource(server)))
