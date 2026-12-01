import re
import nltk
from nltk.corpus import stopwords

# Download stopwords if not already available
nltk.download("stopwords")

stop_words = set(stopwords.words("english"))

def preprocess_text(text):
    if not isinstance(text, str):
        return ""

    # Convert to lowercase
    text = text.lower()

    # Remove URLs
    text = re.sub(r"http\S+|www\S+", "", text)

    # Remove special characters and numbers
    text = re.sub(r"[^a-z\s]", "", text)

    # Remove extra spaces
    text = re.sub(r"\s+", " ", text).strip()

    # Remove stopwords
    words = text.split()
    words = [word for word in words if word not in stop_words]

    return " ".join(words)


if __name__ == "__main__":
    sample = "Breaking News! Technology is changing the world rapidly."
    print("Original:", sample)
    print("Processed:", preprocess_text(sample))