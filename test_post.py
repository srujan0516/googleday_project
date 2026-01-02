from server import app

with app.test_client() as client:
    response = client.post('/gather', data={
        'CallSid': 'CA_TEST12345',
        'From': '+15551234567',
        'SpeechResult': 'I goed to school yesterday'
    })
    print('Status:', response.status_code)
    print(response.data.decode())
