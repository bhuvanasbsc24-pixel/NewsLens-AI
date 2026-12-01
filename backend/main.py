from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from predict import predict_news

app = FastAPI(title="NewsLens AI")

# Allow the React frontend to communicate with the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class NewsRequest(BaseModel):
    headline: str
    description: str = ""

@app.get("/")
def home():
    return {"message": "NewsLens AI Backend is running!"}

@app.post("/predict")
def classify_news(request: NewsRequest):
    result = predict_news(request.headline, request.description)
    return result   