import urllib.request
import json
import urllib.error

# First we need to login to get token
login_data = urllib.parse.urlencode({'username': 'testuser', 'password': 'p'}).encode('utf-8')
login_req = urllib.request.Request('http://localhost:8000/api/auth/login', data=login_data, headers={'Content-Type': 'application/x-www-form-urlencoded'})

try:
    login_res = urllib.request.urlopen(login_req)
    token_data = json.loads(login_res.read())
    token = token_data['access_token']
except Exception as e:
    print(f"Login failed: {e}")
    exit(1)

# Run collision analysis
req = urllib.request.Request('http://localhost:8000/api/collision-analysis/run', 
    data=json.dumps({"dataset": "dataset_100_4.csv"}).encode('utf-8'), 
    headers={
        'Content-Type': 'application/json',
        'Authorization': f'Bearer {token}'
    }
)

try:
    response = urllib.request.urlopen(req)
    data = json.loads(response.read())
    print("Run response keys:", data.keys())
    print("Run response:", data)
except urllib.error.HTTPError as e:
    print(f"Error {e.code}:")
    print(e.read().decode())
except Exception as e:
    print(f"Error: {e}")
