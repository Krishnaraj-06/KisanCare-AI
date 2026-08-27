"""
Dataset preparation for PlantVillage and PlantDoc.
Downloads, verifies integrity, removes corrupted images,
creates stratified train/val/test splits, saves statistics.

Usage:
    python ml/datasets/prepare_datasets.py --dataset plantvillage
    python ml/datasets/prepare_datasets.py --dataset plantdoc
    python ml/datasets/prepare_datasets.py --dataset both
"""

import os
import sys
import json
import hashlib
import argparse
import shutil
from pathlib import Path
from collections import Counter

import numpy as np
import pandas as pd
from PIL import Image
from sklearn.model_selection import train_test_split
from tqdm import tqdm
import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

SEED = CFG["seed"]
TRAIN_SPLIT = CFG["data"]["train_split"]
VAL_SPLIT = CFG["data"]["val_split"]
TEST_SPLIT = CFG["data"]["test_split"]


# ── helpers ──────────────────────────────────────────────────────────────────

def is_valid_image(path: Path) -> bool:
    try:
        with Image.open(path) as img:
            img.verify()
        return True
    except Exception:
        return False


def file_hash(path: Path) -> str:
    h = hashlib.md5()
    with open(path, "rb") as f:
        h.update(f.read())
    return h.hexdigest()


def collect_images(root: Path):
    """Return list of (path, label) for all images under root/class_name/."""
    records = []
    for class_dir in sorted(root.iterdir()):
        if not class_dir.is_dir():
            continue
        for img_path in class_dir.rglob("*"):
            if img_path.suffix.lower() in {".jpg", ".jpeg", ".png", ".bmp"}:
                records.append({"path": str(img_path), "label": class_dir.name})
    return records


def remove_corrupted(records):
    clean = []
    removed = 0
    for r in tqdm(records, desc="Checking images"):
        if is_valid_image(Path(r["path"])):
            clean.append(r)
        else:
            removed += 1
    print(f"  Removed {removed} corrupted images.")
    return clean


def remove_duplicates(records):
    seen_hashes = {}
    clean = []
    dupes = 0
    for r in tqdm(records, desc="Deduplicating"):
        h = file_hash(Path(r["path"]))
        if h not in seen_hashes:
            seen_hashes[h] = r["path"]
            clean.append(r)
        else:
            dupes += 1
    print(f"  Removed {dupes} duplicate images.")
    return clean


def make_splits(records, out_dir: Path, dataset_name: str):
    df = pd.DataFrame(records)
    labels = df["label"].tolist()

    # stratified split: train / (val+test)
    train_df, temp_df = train_test_split(
        df, test_size=(VAL_SPLIT + TEST_SPLIT),
        stratify=labels, random_state=SEED
    )
    val_ratio_of_temp = VAL_SPLIT / (VAL_SPLIT + TEST_SPLIT)
    val_df, test_df = train_test_split(
        temp_df, test_size=(1 - val_ratio_of_temp),
        stratify=temp_df["label"].tolist(), random_state=SEED
    )

    train_df.to_csv(out_dir / "train.csv", index=False)
    val_df.to_csv(out_dir / "validation.csv", index=False)
    test_df.to_csv(out_dir / "test.csv", index=False)

    print(f"  Train: {len(train_df)} | Val: {len(val_df)} | Test: {len(test_df)}")
    return train_df, val_df, test_df


def save_statistics(records, out_dir: Path, dataset_name: str):
    df = pd.DataFrame(records)
    class_counts = Counter(df["label"])

    stats = {
        "dataset": dataset_name,
        "total_images": len(df),
        "num_classes": len(class_counts),
        "classes": dict(sorted(class_counts.items())),
        "min_class_count": min(class_counts.values()),
        "max_class_count": max(class_counts.values()),
        "mean_class_count": float(np.mean(list(class_counts.values()))),
    }

    with open(out_dir / "dataset_statistics.json", "w") as f:
        json.dump(stats, f, indent=2)

    pd.DataFrame(
        sorted(class_counts.items(), key=lambda x: -x[1]),
        columns=["class", "count"]
    ).to_csv(out_dir / "class_distribution.csv", index=False)

    print(f"  Classes: {stats['num_classes']} | Total: {stats['total_images']}")


# ── dataset-specific setup ────────────────────────────────────────────────────

def setup_plantvillage():
    out_dir = ROOT / CFG["data"]["plantvillage_dir"]
    out_dir.mkdir(parents=True, exist_ok=True)

    print("\n=== PlantVillage Setup ===")
    print("PlantVillage is available on Kaggle:")
    print("  https://www.kaggle.com/datasets/abdallahalidev/plantvillage-dataset")
    print(f"\nExpected structure after download:")
    print(f"  {out_dir}/")
    print(f"    Apple___Apple_scab/")
    print(f"    Apple___Black_rot/")
    print(f"    ... (38 classes)")

    # Check if already downloaded
    class_dirs = [d for d in out_dir.iterdir() if d.is_dir()] if out_dir.exists() else []
    if not class_dirs:
        print("\n[!] Dataset not found. Please:")
        print("    1. Download from Kaggle link above")
        print(f"   2. Extract so that class folders are directly under: {out_dir}")
        print("    3. Re-run this script")
        return False

    print(f"\nFound {len(class_dirs)} class directories. Processing...")
    records = collect_images(out_dir)
    print(f"  Total images found: {len(records)}")

    records = remove_corrupted(records)
    records = remove_duplicates(records)

    save_statistics(records, out_dir, "plantvillage")
    make_splits(records, out_dir, "plantvillage")
    print("PlantVillage preparation complete.")
    return True


def setup_plantdoc():
    out_dir = ROOT / CFG["data"]["plantdoc_dir"]
    out_dir.mkdir(parents=True, exist_ok=True)

    print("\n=== PlantDoc Setup ===")
    print("PlantDoc is available on GitHub:")
    print("  https://github.com/pratikkayal/PlantDoc-Dataset")
    print(f"\nExpected structure after download:")
    print(f"  {out_dir}/")
    print(f"    test/  (class folders)")
    print(f"    train/ (class folders)")

    test_dir = out_dir / "test"
    train_dir = out_dir / "train"

    if not test_dir.exists() and not train_dir.exists():
        print("\n[!] Dataset not found. Please:")
        print("    1. Clone: git clone https://github.com/pratikkayal/PlantDoc-Dataset")
        print(f"   2. Copy test/ and train/ folders to: {out_dir}")
        print("    3. Re-run this script")
        return False

    records = []
    for split_dir in [train_dir, test_dir]:
        if split_dir.exists():
            records.extend(collect_images(split_dir))

    print(f"  Total images found: {len(records)}")
    records = remove_corrupted(records)
    save_statistics(records, out_dir, "plantdoc")

    # PlantDoc already has train/test — we use test as-is for cross-domain eval
    df = pd.DataFrame(records)
    df[df["path"].str.contains("train")].to_csv(out_dir / "train.csv", index=False)
    df[df["path"].str.contains("test")].to_csv(out_dir / "test.csv", index=False)
    print("PlantDoc preparation complete.")
    return True


# ── main ──────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", choices=["plantvillage", "plantdoc", "both"], default="both")
    args = parser.parse_args()

    if args.dataset in ("plantvillage", "both"):
        setup_plantvillage()
    if args.dataset in ("plantdoc", "both"):
        setup_plantdoc()
