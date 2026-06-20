from fastapi.testclient import TestClient
from main import app
import traceback

client = TestClient(app)
try:
    response = client.post("/api/auth/register", json={"username": "test", "email": "test@test.com", "password": "pass"})
    print(response.status_code)
    print(response.json())
except Exception as e:
    traceback.print_exc()
