import requests

BASE_URL = "http://127.0.0.1:8000"


def test_delete_photo(photo_id):
    url = f"{BASE_URL}/photos/{photo_id}"
    response = requests.delete(url)

    print("Status Code:", response.status_code)
    print("Response:", response.json())


test_delete_photo("671fd019e3b264ed6b77b24a")
