import requests
import json

BASE_URL = "http://127.0.0.1:5000"

def test_auth():
    print("Testing Registration...")
    reg_data = {
        "username": "testuser",
        "email": "test@example.com",
        "password": "password123"
    }
    response = requests.post(f"{BASE_URL}/register", json=reg_data)
    print(f"Status: {response.status_code}, Body: {response.json()}")

    print("\nTesting Login...")
    login_data = {
        "email": "test@example.com",
        "password": "password123"
    }
    response = requests.post(f"{BASE_URL}/login", json=login_data)
    print(f"Status: {response.status_code}, Body: {response.json()}")
    
    user_id = None
    if response.status_code == 200:
        user_id = response.json().get("user", {}).get("id")
    
    return user_id

def test_feedback():
    print("\nTesting Feedback...")
    feedback_data = {
        "email": "test@example.com",
        "name": "Test User",
        "message": "This is a test feedback message."
    }
    response = requests.post(f"{BASE_URL}/feedback", json=feedback_data)
    print(f"Status: {response.status_code}, Body: {response.json()}")

def test_report(user_id):
    if not user_id:
        print("\nSkipping report test: no user_id available")
        return
    
    print("\nTesting Report Saving...")
    report_data = {
        "user_id": user_id,
        "filename": "test_report.pdf",
        "summary_data": {"test": "data"}
    }
    response = requests.post(f"{BASE_URL}/reports", json=report_data)
    print(f"Status: {response.status_code}, Body: {response.json()}")

if __name__ == "__main__":
    try:
        uid = test_auth()
        test_feedback()
        test_report(uid)
    except Exception as e:
        print(f"Error during verification: {e}")
