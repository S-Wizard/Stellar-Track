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

# Generate dataset
req = urllib.request.Request('http://localhost:8000/api/dataset/generate', 
    data=json.dumps({"size": 100}).encode('utf-8'), 
    headers={
        'Content-Type': 'application/json',
        'Authorization': f'Bearer {token}'
    }
)

try:
    response = urllib.request.urlopen(req)
    data = json.loads(response.read())
    print("Generate response keys:", data.keys())
    print("Generate response:", data)
    
    # Load dataset
    load_req = urllib.request.Request(f"http://localhost:8000/api/dataset/load/{data['filename']}",
        headers={'Authorization': f'Bearer {token}'}
    )
    load_res = urllib.request.urlopen(load_req)
    load_data = json.loads(load_res.read())
    print("Load response type:", type(load_data))
    if isinstance(load_data, list) and len(load_data) > 0:
        print("First item:", load_data[0])
    elif isinstance(load_data, dict):
        print("Load response keys:", load_data.keys())
        print("Load response:", load_data)
        
except urllib.error.HTTPError as e:
    print(f"Error {e.code}:")
    print(e.read().decode())
except Exception as e:
    print(f"Error: {e}")
