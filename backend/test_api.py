import urllib.request
import json
import urllib.error

data = json.dumps({'username': 'testuser', 'email': 't@t.com', 'password': 'p'}).encode('utf-8')
req = urllib.request.Request('http://localhost:8000/api/auth/register', data=data, headers={'Content-Type': 'application/json'})

try:
    response = urllib.request.urlopen(req)
    print(response.read())
except urllib.error.HTTPError as e:
    print(f"Error {e.code}:")
    print(e.read().decode())
