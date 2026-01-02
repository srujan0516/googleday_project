import server
print('call_ended in server:', 'call_ended' in server.__dict__)
print('call_ended obj:', getattr(server, 'call_ended', None))
print('routes:', list(server.app.url_map.iter_rules()))
