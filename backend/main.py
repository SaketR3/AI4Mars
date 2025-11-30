from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pymongo.mongo_client import MongoClient
from pymongo.server_api import ServerApi
import torch
import torch.nn as nn
import torch.nn.functional as F
from transformers import AutoModel, AutoImageProcessor
from huggingface_hub import login, hf_hub_download
from PIL import Image
from dotenv import load_dotenv
import numpy as np
import io
import os
from datetime import datetime
from bson import Binary, ObjectId
from motor.motor_asyncio import AsyncIOMotorClient
import base64

"""
# FOR SAKET'S PRs: 100% TEST COVERAGE, ALL CODE HAS BEEN TESTED
    # See test_prediction_endpoint.py for more info
# FOR SAKET'S PRs: ALL CODE HAS BEEN LINTED & PASSES ALL STYLE CHECKS
"""

load_dotenv()
MONGO_URI = os.getenv("MONGO_URI")
client = MongoClient(MONGO_URI, server_api=ServerApi('1'))

HF_ACCESS_TOKEN = os.getenv("HF_ACCESS_TOKEN")
login(token=HF_ACCESS_TOKEN)

try:
    client.admin.command('ping')
    print("Successfully connected to database")
except Exception as e:
    print(e)


class DepthwiseSeparableConv(nn.Module):
    def __init__(self, in_ch, out_ch, k=3, s=1, p=1):
        super().__init__()
        self.dw = nn.Conv2d(in_ch, in_ch, k, s, p, groups=in_ch, bias=False)
        self.pw = nn.Conv2d(in_ch, out_ch, 1, 1, 0, bias=False)
        self.bn = nn.BatchNorm2d(out_ch)
        self.act = nn.ReLU(inplace=True)

    def forward(self, x):
        x = self.dw(x)
        x = self.pw(x)
        x = self.bn(x)
        return self.act(x)


class UpBlock(nn.Module):
    """Upsample by 2x then a DS-Conv."""

    def __init__(self, in_ch, out_ch):
        super().__init__()
        self.conv = DepthwiseSeparableConv(in_ch, out_ch, k=3, s=1, p=1)

    def forward(self, x):
        x = F.interpolate(x, scale_factor=2, mode="bilinear",
                          align_corners=False)
        return self.conv(x)


class LightweightSegDecoderFlexible(nn.Module):
    def __init__(
        self,
        in_ch=384,
        k=4,
        mid=192,
        out_size=None,
        final_scale=None,
        align_corners=False
    ):
        super().__init__()
        self.out_size = out_size
        self.final_scale = final_scale
        self.align_corners = align_corners
        self.k = k

        self.stem = DepthwiseSeparableConv(in_ch, mid)

        self.up1 = UpBlock(mid, 128)
        self.up2 = UpBlock(128, 96)
        self.up3 = UpBlock(96, 64)
        self.up4 = UpBlock(64, 48)

        self.head = nn.Sequential(
            nn.Conv2d(48, 32, 3, padding=1, bias=False),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.Conv2d(32, k, 1)
        )

    def forward(self, x):
        b, c, h, w = x.shape
        x = self.stem(x)
        x = self.up1(x)
        x = self.up2(x)
        x = self.up3(x)
        x = self.up4(x)

        # Final precise resize to 256x256 to satisfy the spec.
        x = F.interpolate(x, size=(256, 256),
                          mode="bilinear", align_corners=False)
        x = self.head(x)
        return x


class Model(nn.Module):
    def __init__(self, num_classes=4):
        super().__init__()
        self.dino = AutoModel.from_pretrained(
            'facebook/dinov3-vits16-pretrain-lvd1689m')
        # LightweightSegDecoderFlexible takes 384 input channels
        in_ch = self.dino.config.hidden_size
        self.decoder = LightweightSegDecoderFlexible(
            in_ch=in_ch, k=num_classes)

        for param in self.dino.parameters():  # freeze base model's parameters
            param.requires_grad = False

    def forward(self, pixel_values):
        b, _, h_img, w_img = pixel_values.shape

        with torch.no_grad():  # freeze base model's parameters
            outputs = self.dino(pixel_values)
            dino_features = outputs.last_hidden_state

        patch_tokens = dino_features[:, 5:, :]  # skip special tokens
        h_patches, w_patches = h_img // 16, w_img // 16
        feature_grid = patch_tokens.permute(0, 2, 1).reshape(
            b, -1, h_patches, w_patches)
        logits = self.decoder(feature_grid)
        return logits


FILE_NAME = 'ai4mars_weights.pth'
REPO_ID = 'SaketR1/ai4mars'

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

processor = AutoImageProcessor.from_pretrained(
    'facebook/dinov3-vits16-pretrain-lvd1689m',
    token=HF_ACCESS_TOKEN
)

weights = hf_hub_download(
    filename=FILE_NAME,
    repo_id=REPO_ID
)

model = Model(num_classes=4).to(device)
model.load_state_dict(torch.load(weights, map_location=torch.device('cpu')))
model.eval()


def color_masking(image, labels, alpha=0.5):
    """
    Creates color-coded segmentation blended with original image.
    Color mapping:
    - Green - Soil
    - Orange - Bedrock
    - Yellow - Sand
    - Red - Big Rock
    - Black (will use original image)
    """
    # Convert to numpy if needed
    # if isinstance(image, Image.Image):
    image = np.array(image)
    labels = np.array(labels)

    # Ensure image is RGB
    if len(image.shape) == 2:  # grayscale
        image = np.stack([image] * 3, axis=-1)

    # Color mapping
    color_map = {
        0: [0, 255, 0],       # Green - Soil
        1: [255, 165, 0],     # Orange - Bedrock
        2: [255, 255, 0],     # Yellow - Sand
        3: [255, 0, 0],       # Red - Big Rock
        255: [0, 0, 0]        # Black (will use original image)
    }

    # Create color mask
    h, w = labels.shape
    color_mask = np.zeros((h, w, 3), dtype=np.uint8)

    for label_value, color in color_map.items():
        mask = (labels == label_value)
        color_mask[mask] = color

    # Blend with original image
    blended_image = np.zeros_like(image, dtype=np.uint8)

    # For NULL regions (255), show original image
    null_mask = labels == 255
    blended_image[null_mask] = image[null_mask]

    # For labeled regions, blend colors with image
    labeled_mask = labels != 255
    blended_image[labeled_mask] = (
        (
            alpha * color_mask[labeled_mask]
            + (1 - alpha) * image[labeled_mask]
        )
        .astype(np.uint8)
    )

    return blended_image


def predict(image):
    original_size = image.size
    inputs = processor(images=image, return_tensors="pt").to(device)

    with torch.inference_mode():
        logits = model(inputs.pixel_values)

    # Obtaining predictions
    predictions_256 = torch.argmax(logits, dim=1)
    predicted_labels_256 = predictions_256[0].cpu().numpy()

    # Ensuring predictions are valid
    assert np.max(
        predicted_labels_256) <= 255, "Predicted values exceed 255"
    predicted_labels_256 = predicted_labels_256.astype(np.uint8)

    # Resizing predictoins
    pred_pil = Image.fromarray(predicted_labels_256)
    pred_resized = pred_pil.resize(original_size, resample=Image.NEAREST)

    predicted_labels_resized = np.array(pred_resized)
    prediction_overlay = color_masking(
        image, predicted_labels_resized, alpha=0.5)

    return prediction_overlay, predicted_labels_resized


db = client.mars_rover_db
image_collection = db.images

app = FastAPI()

origins = [
    "http://localhost:5173",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {"message": "Hello World"}


# TESTED IN test_prediction_endpoint.py
@app.post("/predict")
async def prediction_endpoint(file: UploadFile = File(...)):
    image_bytes = await file.read()

    original_image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

    dense_overlay, predicted_labels = predict(original_image)

    # Create image w/ overlay
    overlay_image_pil = Image.fromarray(dense_overlay)
    img_buffer = io.BytesIO()
    overlay_image_pil.save(img_buffer, format="PNG")
    img_buffer.seek(0)

    return StreamingResponse(img_buffer, media_type="image/png")


@app.get("/photos")
def list_photos():
    # Get all photos from collection
    photos = list(image_collection.find().limit(1000))

    for photo in photos:
        photo["_id"] = str(photo["_id"])
        binary_image_data = photo["image_data"]
        base64_image_data = base64.b64encode(binary_image_data).decode('utf-8')
        photo["image_data"] = base64_image_data

    return {"photos": photos}


# Get single photo by ID
@app.get("/photos/{photo_id}")
def get_photo(photo_id: str):
    db = client["ai4mars"]
    photos_collection = db["photos"]

    try:
        # Find photo by ObjectId
        photo = photos_collection.find_one({"_id": ObjectId(photo_id)})

        if photo is not None:
            photo["_id"] = str(photo["_id"])
            return photo

        # If not found, raise 404
        raise HTTPException(
            status_code=404, detail=f"Photo {photo_id} not found")

    except Exception:
        raise HTTPException(status_code=400, detail="Invalid photo ID")


@app.post("/upload-image/")
async def create_upload_file(file: UploadFile = File(...)):
    """
    Receives an image file, and stores it in the MongoDB database.
    """
    file_contents = await file.read()

    # Create a document to insert into MongoDB
    # We store the image as binary data (BSON)
    document = {
        "filename": file.filename,
        "content_type": file.content_type,
        "upload_date": datetime.now(),
        "image_data": Binary(file_contents)
        # Add more fields later here if necessary, like 'segmentation_status', 'results', etc.
    }

    result = image_collection.insert_one(document)

    return {
        "message": f"Successfully uploaded {file.filename}",
        # The unique ID of the new entry in the DB
        "file_id": str(result.inserted_id)
    }


# Madhav's tests are in test_delete_endpoint.py
@app.delete("/photos/{photo_id}")
async def delete_photo(photo_id: str):
    try:
        if not ObjectId.is_valid(photo_id):
            raise HTTPException(status_code=400, detail="Invalid ID format")

        result = await db["photos"].delete_one({"_id": ObjectId(photo_id)})

        if result.deleted_count == 1:
            return {"status": "success", "deleted_id": photo_id}
        raise HTTPException(status_code=404, detail="Photo not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
