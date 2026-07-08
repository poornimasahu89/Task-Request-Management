# Task Management API

A CRUD API built with FastAPI and MongoDB Atlas.

## Features

- Create Task
- Get All Tasks
- Update Task
- Delete Task

## Technologies Used

- FastAPI
- MongoDB Atlas
- Motor
- Pydantic
- Uvicorn

## Setup Instructions

### Clone Repository

git clone https://github.com/poornimasahu89/API.git

cd API

### Create Virtual Environment

python -m venv venv

### Activate Virtual Environment

Windows:

venv\Scripts\activate

### Install Dependencies

pip install -r requirements.txt

### Create .env File

Create a file named .env in the project root.

Add:

MONGO_URL=your_mongodb_connection_string

### Run Project

uvicorn main:app --reload

### Open Swagger Documentation

http://127.0.0.1:8000/docs

## API Endpoints

GET /

POST /test-db

POST /tasks

GET /tasks

PUT /tasks/{task_id}

DELETE /tasks/{task_id}