"""
Train ConvNeXt-Base on PlantVillage.
Usage: python ml/classification/train_convnext.py
"""

import sys
from pathlib import Path
import yaml
import torch
import timm
from torch.utils.data import DataLoader

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.preprocessing.transforms import get_train_transform, get_val_transform
from ml.preprocessing.dataset_loader import CSVImageDataset
from ml.classification.train_utils import set_seed, train_model, full_evaluation

with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
PV_DIR = ROOT / CFG["data"]["plantvillage_dir"]
CFG_M = CFG["models"]["convnext"]
OUT_DIR = ROOT / CFG_M["checkpoint_dir"]


def main():
    set_seed(CFG["seed"])
    print(f"Device: {DEVICE}")

    if not (PV_DIR / "train.csv").exists():
        print("[!] PlantVillage train.csv not found.")
        print("    1. Download from: https://www.kaggle.com/datasets/abdallahalidev/plantvillage-dataset")
        print(f"   2. Extract class folders directly under: {PV_DIR}")
        print("    3. Run: python ml/datasets/prepare_datasets.py --dataset plantvillage")
        return

    train_ds = CSVImageDataset(PV_DIR / "train.csv", transform=get_train_transform())
    val_ds   = CSVImageDataset(PV_DIR / "validation.csv", class_to_idx=train_ds.class_to_idx, transform=get_val_transform())
    test_ds  = CSVImageDataset(PV_DIR / "test.csv",       class_to_idx=train_ds.class_to_idx, transform=get_val_transform())

    num_classes = len(train_ds.classes)
    print(f"Classes: {num_classes} | Train: {len(train_ds)} | Val: {len(val_ds)} | Test: {len(test_ds)}")

    train_loader = DataLoader(train_ds, batch_size=CFG_M["batch_size"], shuffle=True,  num_workers=4, pin_memory=True)
    val_loader   = DataLoader(val_ds,   batch_size=CFG_M["batch_size"], shuffle=False, num_workers=4, pin_memory=True)
    test_loader  = DataLoader(test_ds,  batch_size=CFG_M["batch_size"], shuffle=False, num_workers=4, pin_memory=True)

    model = timm.create_model(CFG_M["name"], pretrained=CFG_M["pretrained"], num_classes=num_classes)
    model = model.to(DEVICE)

    train_model(model, train_loader, val_loader, CFG_M, OUT_DIR, DEVICE, num_classes)

    import torch.nn as nn
    full_evaluation(model, test_loader, nn.CrossEntropyLoss(), DEVICE, train_ds.classes, OUT_DIR)

    # Save class mapping for inference
    import json
    with open(OUT_DIR / "class_to_idx.json", "w") as f:
        json.dump(train_ds.class_to_idx, f, indent=2)

    print(f"\nConvNeXt training complete. Outputs in {OUT_DIR}")


if __name__ == "__main__":
    main()
