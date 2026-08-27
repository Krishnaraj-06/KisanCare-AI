"""
Ensemble: validation-weighted probability fusion of ConvNeXt + Swin.
Finds optimal alpha on validation set, evaluates on test set.
Usage: python ml/ensemble/ensemble.py
"""

import sys, json
import numpy as np
import torch
import timm
import torch.nn as nn
from pathlib import Path
from torch.utils.data import DataLoader
import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.preprocessing.transforms import get_val_transform
from ml.preprocessing.dataset_loader import CSVImageDataset
from ml.classification.train_utils import set_seed, save_confusion_matrix
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score

with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
PV_DIR = ROOT / CFG["data"]["plantvillage_dir"]
OUT_DIR = ROOT / "experiments/outputs/ensemble"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def get_probs(model, loader):
    model.eval()
    all_probs, all_labels = [], []
    with torch.no_grad():
        for imgs, labels in loader:
            imgs = imgs.to(DEVICE)
            probs = torch.softmax(model(imgs), dim=1).cpu().numpy()
            all_probs.append(probs)
            all_labels.extend(labels.numpy())
    return np.vstack(all_probs), np.array(all_labels)


def load_model(model_name, checkpoint_dir, num_classes):
    model = timm.create_model(model_name, pretrained=False, num_classes=num_classes)
    model.load_state_dict(torch.load(checkpoint_dir / "best_model.pth", map_location=DEVICE))
    return model.to(DEVICE)


def metrics_dict(labels, preds):
    return {
        "accuracy":  round(accuracy_score(labels, preds), 4),
        "precision": round(precision_score(labels, preds, average="macro", zero_division=0), 4),
        "recall":    round(recall_score(labels, preds, average="macro", zero_division=0), 4),
        "macro_f1":  round(f1_score(labels, preds, average="macro", zero_division=0), 4),
    }


def main():
    set_seed(CFG["seed"])

    convnext_ckpt = ROOT / CFG["models"]["convnext"]["checkpoint_dir"]
    if not (convnext_ckpt / "class_to_idx.json").exists():
        print("[!] class_to_idx.json not found. Run train_convnext.py first.")
        return
    with open(convnext_ckpt / "class_to_idx.json") as f:
        class_to_idx = json.load(f)
    class_names = [k for k, _ in sorted(class_to_idx.items(), key=lambda x: x[1])]
    num_classes = len(class_names)

    val_ds  = CSVImageDataset(PV_DIR / "validation.csv", class_to_idx=class_to_idx, transform=get_val_transform())
    test_ds = CSVImageDataset(PV_DIR / "test.csv",       class_to_idx=class_to_idx, transform=get_val_transform())
    val_loader  = DataLoader(val_ds,  batch_size=64, shuffle=False, num_workers=4)
    test_loader = DataLoader(test_ds, batch_size=64, shuffle=False, num_workers=4)

    convnext = load_model(CFG["models"]["convnext"]["name"], ROOT / CFG["models"]["convnext"]["checkpoint_dir"], num_classes)
    swin     = load_model(CFG["models"]["swin"]["name"],     ROOT / CFG["models"]["swin"]["checkpoint_dir"],     num_classes)

    # ── find optimal alpha on validation set ──────────────────────────────────
    val_probs_c, val_labels = get_probs(convnext, val_loader)
    val_probs_s, _          = get_probs(swin,     val_loader)

    best_alpha, best_f1 = 0.5, 0.0
    for alpha in np.arange(0.0, 1.01, 0.05):
        fused = alpha * val_probs_c + (1 - alpha) * val_probs_s
        preds = fused.argmax(axis=1)
        f1 = f1_score(val_labels, preds, average="macro", zero_division=0)
        if f1 > best_f1:
            best_f1, best_alpha = f1, alpha

    print(f"Optimal alpha (ConvNeXt weight): {best_alpha:.2f}  val_f1={best_f1:.4f}")

    # ── evaluate all three on test set ────────────────────────────────────────
    test_probs_c, test_labels = get_probs(convnext, test_loader)
    test_probs_s, _           = get_probs(swin,     test_loader)
    test_probs_e = best_alpha * test_probs_c + (1 - best_alpha) * test_probs_s

    results = {
        "optimal_alpha": best_alpha,
        "convnext":  metrics_dict(test_labels, test_probs_c.argmax(1)),
        "swin":      metrics_dict(test_labels, test_probs_s.argmax(1)),
        "ensemble":  metrics_dict(test_labels, test_probs_e.argmax(1)),
    }

    with open(OUT_DIR / "ensemble_results.json", "w") as f:
        json.dump(results, f, indent=2)

    save_confusion_matrix(test_labels, test_probs_e.argmax(1), class_names, OUT_DIR)

    # Save ensemble weights for inference
    with open(ROOT / "models/ensemble_weights.json", "w") as f:
        json.dump({"convnext_alpha": best_alpha}, f)

    print("\nModel Comparison:")
    print(f"{'Model':<12} {'Accuracy':>10} {'Precision':>10} {'Recall':>10} {'Macro-F1':>10}")
    for name in ["convnext", "swin", "ensemble"]:
        m = results[name]
        print(f"{name:<12} {m['accuracy']:>10.4f} {m['precision']:>10.4f} {m['recall']:>10.4f} {m['macro_f1']:>10.4f}")


if __name__ == "__main__":
    main()
