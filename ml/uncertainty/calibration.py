"""
Temperature scaling calibration + ECE + Brier score + reliability diagram.
Usage: python ml/uncertainty/calibration.py
"""

import sys, json
import numpy as np
import torch
import torch.nn as nn
import timm
from pathlib import Path
from torch.utils.data import DataLoader
import yaml
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.preprocessing.transforms import get_val_transform
from ml.preprocessing.dataset_loader import CSVImageDataset
from ml.classification.train_utils import set_seed

with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
PV_DIR = ROOT / CFG["data"]["plantvillage_dir"]
OUT_DIR = ROOT / "experiments/outputs/calibration"
OUT_DIR.mkdir(parents=True, exist_ok=True)


class TemperatureScaling(nn.Module):
    def __init__(self):
        super().__init__()
        self.temperature = nn.Parameter(torch.ones(1) * 1.5)

    def forward(self, logits):
        return logits / self.temperature


def get_logits_labels(model, loader):
    model.eval()
    all_logits, all_labels = [], []
    with torch.no_grad():
        for imgs, labels in loader:
            logits = model(imgs.to(DEVICE))
            all_logits.append(logits.cpu())
            all_labels.extend(labels.numpy())
    return torch.cat(all_logits), np.array(all_labels)


def ece(probs, labels, n_bins=15):
    confidences = probs.max(axis=1)
    predictions = probs.argmax(axis=1)
    correct = (predictions == labels).astype(float)
    bins = np.linspace(0, 1, n_bins + 1)
    ece_val = 0.0
    for i in range(n_bins):
        mask = (confidences >= bins[i]) & (confidences < bins[i+1])
        if mask.sum() == 0:
            continue
        acc = correct[mask].mean()
        conf = confidences[mask].mean()
        ece_val += mask.sum() * abs(acc - conf)
    return ece_val / len(labels)


def brier_score(probs, labels, num_classes):
    one_hot = np.zeros((len(labels), num_classes))
    one_hot[np.arange(len(labels)), labels] = 1
    return float(np.mean(np.sum((probs - one_hot) ** 2, axis=1)))


def reliability_diagram(probs, labels, title, path, n_bins=15):
    confidences = probs.max(axis=1)
    predictions = probs.argmax(axis=1)
    correct = (predictions == labels).astype(float)
    bins = np.linspace(0, 1, n_bins + 1)
    bin_accs, bin_confs = [], []
    for i in range(n_bins):
        mask = (confidences >= bins[i]) & (confidences < bins[i+1])
        if mask.sum() == 0:
            bin_accs.append(0); bin_confs.append(bins[i] + 0.5/n_bins)
        else:
            bin_accs.append(correct[mask].mean())
            bin_confs.append(confidences[mask].mean())
    fig, ax = plt.subplots(figsize=(6, 6))
    ax.plot([0, 1], [0, 1], "k--", label="Perfect calibration")
    ax.bar(bins[:-1], bin_accs, width=1/n_bins, align="edge", alpha=0.7, label="Model")
    ax.set_xlabel("Confidence"); ax.set_ylabel("Accuracy")
    ax.set_title(title); ax.legend()
    plt.tight_layout(); plt.savefig(path, dpi=150); plt.close()


def find_confidence_threshold(probs, labels):
    """Find threshold that maximises selective accuracy on validation set."""
    best_thresh, best_sel_acc = 0.5, 0.0
    for t in np.arange(0.5, 0.99, 0.02):
        mask = probs.max(axis=1) >= t
        if mask.sum() == 0:
            continue
        sel_acc = (probs[mask].argmax(1) == labels[mask]).mean()
        if sel_acc > best_sel_acc:
            best_sel_acc, best_thresh = sel_acc, t
    return float(best_thresh), float(best_sel_acc)


def main():
    set_seed(CFG["seed"])

    ckpt_dir = ROOT / CFG["models"]["convnext"]["checkpoint_dir"]
    if not (ckpt_dir / "class_to_idx.json").exists():
        print("[!] class_to_idx.json not found. Run train_convnext.py first.")
        return
    with open(ckpt_dir / "class_to_idx.json") as f:
        class_to_idx = json.load(f)
    num_classes = len(class_to_idx)

    model = timm.create_model(CFG["models"]["convnext"]["name"], pretrained=False, num_classes=num_classes)
    model.load_state_dict(torch.load(ckpt_dir / "best_model.pth", map_location=DEVICE))
    model = model.to(DEVICE)

    val_ds = CSVImageDataset(PV_DIR / "validation.csv", class_to_idx=class_to_idx, transform=get_val_transform())
    val_loader = DataLoader(val_ds, batch_size=64, shuffle=False, num_workers=4)

    logits, labels = get_logits_labels(model, val_loader)

    # ── before calibration ────────────────────────────────────────────────────
    probs_before = torch.softmax(logits, dim=1).numpy()
    ece_before = ece(probs_before, labels)
    bs_before  = brier_score(probs_before, labels, num_classes)
    reliability_diagram(probs_before, labels, "Before Calibration", OUT_DIR / "reliability_before.png")

    # ── temperature scaling ───────────────────────────────────────────────────
    ts = TemperatureScaling().to(DEVICE)
    optimizer = torch.optim.LBFGS([ts.temperature], lr=0.01, max_iter=50)
    criterion = nn.CrossEntropyLoss()
    logits_dev = logits.to(DEVICE)
    labels_dev = torch.tensor(labels).to(DEVICE)

    def closure():
        optimizer.zero_grad()
        loss = criterion(ts(logits_dev), labels_dev)
        loss.backward()
        return loss
    optimizer.step(closure)

    T = ts.temperature.item()
    print(f"Optimal temperature: {T:.4f}")

    probs_after = torch.softmax(ts(logits_dev).detach().cpu(), dim=1).numpy()
    ece_after = ece(probs_after, labels)
    bs_after  = brier_score(probs_after, labels, num_classes)
    reliability_diagram(probs_after, labels, "After Calibration", OUT_DIR / "reliability_after.png")

    # ── confidence threshold ──────────────────────────────────────────────────
    threshold, sel_acc = find_confidence_threshold(probs_after, labels)

    results = {
        "temperature": round(T, 4),
        "confidence_threshold": round(threshold, 4),
        "selective_accuracy_at_threshold": round(sel_acc, 4),
        "before_calibration": {"ece": round(ece_before, 4), "brier_score": round(bs_before, 4)},
        "after_calibration":  {"ece": round(ece_after,  4), "brier_score": round(bs_after,  4)},
    }

    with open(OUT_DIR / "calibration_results.json", "w") as f:
        json.dump(results, f, indent=2)

    # Save temperature for inference
    torch.save(ts.state_dict(), ROOT / "models/temperature_scaler.pth")

    # Update config threshold
    CFG["uncertainty"]["confidence_threshold"] = threshold
    import ruamel.yaml
    # simple write-back
    with open(ROOT / "config.yaml") as f:
        raw = f.read()
    raw = raw.replace(
        f"confidence_threshold: {CFG['uncertainty']['confidence_threshold']}",
        f"confidence_threshold: {threshold:.2f}"
    )
    with open(ROOT / "config.yaml", "w") as f:
        f.write(raw)

    print(f"\nCalibration Results:")
    print(f"  ECE before: {ece_before:.4f}  after: {ece_after:.4f}")
    print(f"  Brier before: {bs_before:.4f}  after: {bs_after:.4f}")
    print(f"  Confidence threshold: {threshold:.2f}  selective_acc: {sel_acc:.4f}")


if __name__ == "__main__":
    main()
