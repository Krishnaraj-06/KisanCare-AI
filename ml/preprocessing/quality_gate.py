"""
Image quality gate — deterministic, no fake ML model.
Checks resolution, blur (Laplacian variance), brightness, contrast, and returns
quality_score, quality_status, rejection_reason.
"""

import cv2
import numpy as np
from PIL import Image
from pathlib import Path


THRESHOLDS = {
    "min_resolution": (100, 100),   # width x height
    "blur_threshold": 80.0,         # Laplacian variance; below = blurry
    "min_brightness": 30,           # 0-255 mean
    "max_brightness": 230,
    "min_contrast": 20,             # std dev of grayscale
}


def assess_quality(image_input) -> dict:
    """
    Args:
        image_input: file path (str/Path) or PIL Image or numpy array (BGR)
    Returns:
        {quality_score, quality_status, rejection_reason, details}
    """
    # Load to numpy BGR
    if isinstance(image_input, (str, Path)):
        img_bgr = cv2.imread(str(image_input))
        if img_bgr is None:
            return _reject("Cannot read image file")
    elif isinstance(image_input, Image.Image):
        img_bgr = cv2.cvtColor(np.array(image_input.convert("RGB")), cv2.COLOR_RGB2BGR)
    else:
        img_bgr = image_input  # assume numpy BGR

    h, w = img_bgr.shape[:2]
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)

    issues = []
    scores = []

    # 1. Resolution
    min_w, min_h = THRESHOLDS["min_resolution"]
    if w < min_w or h < min_h:
        issues.append(f"Resolution too low ({w}x{h})")
        scores.append(0)
    else:
        scores.append(min(1.0, (w * h) / (224 * 224)))

    # 2. Blur (Laplacian variance)
    blur_score = cv2.Laplacian(gray, cv2.CV_64F).var()
    if blur_score < THRESHOLDS["blur_threshold"]:
        issues.append(f"Image too blurry (score={blur_score:.1f})")
        scores.append(blur_score / THRESHOLDS["blur_threshold"])
    else:
        scores.append(min(1.0, blur_score / 500.0))

    # 3. Brightness
    brightness = float(gray.mean())
    if brightness < THRESHOLDS["min_brightness"]:
        issues.append(f"Image too dark (brightness={brightness:.1f})")
        scores.append(brightness / THRESHOLDS["min_brightness"])
    elif brightness > THRESHOLDS["max_brightness"]:
        issues.append(f"Image too bright (brightness={brightness:.1f})")
        scores.append((255 - brightness) / (255 - THRESHOLDS["max_brightness"]))
    else:
        scores.append(1.0)

    # 4. Contrast
    contrast = float(gray.std())
    if contrast < THRESHOLDS["min_contrast"]:
        issues.append(f"Low contrast (std={contrast:.1f})")
        scores.append(contrast / THRESHOLDS["min_contrast"])
    else:
        scores.append(min(1.0, contrast / 80.0))

    quality_score = float(np.mean(scores))
    rejection_reason = "; ".join(issues) if issues else None
    quality_status = "rejected" if issues else "accepted"

    return {
        "quality_score": round(quality_score, 3),
        "quality_status": quality_status,
        "rejection_reason": rejection_reason,
        "details": {
            "resolution": f"{w}x{h}",
            "blur_score": round(blur_score, 2),
            "brightness": round(brightness, 2),
            "contrast": round(contrast, 2),
        }
    }


def _reject(reason):
    return {
        "quality_score": 0.0,
        "quality_status": "rejected",
        "rejection_reason": reason,
        "details": {}
    }
