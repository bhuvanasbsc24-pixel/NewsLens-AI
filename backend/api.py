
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