import inspect
import server
print('--- imported module source ---')
print(inspect.getsource(server))
print('--- end ---')
print('routes:', list(server.app.url_map.iter_rules()))
