"""
Shared training utilities: train loop, evaluation, checkpointing, metrics saving.
Used by both ConvNeXt and Swin training scripts.
"""

import json
import time
import numpy as np
import torch
import torch.nn as nn
from pathlib import Path
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report
)
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns


def set_seed(seed: int):
    import random
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.deterministic = True


def train_one_epoch(model, loader, criterion, optimizer, device):
    model.train()
    total_loss, correct, total = 0.0, 0, 0
    for imgs, labels in loader:
        imgs, labels = imgs.to(device), labels.to(device)
        optimizer.zero_grad()
        out = model(imgs)
        loss = criterion(out, labels)
        loss.backward()
        optimizer.step()
        total_loss += loss.item() * imgs.size(0)
        correct += (out.argmax(1) == labels).sum().item()
        total += imgs.size(0)
    return total_loss / total, correct / total


@torch.no_grad()
def evaluate(model, loader, criterion, device):
    model.eval()
    total_loss, all_preds, all_labels = 0.0, [], []
    for imgs, labels in loader:
        imgs, labels = imgs.to(device), labels.to(device)
        out = model(imgs)
        loss = criterion(out, labels)
        total_loss += loss.item() * imgs.size(0)
        all_preds.extend(out.argmax(1).cpu().numpy())
        all_labels.extend(labels.cpu().numpy())
    n = len(all_labels)
    metrics = {
        "loss": total_loss / n,
        "accuracy": accuracy_score(all_labels, all_preds),
        "precision": precision_score(all_labels, all_preds, average="macro", zero_division=0),
        "recall": recall_score(all_labels, all_preds, average="macro", zero_division=0),
        "macro_f1": f1_score(all_labels, all_preds, average="macro", zero_division=0),
    }
    return metrics, all_preds, all_labels


def train_model(model, train_loader, val_loader, cfg_model, out_dir: Path, device, num_classes):
    out_dir.mkdir(parents=True, exist_ok=True)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.AdamW(
        model.parameters(), lr=cfg_model["lr"], weight_decay=cfg_model["weight_decay"]
    )
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
        optimizer, T_max=cfg_model["epochs"]
    )

    best_f1, patience_counter = 0.0, 0
    history = {"train_loss": [], "val_loss": [], "val_accuracy": [], "val_macro_f1": []}

    for epoch in range(1, cfg_model["epochs"] + 1):
        t0 = time.time()
        tr_loss, tr_acc = train_one_epoch(model, train_loader, criterion, optimizer, device)
        val_metrics, _, _ = evaluate(model, val_loader, criterion, device)
        scheduler.step()

        history["train_loss"].append(tr_loss)
        history["val_loss"].append(val_metrics["loss"])
        history["val_accuracy"].append(val_metrics["accuracy"])
        history["val_macro_f1"].append(val_metrics["macro_f1"])

        print(f"Epoch {epoch:03d} | "
              f"tr_loss={tr_loss:.4f} tr_acc={tr_acc:.4f} | "
              f"val_loss={val_metrics['loss']:.4f} val_acc={val_metrics['accuracy']:.4f} "
              f"val_f1={val_metrics['macro_f1']:.4f} | {time.time()-t0:.1f}s")

        if val_metrics["macro_f1"] > best_f1:
            best_f1 = val_metrics["macro_f1"]
            patience_counter = 0
            torch.save(model.state_dict(), out_dir / "best_model.pth")
        else:
            patience_counter += 1
            if patience_counter >= cfg_model["early_stopping_patience"]:
                print(f"Early stopping at epoch {epoch}")
                break

    with open(out_dir / "history.json", "w") as f:
        json.dump(history, f, indent=2)

    save_training_curves(history, out_dir)
    return history


def full_evaluation(model, test_loader, criterion, device, class_names, out_dir: Path):
    model.load_state_dict(torch.load(out_dir / "best_model.pth", map_location=device))
    metrics, preds, labels = evaluate(model, test_loader, criterion, device)

    report = classification_report(labels, preds, target_names=class_names, output_dict=True, zero_division=0)
    results = {**metrics, "per_class": report}

    with open(out_dir / "test_metrics.json", "w") as f:
        json.dump(results, f, indent=2)

    save_confusion_matrix(labels, preds, class_names, out_dir)
    print(f"\nTest Results: acc={metrics['accuracy']:.4f} f1={metrics['macro_f1']:.4f}")
    return results


def save_training_curves(history, out_dir: Path):
    fig, axes = plt.subplots(1, 2, figsize=(12, 4))
    axes[0].plot(history["train_loss"], label="train")
    axes[0].plot(history["val_loss"], label="val")
    axes[0].set_title("Loss"); axes[0].legend()
    axes[1].plot(history["val_accuracy"], label="accuracy")
    axes[1].plot(history["val_macro_f1"], label="macro_f1")
    axes[1].set_title("Validation Metrics"); axes[1].legend()
    plt.tight_layout()
    plt.savefig(out_dir / "training_curves.png", dpi=150)
    plt.close()


def save_confusion_matrix(labels, preds, class_names, out_dir: Path):
    cm = confusion_matrix(labels, preds)
    fig, ax = plt.subplots(figsize=(max(10, len(class_names) // 2), max(8, len(class_names) // 2)))
    sns.heatmap(cm, annot=len(class_names) <= 20, fmt="d", cmap="Blues",
                xticklabels=class_names, yticklabels=class_names, ax=ax)
    ax.set_xlabel("Predicted"); ax.set_ylabel("True")
    plt.tight_layout()
    plt.savefig(out_dir / "confusion_matrix.png", dpi=150)
    plt.close()
