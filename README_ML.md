# KisanCare AI — Research ML Upgrade

## Quick Start

### 1. Install ML dependencies
```bash
pip install -r requirements_ml.txt
```

### 2. Download datasets

**PlantVillage** (54k images, 38 classes):
- https://www.kaggle.com/datasets/abdallahalidev/plantvillage-dataset
- Extract so class folders sit directly under `ml/datasets/plantvillage/`

**PlantDoc** (~2.5k field images):
- `git clone https://github.com/pratikkayal/PlantDoc-Dataset`
- Copy `train/` and `test/` into `ml/datasets/plantdoc/`

### 3. Prepare datasets
```bash
python ml/datasets/prepare_datasets.py --dataset both
```

### 4. Build RAG index
```bash
python ml/rag/build_index.py
```

### 5. Train models (GPU recommended)
```bash
python ml/classification/train_convnext.py
python ml/classification/train_swin.py
```

### 6. Run all experiments
```bash
python experiments/run_experiment.py --exp all
```

### 7. Start backend
```bash
cd backend && python app.py
```

### 8. Start frontend
```bash
npm run dev
```

---

## New API Endpoint

`POST /ml/analyze` — Research pipeline (quality gate → ML model → uncertainty → Grad-CAM → RAG → Llama)

Existing `/image`, `/chat`, `/decision-support` endpoints are **unchanged**.

---

## Experiment Outputs

```
experiments/outputs/
  convnext/          training_curves.png, confusion_matrix.png, test_metrics.json
  swin/              training_curves.png, confusion_matrix.png, test_metrics.json
  ensemble/          ensemble_results.json, confusion_matrix.png
  cross_domain/      cross_domain_results.json, cross_domain_confusion.png
  calibration/       calibration_results.json, reliability_before/after.png
  gradcam/           gradcam_000.png ... gradcam_019.png
```

---

## Hardware

| Task | Minimum | Recommended |
|---|---|---|
| Training | 8GB VRAM GPU | 16GB+ (A100/T4) |
| Inference | CPU | CPU |
| RAG | CPU | CPU |

Google Colab Pro or AWS `g4dn.xlarge` spot instance works well for training.
