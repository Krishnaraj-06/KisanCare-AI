"""
Master experiment runner.
Usage:
    python experiments/run_experiment.py --exp all
    python experiments/run_experiment.py --exp convnext
    python experiments/run_experiment.py --exp swin
    python experiments/run_experiment.py --exp ensemble
    python experiments/run_experiment.py --exp cross_domain
    python experiments/run_experiment.py --exp calibration
    python experiments/run_experiment.py --exp gradcam
    python experiments/run_experiment.py --exp rag
"""

import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PY = sys.executable

EXPERIMENTS = {
    "dataset":      [PY, str(ROOT / "ml/datasets/prepare_datasets.py"), "--dataset", "both"],
    "rag_index":    [PY, str(ROOT / "ml/rag/build_index.py")],
    "convnext":     [PY, str(ROOT / "ml/classification/train_convnext.py")],
    "swin":         [PY, str(ROOT / "ml/classification/train_swin.py")],
    "ensemble":     [PY, str(ROOT / "ml/ensemble/ensemble.py")],
    "cross_domain": [PY, str(ROOT / "ml/evaluation/cross_domain_eval.py")],
    "calibration":  [PY, str(ROOT / "ml/uncertainty/calibration.py")],
    "gradcam":      [PY, str(ROOT / "ml/explainability/gradcam.py"), "--n_samples", "20"],
}

# Each experiment's prerequisite file — skip if missing
PREREQS = {
    "convnext":     ROOT / "ml/datasets/plantvillage/train.csv",
    "swin":         ROOT / "ml/datasets/plantvillage/train.csv",
    "ensemble":     ROOT / "models/convnext/class_to_idx.json",
    "cross_domain": ROOT / "models/convnext/class_to_idx.json",
    "calibration":  ROOT / "models/convnext/class_to_idx.json",
    "gradcam":      ROOT / "models/convnext/class_to_idx.json",
}

ALL_ORDER = ["dataset", "rag_index", "convnext", "swin", "ensemble", "cross_domain", "calibration", "gradcam"]


def run(name):
    prereq = PREREQS.get(name)
    if prereq and not prereq.exists():
        print(f"\n[SKIP] {name}: prerequisite not found ({prereq}). Train the model first.")
        return

    cmd = EXPERIMENTS[name]
    print(f"\n{'='*60}\nRunning: {name}\n{'='*60}")
    result = subprocess.run(cmd, cwd=str(ROOT))
    if result.returncode != 0:
        print(f"[FAIL] {name} exited with code {result.returncode}")
    else:
        print(f"[OK] {name} complete")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--exp", default="all", choices=list(EXPERIMENTS.keys()) + ["all"])
    args = parser.parse_args()

    if args.exp == "all":
        for name in ALL_ORDER:
            run(name)
    else:
        run(args.exp)
