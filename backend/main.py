from fastapi import FastAPI
from pymongo.mongo_client import MongoClient
from pymongo.server_api import ServerApi
from dotenv import load_dotenv
import os

load_dotenv()
MONGO_URI = os.getenv("MONGO_URI")
client = MongoClient(MONGO_URI, server_api=ServerApi('1'))


try:
    client.admin.command('ping')
    print("Successfully connected to database")
except Exception as e:
    print(e)

app = FastAPI()


@app.get("/")
async def root():
    return {"message": "Hello World"}
