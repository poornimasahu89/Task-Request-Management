from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from database import collection
from models import Task, UpdateTask
from bson import ObjectId
from datetime import datetime

app = FastAPI(title="Task & Request Management API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

def fix_id(task):
    task["id"] = str(task["_id"])
    del task["_id"]
    return task

@app.get("/")
async def root():
    return {"message": "Task & Request Management API is running!"}

@app.post("/api/v1/requests", status_code=201)
async def create_request(task: Task):
    new_task = task.model_dump()
    new_task["created_at"] = datetime.utcnow()
    result = await collection.insert_one(new_task)
    created = await collection.find_one({"_id": result.inserted_id})
    return fix_id(created)

@app.get("/api/v1/requests")
async def get_requests():
    tasks = []
    async for task in collection.find().sort("_id", -1):
        tasks.append(fix_id(task))
    return tasks

@app.put("/api/v1/requests/{task_id}")
async def update_request(task_id: str, update: UpdateTask):
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid ID")

    fields = {k: v for k, v in update.model_dump().items() if v is not None}
    if not fields:
        raise HTTPException(status_code=400, detail="Nothing to update")

    result = await collection.update_one(
        {"_id": ObjectId(task_id)},
        {"$set": fields}
    )

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")

    updated = await collection.find_one({"_id": ObjectId(task_id)})
    return fix_id(updated)

@app.delete("/api/v1/requests/{task_id}")
async def delete_request(task_id: str):
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid ID")

    result = await collection.delete_one({"_id": ObjectId(task_id)})

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")

    return {"message": "Task deleted successfully"}