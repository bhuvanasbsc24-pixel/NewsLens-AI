import pandas as pd
from preprocess_text import preprocess_text

# Load balanced dataset
df = pd.read_csv("data/balanced_news.csv")

print("Applying text preprocessing...")

# Preprocess headlines
df["clean_headline"] = df["headline"].apply(preprocess_text)

# Preprocess descriptions
df["clean_description"] = df["short_description"].apply(preprocess_text)

# Combine headline and description
df["combined_text"] = df["clean_headline"] + " " + df["clean_description"]

# Save processed dataset
df.to_csv("data/processed_news.csv", index=False)

print("Preprocessing completed successfully!")
print("Total articles:", len(df))

print("\nSample processed headline:")
print(df["clean_headline"].iloc[0])

print("\nSample combined text:")
print(df["combined_text"].iloc[0])