"""
Cross-domain evaluation: PlantVillage-trained model → PlantDoc test set.
Measures real-world robustness. No retraining on PlantDoc.
Usage: python ml/evaluation/cross_domain_eval.py
"""

import sys, json
import numpy as np
import torch
import timm
from pathlib import Path
from torch.utils.data import DataLoader, Dataset
import pandas as pd
from PIL import Image
import yaml
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.preprocessing.transforms import get_val_transform
from ml.classification.train_utils import set_seed

with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
OUT_DIR = ROOT / "experiments/outputs/cross_domain"
OUT_DIR.mkdir(parents=True, exist_ok=True)


class PlantDocDataset(Dataset):
    """
    Maps PlantDoc labels to PlantVillage label space where possible.
    Unmappable classes are skipped.
    """
    # Partial mapping: PlantDoc class → PlantVillage class
    LABEL_MAP = {
        "Apple Scab Leaf":          "Apple___Apple_scab",
        "Apple leaf":               "Apple___healthy",
        "Apple rust leaf":          "Apple___Cedar_apple_rust",
        "Bell_pepper leaf":         "Pepper,_bell___healthy",
        "Bell_pepper leaf spot":    "Pepper,_bell___Bacterial_spot",
        "Blueberry leaf":           "Blueberry___healthy",
        "Cherry leaf":              "Cherry_(including_sour)___healthy",
        "Corn Gray leaf spot":      "Corn_(maize)___Gray_leaf_spot",
        "Corn leaf blight":         "Corn_(maize)___Northern_Leaf_Blight",
        "Corn rust leaf":           "Corn_(maize)___Common_rust_",
        "Peach leaf":               "Peach___healthy",
        "Potato leaf":              "Potato___healthy",
        "Potato leaf early blight": "Potato___Early_blight",
        "Potato leaf late blight":  "Potato___Late_blight",
        "Raspberry leaf":           "Raspberry___healthy",
        "Soyabean leaf":            "Soybean___healthy",
        "Squash Powdery mildew leaf": "Squash___Powdery_mildew",
        "Strawberry leaf":          "Strawberry___healthy",
        "Tomato Early Blight Leaf": "Tomato___Early_blight",
        "Tomato Septoria Leaf Spot": "Tomato___Septoria_leaf_spot",
        "Tomato leaf":              "Tomato___healthy",
        "Tomato leaf bacterial spot": "Tomato___Bacterial_spot",
        "Tomato leaf late blight":  "Tomato___Late_blight",
        "Tomato leaf mosaic virus": "Tomato___Tomato_mosaic_virus",
        "Tomato leaf yellow virus": "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
        "Tomato mold leaf":         "Tomato___Leaf_Mold",
        "Tomato two spotted spider mites leaf": "Tomato___Spider_mites Two-spotted_spider_mite",
        "grape leaf":               "Grape___healthy",
        "grape leaf black rot":     "Grape___Black_rot",
    }

    def __init__(self, csv_path, class_to_idx, transform=None):
        df = pd.read_csv(csv_path)
        self.transform = transform
        self.class_to_idx = class_to_idx
        self.samples = []
        for _, row in df.iterrows():
            pv_label = self.LABEL_MAP.get(row["label"])
            if pv_label and pv_label in class_to_idx:
                self.samples.append((row["path"], class_to_idx[pv_label]))

    def __len__(self): return len(self.samples)

    def __getitem__(self, idx):
        path, label = self.samples[idx]
        img = Image.open(path).convert("RGB")
        if self.transform:
            img = self.transform(img)
        return img, label


def main():
    set_seed(CFG["seed"])

    ckpt_dir = ROOT / CFG["models"]["convnext"]["checkpoint_dir"]
    if not (ckpt_dir / "class_to_idx.json").exists():
        print("[!] class_to_idx.json not found. Run train_convnext.py first.")
        return
    with open(ckpt_dir / "class_to_idx.json") as f:
        class_to_idx = json.load(f)
    class_names = [k for k, _ in sorted(class_to_idx.items(), key=lambda x: x[1])]
    num_classes = len(class_names)

    model = timm.create_model(CFG["models"]["convnext"]["name"], pretrained=False, num_classes=num_classes)
    model.load_state_dict(torch.load(ckpt_dir / "best_model.pth", map_location=DEVICE))
    model = model.to(DEVICE).eval()

    pd_test_csv = ROOT / CFG["data"]["plantdoc_dir"] / "test.csv"
    if not pd_test_csv.exists():
        print("[!] PlantDoc test.csv not found. Run prepare_datasets.py --dataset plantdoc first.")
        return

    pd_ds = PlantDocDataset(pd_test_csv, class_to_idx, transform=get_val_transform())
    print(f"PlantDoc mapped samples: {len(pd_ds)}")
    if len(pd_ds) == 0:
        print("[!] No mappable PlantDoc samples found.")
        return

    loader = DataLoader(pd_ds, batch_size=64, shuffle=False, num_workers=4)

    all_preds, all_labels = [], []
    with torch.no_grad():
        for imgs, labels in loader:
            preds = model(imgs.to(DEVICE)).argmax(1).cpu().numpy()
            all_preds.extend(preds)
            all_labels.extend(labels.numpy())

    def m(labels, preds):
        return {
            "accuracy":  round(accuracy_score(labels, preds), 4),
            "precision": round(precision_score(labels, preds, average="macro", zero_division=0), 4),
            "recall":    round(recall_score(labels, preds, average="macro", zero_division=0), 4),
            "macro_f1":  round(f1_score(labels, preds, average="macro", zero_division=0), 4),
        }

    # Load PlantVillage test metrics for comparison
    pv_metrics_path = ROOT / CFG["models"]["convnext"]["checkpoint_dir"] / "test_metrics.json"
    pv_metrics = {}
    if pv_metrics_path.exists():
        with open(pv_metrics_path) as f:
            d = json.load(f)
            pv_metrics = {k: d[k] for k in ["accuracy", "precision", "recall", "macro_f1"]}

    pd_metrics = m(all_labels, all_preds)

    results = {
        "plantvillage_test": pv_metrics,
        "plantdoc_test": pd_metrics,
        "performance_drop": {
            k: round(pv_metrics.get(k, 0) - pd_metrics[k], 4)
            for k in ["accuracy", "macro_f1"]
        } if pv_metrics else {}
    }

    with open(OUT_DIR / "cross_domain_results.json", "w") as f:
        json.dump(results, f, indent=2)

    # Confusion matrix (only classes present in PlantDoc eval)
    present = sorted(set(all_labels))
    present_names = [class_names[i] for i in present]
    cm = confusion_matrix(all_labels, all_preds, labels=present)
    fig, ax = plt.subplots(figsize=(max(10, len(present)//2), max(8, len(present)//2)))
    sns.heatmap(cm, annot=len(present) <= 20, fmt="d", cmap="Oranges",
                xticklabels=present_names, yticklabels=present_names, ax=ax)
    ax.set_title("Cross-Domain: PlantVillage → PlantDoc")
    plt.tight_layout()
    plt.savefig(OUT_DIR / "cross_domain_confusion.png", dpi=150)
    plt.close()

    print("\nCross-Domain Results:")
    print(f"  PlantVillage test : {pv_metrics}")
    print(f"  PlantDoc test     : {pd_metrics}")
    if results["performance_drop"]:
        print(f"  Performance drop  : {results['performance_drop']}")


if __name__ == "__main__":
    main()
