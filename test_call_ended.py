from server import app

print('Available routes:', list(app.url_map.iter_rules()))

with app.test_client() as client:
    response = client.post('/call-ended', data={
        'CallSid': 'CA_TEST12345',
        'From': '+15551234567',
        'CallStatus': 'completed'
    })
    print('Status:', response.status_code)
    print(response.data.decode())
