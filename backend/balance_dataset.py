import pandas as pd

# Load the cleaned dataset
df = pd.read_csv("data/cleaned_news.csv")

# Find the smallest category size
min_count = df["category"].value_counts().min()

# Balance all categories
balanced_df = df.groupby("category").sample(
    n=min_count,
    random_state=42
)

# Shuffle the dataset
balanced_df = balanced_df.sample(
    frac=1,
    random_state=42
).reset_index(drop=True)

# Save the balanced dataset
balanced_df.to_csv("data/balanced_news.csv", index=False)

print("Dataset balanced successfully!")
print("Total articles:", len(balanced_df))
print("\nCategory distribution:")
print(balanced_df["category"].value_counts())