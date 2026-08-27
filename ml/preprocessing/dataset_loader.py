"""
Shared dataset loader used by all training scripts.
Reads train.csv / validation.csv / test.csv produced by prepare_datasets.py.
"""

import pandas as pd
from pathlib import Path
from PIL import Image
from torch.utils.data import Dataset


class CSVImageDataset(Dataset):
    def __init__(self, csv_path: str, class_to_idx: dict = None, transform=None):
        self.df = pd.read_csv(csv_path)
        self.transform = transform

        if class_to_idx is None:
            classes = sorted(self.df["label"].unique())
            self.class_to_idx = {c: i for i, c in enumerate(classes)}
        else:
            self.class_to_idx = class_to_idx

        self.idx_to_class = {v: k for k, v in self.class_to_idx.items()}
        self.classes = list(self.class_to_idx.keys())

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        img = Image.open(row["path"]).convert("RGB")
        if self.transform:
            img = self.transform(img)
        label = self.class_to_idx[row["label"]]
        return img, label
