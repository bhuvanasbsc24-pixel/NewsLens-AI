import joblib
import os
from preprocess_text import preprocess_text

# Locate the project root directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(BASE_DIR, "models")

# Load trained models
headline_model = joblib.load(os.path.join(MODEL_DIR, "headline_model.pkl"))
combined_model = joblib.load(os.path.join(MODEL_DIR, "combined_model.pkl"))


def predict_news(headline, description=""):
    headline = preprocess_text(headline)

    if description.strip():
        description = preprocess_text(description)
        text = headline + " " + description

        model = combined_model
    else:
        text = headline
        model = headline_model

    prediction = model.predict([text])[0]
    probabilities = model.predict_proba([text])[0]

    confidence = max(probabilities) * 100

    # Convert probabilities into category-wise percentages
    category_probabilities = {
        str(category): round(float(probability) * 100, 2)
        for category, probability in zip(model.classes_, probabilities)
    }

    return {
        "category": str(prediction),
        "confidence": round(float(confidence), 2),
        "probabilities": category_probabilities
    }
def compare_models(headline, description=""):
    headline_text = preprocess_text(headline)
    description_text = preprocess_text(description) if description.strip() else ""

    # Headline-only model
    headline_prediction = headline_model.predict([headline_text])[0]
    headline_probabilities = headline_model.predict_proba([headline_text])[0]

    headline_result = {
        "category": str(headline_prediction),
        "confidence": round(float(max(headline_probabilities)) * 100, 2),
        "probabilities": {
            str(category): round(float(probability) * 100, 2)
            for category, probability in zip(
                headline_model.classes_, headline_probabilities
            )
        }
    }

    # Combined model
    combined_text = headline_text + " " + description_text

    combined_prediction = combined_model.predict([combined_text])[0]
    combined_probabilities = combined_model.predict_proba([combined_text])[0]

    combined_result = {
        "category": str(combined_prediction),
        "confidence": round(float(max(combined_probabilities)) * 100, 2),
        "probabilities": {
            str(category): round(float(probability) * 100, 2)
            for category, probability in zip(
                combined_model.classes_, combined_probabilities
            )
        }
    }

    return {
        "headline_model": headline_result,
        "combined_model": combined_result,
        "agreement": str(headline_prediction) == str(combined_prediction)
    }