import server
import inspect
print('server file:', server.__file__)
source = inspect.getsource(server)
print('--- MODULE SOURCE START ---')
print(source)
print('--- MODULE SOURCE END ---')
print('call_ended in server:', 'call_ended' in server.__dict__)
print('routes:', list(server.app.url_map.iter_rules()))
