"""
Grad-CAM explainability for ConvNeXt.
Saves heatmap overlays for test set samples.
Usage: python ml/explainability/gradcam.py --n_samples 20
"""

import sys, json, argparse
import numpy as np
import torch
import timm
from pathlib import Path
from PIL import Image
import yaml
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pytorch_grad_cam import GradCAM
from pytorch_grad_cam.utils.image import show_cam_on_image
from pytorch_grad_cam.utils.model_targets import ClassifierOutputTarget

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.preprocessing.transforms import get_val_transform
from ml.preprocessing.dataset_loader import CSVImageDataset
from ml.classification.train_utils import set_seed

with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
PV_DIR = ROOT / CFG["data"]["plantvillage_dir"]
OUT_DIR = ROOT / "experiments/outputs/gradcam"
OUT_DIR.mkdir(parents=True, exist_ok=True)

IMAGENET_MEAN = np.array([0.485, 0.456, 0.406])
IMAGENET_STD  = np.array([0.229, 0.224, 0.225])


def denormalize(tensor):
    img = tensor.permute(1, 2, 0).numpy()
    img = img * IMAGENET_STD + IMAGENET_MEAN
    return np.clip(img, 0, 1).astype(np.float32)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--n_samples", type=int, default=20)
    args = parser.parse_args()

    set_seed(CFG["seed"])

    ckpt_dir = ROOT / CFG["models"]["convnext"]["checkpoint_dir"]
    if not (ckpt_dir / "class_to_idx.json").exists():
        print("[!] class_to_idx.json not found. Run train_convnext.py first.")
        return
    with open(ckpt_dir / "class_to_idx.json") as f:
        class_to_idx = json.load(f)
    idx_to_class = {v: k for k, v in class_to_idx.items()}
    num_classes = len(class_to_idx)

    model = timm.create_model(CFG["models"]["convnext"]["name"], pretrained=False, num_classes=num_classes)
    model.load_state_dict(torch.load(ckpt_dir / "best_model.pth", map_location=DEVICE))
    model = model.to(DEVICE).eval()

    # ConvNeXt target layer: last stage's last block norm
    target_layers = [model.stages[-1].blocks[-1].norm]

    test_ds = CSVImageDataset(PV_DIR / "test.csv", class_to_idx=class_to_idx, transform=get_val_transform())

    cam = GradCAM(model=model, target_layers=target_layers)

    indices = np.random.choice(len(test_ds), min(args.n_samples, len(test_ds)), replace=False)

    for i, idx in enumerate(indices):
        img_tensor, true_label = test_ds[idx]
        input_tensor = img_tensor.unsqueeze(0).to(DEVICE)

        with torch.no_grad():
            logits = model(input_tensor)
            pred_label = logits.argmax(1).item()
            confidence = torch.softmax(logits, dim=1).max().item()

        targets = [ClassifierOutputTarget(pred_label)]
        grayscale_cam = cam(input_tensor=input_tensor, targets=targets)[0]

        rgb_img = denormalize(img_tensor)
        visualization = show_cam_on_image(rgb_img, grayscale_cam, use_rgb=True)

        fig, axes = plt.subplots(1, 2, figsize=(10, 4))
        axes[0].imshow(rgb_img); axes[0].set_title("Original"); axes[0].axis("off")
        axes[1].imshow(visualization); axes[1].axis("off")
        axes[1].set_title(f"Pred: {idx_to_class[pred_label]}\nConf: {confidence:.2f} | True: {idx_to_class[true_label]}")
        plt.tight_layout()
        plt.savefig(OUT_DIR / f"gradcam_{i:03d}.png", dpi=120)
        plt.close()

    print(f"Saved {len(indices)} Grad-CAM images to {OUT_DIR}")


if __name__ == "__main__":
    main()
