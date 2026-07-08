from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import os

load_dotenv()

MONGO_URL = os.getenv("MONGO_URL")

if not MONGO_URL:
    raise ValueError("MONGO_URL not found in .env")

client = AsyncIOMotorClient(MONGO_URL)

db = client["taskdb"]
collection = db["requests"]

print("MongoDB Connected Successfully!")