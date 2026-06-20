import urllib.request
import urllib.parse
import json
import urllib.error

data = urllib.parse.urlencode({'username': 'testuser', 'password': 'p'}).encode('utf-8')
req = urllib.request.Request('http://localhost:8000/api/auth/login', data=data, headers={'Content-Type': 'application/x-www-form-urlencoded'})

try:
    response = urllib.request.urlopen(req)
    print(response.read())
except urllib.error.HTTPError as e:
    print(f"Error {e.code}:")
    print(e.read().decode())
