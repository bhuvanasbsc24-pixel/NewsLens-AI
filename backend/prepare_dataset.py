import pandas as pd

# Load the dataset
dataset_path = "data/News_Category_Dataset_v3.json"
df = pd.read_json(dataset_path, lines=True)

# Select only the 4 categories we want
selected_categories = ["POLITICS", "SPORTS", "BUSINESS", "TECH"]

df = df[df["category"].isin(selected_categories)]

# Keep only the required columns
df = df[["headline", "short_description", "category"]]

# Remove empty values
df = df.dropna()

# Save the cleaned dataset
df.to_csv("data/cleaned_news.csv", index=False)

print("Dataset cleaned successfully!")
print("Total articles:", len(df))
print("\nCategory distribution:")
print(df["category"].value_counts())