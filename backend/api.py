from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from predict import predict_news, compare_models

from history import (
    initialize_database,
    save_classification,
    get_history,
    delete_history_item,
    clear_history
)

# Model evaluation imports
from pathlib import Path
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report
)

app = FastAPI(title="NewsLens NLP API")

# =========================================================
# CORS CONFIGURATION
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://news-lens-ai-delta.vercel.app",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database
initialize_database()


class NewsInput(BaseModel):
    headline: str
    description: str = ""


# =========================================================
# HOME
# =========================================================

@app.get("/")
def home():
    return {"message": "NewsLens AI Backend is running!"}


# =========================================================
# CLASSIFICATION
# =========================================================

@app.post("/predict")
def classify_news(news: NewsInput):

    result = predict_news(news.headline, news.description)

    mode = "combined" if news.description.strip() else "headline"

    save_classification(
        headline=news.headline,
        description=news.description,
        mode=mode,
        category=result["category"],
        confidence=result["confidence"]
    )

    return result


# =========================================================
# MODEL COMPARISON
# =========================================================

@app.post("/compare")
def compare_news(news: NewsInput):

    if not news.headline.strip():
        return {"error": "Headline is required"}

    result = compare_models(news.headline, news.description)

    return result


# =========================================================
# HISTORY
# =========================================================

@app.get("/history")
def fetch_history():

    return get_history()


@app.delete("/history/{record_id}")
def remove_history_item(record_id: int):

    delete_history_item(record_id)

    return {"message": "History item deleted successfully"}


@app.delete("/history")
def remove_all_history():

    clear_history()

    return {"message": "Classification history cleared successfully"}


# =========================================================
# ANALYTICS
# =========================================================

@app.get("/analytics")

def fetch_analytics():

    records = get_history()

    total = len(records)

    categories = {
        "POLITICS": 0,
        "BUSINESS": 0,
        "SPORTS": 0,
        "TECH": 0
    }

    modes = {
        "headline": 0,
        "combined": 0
    }

    total_confidence = 0

    for record in records:

        category = record["category"].upper()

        if category in categories:
            categories[category] += 1

        mode = record["mode"].lower()

        if mode in modes:
            modes[mode] += 1

        total_confidence += record["confidence"]

    average_confidence = (
        round(total_confidence / total, 2)
        if total > 0 else 0
    )

    return {
        "total_articles": total,
        "categories": categories,
        "modes": modes,
        "average_confidence": average_confidence
    }


# =========================================================
# ACTUAL MODEL PERFORMANCE EVALUATION
# =========================================================

@app.get("/model-performance")

def model_performance():

    BASE_DIR = Path(__file__).resolve().parent
    PROJECT_DIR = BASE_DIR.parent

    # -----------------------------------------------------
    # FIND DATASET
    # -----------------------------------------------------

    dataset_candidates = [
        PROJECT_DIR / "data" / "processed_news.csv",
        BASE_DIR / "data" / "processed_news.csv"
    ]

    DATA_PATH = next(
        (path for path in dataset_candidates if path.exists()),
        None
    )

    if DATA_PATH is None:

        raise HTTPException(
            status_code=404,
            detail={
                "error": "Processed dataset not found",
                "searched_paths": [
                    str(path) for path in dataset_candidates
                ]
            }
        )

    # -----------------------------------------------------
    # FIND HEADLINE MODEL
    # -----------------------------------------------------

    headline_model_candidates = [
        BASE_DIR / "models" / "headline_model.pkl",
        PROJECT_DIR / "models" / "headline_model.pkl"
    ]

    HEADLINE_MODEL_PATH = next(
        (
            path for path in headline_model_candidates
            if path.exists()
        ),
        None
    )

    if HEADLINE_MODEL_PATH is None:

        raise HTTPException(
            status_code=404,
            detail={
                "error": "Headline model not found",
                "searched_paths": [
                    str(path)
                    for path in headline_model_candidates
                ]
            }
        )

    # -----------------------------------------------------
    # FIND COMBINED MODEL
    # -----------------------------------------------------

    combined_model_candidates = [
        BASE_DIR / "models" / "combined_model.pkl",
        PROJECT_DIR / "models" / "combined_model.pkl"
    ]

    COMBINED_MODEL_PATH = next(
        (
            path for path in combined_model_candidates
            if path.exists()
        ),
        None
    )

    if COMBINED_MODEL_PATH is None:

        raise HTTPException(
            status_code=404,
            detail={
                "error": "Combined model not found",
                "searched_paths": [
                    str(path)
                    for path in combined_model_candidates
                ]
            }
        )

    # -----------------------------------------------------
    # LOAD DATASET
    # -----------------------------------------------------

    df = pd.read_csv(DATA_PATH)

    required_columns = [
        "clean_headline",
        "clean_description",
        "category"
    ]

    for column in required_columns:

        if column not in df.columns:

            raise HTTPException(
                status_code=400,
                detail=f"Dataset is missing column: {column}"
            )

    df["clean_headline"] = (
        df["clean_headline"].fillna("").astype(str)
    )

    df["clean_description"] = (
        df["clean_description"].fillna("").astype(str)
    )

    df["category"] = (
        df["category"].astype(str).str.upper()
    )

    y = df["category"]

    # -----------------------------------------------------
    # PREPARE INPUTS
    # -----------------------------------------------------

    X_headline = df["clean_headline"]

    X_combined = (
        df["clean_headline"]
        + " "
        + df["clean_description"]
    )

    # -----------------------------------------------------
    # RECREATE TEST SPLIT
    # -----------------------------------------------------

    X_headline_train, X_headline_test, y_train, y_test = (
        train_test_split(
            X_headline,
            y,
            test_size=0.2,
            random_state=42,
            stratify=y
        )
    )

    X_combined_train, X_combined_test, y_train_combined, y_test_combined = (
        train_test_split(
            X_combined,
            y,
            test_size=0.2,
            random_state=42,
            stratify=y
        )
    )

    # -----------------------------------------------------
    # LOAD MODELS
    # -----------------------------------------------------

    try:

        headline_model = joblib.load(
            HEADLINE_MODEL_PATH
        )

        combined_model = joblib.load(
            COMBINED_MODEL_PATH
        )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Error loading models: {str(e)}"
        )

    # -----------------------------------------------------
    # PREDICTIONS
    # -----------------------------------------------------

    try:

        headline_predictions = headline_model.predict(
            X_headline_test
        )

        combined_predictions = combined_model.predict(
            X_combined_test
        )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Error generating evaluation predictions: {str(e)}"
        )

    # -----------------------------------------------------
    # CATEGORY ORDER
    # -----------------------------------------------------

    categories = [
        "BUSINESS",
        "POLITICS",
        "SPORTS",
        "TECH"
    ]

    # -----------------------------------------------------
    # EVALUATION FUNCTION
    # -----------------------------------------------------

    def evaluate_model(y_true, y_pred):

        cm = confusion_matrix(
            y_true,
            y_pred,
            labels=categories
        )

        report = classification_report(
            y_true,
            y_pred,
            labels=categories,
            output_dict=True,
            zero_division=0
        )

        per_category = {}

        for category in categories:

            per_category[category] = {

                "precision": round(
                    report[category]["precision"] * 100,
                    2
                ),

                "recall": round(
                    report[category]["recall"] * 100,
                    2
                ),

                "f1_score": round(
                    report[category]["f1-score"] * 100,
                    2
                ),

                "support": int(
                    report[category]["support"]
                )
            }

        return {

            "accuracy": round(
                accuracy_score(y_true, y_pred) * 100,
                2
            ),

            "precision_macro": round(
                precision_score(
                    y_true,
                    y_pred,
                    average="macro",
                    zero_division=0
                ) * 100,
                2
            ),

            "recall_macro": round(
                recall_score(
                    y_true,
                    y_pred,
                    average="macro",
                    zero_division=0
                ) * 100,
                2
            ),

            "f1_macro": round(
                f1_score(
                    y_true,
                    y_pred,
                    average="macro",
                    zero_division=0
                ) * 100,
                2
            ),

            "precision_weighted": round(
                precision_score(
                    y_true,
                    y_pred,
                    average="weighted",
                    zero_division=0
                ) * 100,
                2
            ),

            "recall_weighted": round(
                recall_score(
                    y_true,
                    y_pred,
                    average="weighted",
                    zero_division=0
                ) * 100,
                2
            ),

            "f1_weighted": round(
                f1_score(
                    y_true,
                    y_pred,
                    average="weighted",
                    zero_division=0
                ) * 100,
                2
            ),

            "confusion_matrix": cm.tolist(),

            "categories": categories,

            "per_category": per_category
        }

    # -----------------------------------------------------
    # EVALUATE BOTH MODELS
    # -----------------------------------------------------

    headline_evaluation = evaluate_model(
        y_test,
        headline_predictions
    )

    combined_evaluation = evaluate_model(
        y_test_combined,
        combined_predictions
    )

    # -----------------------------------------------------
    # RETURN RESULTS
    # -----------------------------------------------------

    return {

        "dataset_size": len(df),

        "test_size": len(y_test),

        "categories": categories,

        "headline_model": headline_evaluation,

        "combined_model": combined_evaluation,

        "dataset_path": str(DATA_PATH),

        "headline_model_path": str(HEADLINE_MODEL_PATH),

        "combined_model_path": str(COMBINED_MODEL_PATH)
    }