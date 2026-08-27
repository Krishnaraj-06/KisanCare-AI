"""
ML inference engine: loads trained models once, runs quality gate →
disease classification → uncertainty check → Grad-CAM → RAG → LLM.
Called by Flask backend.
"""

import io
import json
import base64
import numpy as np
import torch
import timm
from pathlib import Path
from PIL import Image
from functools import lru_cache
import yaml

ROOT = Path(__file__).resolve().parents[2]
with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
CONVNEXT_DIR = ROOT / CFG["models"]["convnext"]["checkpoint_dir"]
SWIN_DIR     = ROOT / CFG["models"]["swin"]["checkpoint_dir"]
ENSEMBLE_W   = ROOT / "models/ensemble_weights.json"
TEMP_SCALER  = ROOT / "models/temperature_scaler.pth"
CONF_THRESH  = CFG["uncertainty"]["confidence_threshold"]


# ── lazy model loading ────────────────────────────────────────────────────────

@lru_cache(maxsize=1)
def _load_models():
    with open(CONVNEXT_DIR / "class_to_idx.json") as f:
        class_to_idx = json.load(f)
    idx_to_class = {v: k for k, v in class_to_idx.items()}
    num_classes = len(class_to_idx)

    convnext = timm.create_model(CFG["models"]["convnext"]["name"], pretrained=False, num_classes=num_classes)
    convnext.load_state_dict(torch.load(CONVNEXT_DIR / "best_model.pth", map_location=DEVICE))
    convnext = convnext.to(DEVICE).eval()

    swin = None
    if (SWIN_DIR / "best_model.pth").exists():
        swin = timm.create_model(CFG["models"]["swin"]["name"], pretrained=False, num_classes=num_classes)
        swin.load_state_dict(torch.load(SWIN_DIR / "best_model.pth", map_location=DEVICE))
        swin = swin.to(DEVICE).eval()

    alpha = 0.5
    if ENSEMBLE_W.exists():
        with open(ENSEMBLE_W) as f:
            alpha = json.load(f)["convnext_alpha"]

    # Temperature scaler
    import torch.nn as nn
    class TS(nn.Module):
        def __init__(self):
            super().__init__()
            self.temperature = nn.Parameter(torch.ones(1) * 1.5)
        def forward(self, x):
            return x / self.temperature

    ts = TS()
    if TEMP_SCALER.exists():
        ts.load_state_dict(torch.load(TEMP_SCALER, map_location="cpu"))
    ts.eval()

    return convnext, swin, alpha, ts, idx_to_class


def _preprocess(pil_image: Image.Image) -> torch.Tensor:
    from ml.preprocessing.transforms import get_val_transform
    return get_val_transform()(pil_image).unsqueeze(0)


# ── Grad-CAM (inline, no file save) ──────────────────────────────────────────

def _gradcam_b64(model, input_tensor, pred_class) -> str:
    try:
        from pytorch_grad_cam import GradCAM
        from pytorch_grad_cam.utils.image import show_cam_on_image
        from pytorch_grad_cam.utils.model_targets import ClassifierOutputTarget
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        target_layers = [model.stages[-1].blocks[-1].norm]
        cam = GradCAM(model=model, target_layers=target_layers)
        grayscale = cam(input_tensor=input_tensor.to(DEVICE),
                        targets=[ClassifierOutputTarget(pred_class)])[0]

        MEAN = np.array([0.485, 0.456, 0.406])
        STD  = np.array([0.229, 0.224, 0.225])
        rgb = input_tensor.squeeze().permute(1, 2, 0).numpy()
        rgb = np.clip(rgb * STD + MEAN, 0, 1).astype(np.float32)
        vis = show_cam_on_image(rgb, grayscale, use_rgb=True)

        buf = io.BytesIO()
        plt.imsave(buf, vis, format="png")
        return base64.b64encode(buf.getvalue()).decode()
    except Exception as e:
        return ""


# ── main inference function ───────────────────────────────────────────────────

def run_ml_inference(pil_image: Image.Image) -> dict:
    """
    Returns structured result dict. Falls back gracefully if models not trained yet.
    """
    from ml.preprocessing.quality_gate import assess_quality

    # 1. Quality gate
    quality = assess_quality(pil_image)
    if quality["quality_status"] == "rejected":
        return {
            "ml_available": False,
            "quality": quality,
            "message": f"Image rejected: {quality['rejection_reason']}"
        }

    # 2. Check if models are trained
    if not (CONVNEXT_DIR / "best_model.pth").exists():
        return {
            "ml_available": False,
            "quality": quality,
            "message": "ML models not yet trained. Run ml/classification/train_convnext.py first."
        }

    convnext, swin, alpha, ts, idx_to_class = _load_models()
    input_tensor = _preprocess(pil_image)

    with torch.no_grad():
        logits_c = convnext(input_tensor.to(DEVICE)).cpu()
        if swin:
            logits_s = swin(input_tensor.to(DEVICE)).cpu()
            logits = alpha * logits_c + (1 - alpha) * logits_s
        else:
            logits = logits_c

        # Temperature scaling
        cal_logits = ts(logits)
        probs = torch.softmax(cal_logits, dim=1).squeeze().numpy()

    pred_idx = int(probs.argmax())
    confidence = float(probs[pred_idx])
    disease_label = idx_to_class[pred_idx]

    # 3. Uncertainty check
    uncertain = confidence < CONF_THRESH

    # 4. Grad-CAM
    gradcam_b64 = ""
    if not uncertain:
        gradcam_b64 = _gradcam_b64(convnext, input_tensor, pred_idx)

    # 5. Top-3 predictions
    top3_idx = probs.argsort()[-3:][::-1]
    top3 = [{"label": idx_to_class[i], "confidence": round(float(probs[i]), 4)} for i in top3_idx]

    return {
        "ml_available": True,
        "quality": quality,
        "disease": disease_label,
        "confidence": round(confidence, 4),
        "uncertain": uncertain,
        "uncertainty_message": "Low confidence — please upload a clearer image." if uncertain else None,
        "top3_predictions": top3,
        "gradcam_b64": gradcam_b64,
    }
