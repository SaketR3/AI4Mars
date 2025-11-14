import io
import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

from main import app

client = TestClient(app)


def test_prediction_endpoint(mocker):
    # Create mock data
    fake_overlay_array = np.uint8(np.random.rand(100, 100, 3) * 255)
    fake_labels = ["test_label_1", "test_label_2"]

    mocker.patch("main.predict", return_value=(
        fake_overlay_array, fake_labels))

    img_buffer = io.BytesIO()
    dummy_image = Image.new('RGB', (10, 10))
    dummy_image.save(img_buffer, format='PNG')
    img_buffer.seek(0)

    response = client.post(
        "/predict",
        files={"file": ("dummy_test_image.png", img_buffer, "image/png")}
    )

    # Tests
    assert response.status_code == 200  # passed
    assert response.headers["content-type"] == "image/png"  # passed

    try:
        response_image_data = response.content
        returned_image = Image.open(io.BytesIO(response_image_data))

        assert returned_image.format == "PNG"  # passed
        assert returned_image.size == (100, 100)  # passed

    except Exception as e:
        pytest.fail(f"The returned response was not a valid PNG image: {e}")

    # ALL TESTS PASS
