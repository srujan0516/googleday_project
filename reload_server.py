import importlib, inspect, server
print('Before reload routes:', list(server.app.url_map.iter_rules()))
server = importlib.reload(server)
print('After reload routes:', list(server.app.url_map.iter_rules()))
print('Source length after reload:', len(inspect.getsource(server)))
