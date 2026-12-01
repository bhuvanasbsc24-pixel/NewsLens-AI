import pandas as pd

dataset_path = "data/News_Category_Dataset_v3.json"

df = pd.read_json(dataset_path, lines=True)

print("Dataset loaded successfully!")
print("\nTotal articles:", len(df))

print("\nColumns:")
print(df.columns.tolist())

print("\nCategory distribution:")
print(df["category"].value_counts())

print("\nTotal categories:", df["category"].nunique())