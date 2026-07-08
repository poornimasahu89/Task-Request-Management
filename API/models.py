from pydantic import BaseModel
from typing import Optional

class Task(BaseModel):
    title: str
    description: str
    is_completed: bool = False

class UpdateTask(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    is_completed: Optional[bool] = None