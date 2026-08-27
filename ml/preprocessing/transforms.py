"""
Preprocessing pipeline: augmentation for training, clean resize/normalize for val/test.
Configurable via config.yaml. Used by all training scripts.
"""

import yaml
from pathlib import Path
from torchvision import transforms

ROOT = Path(__file__).resolve().parents[2]
with open(ROOT / "config.yaml") as f:
    CFG = yaml.safe_load(f)

IMG_SIZE = CFG["data"]["image_size"]
AUG = CFG["augmentation"]

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD  = [0.229, 0.224, 0.225]


def get_train_transform():
    ops = [transforms.RandomResizedCrop(IMG_SIZE)]
    if AUG["horizontal_flip"]:
        ops.append(transforms.RandomHorizontalFlip())
    if AUG["vertical_flip"]:
        ops.append(transforms.RandomVerticalFlip())
    if AUG["rotation_degrees"]:
        ops.append(transforms.RandomRotation(AUG["rotation_degrees"]))
    if AUG["brightness"] or AUG["contrast"]:
        ops.append(transforms.ColorJitter(
            brightness=AUG["brightness"],
            contrast=AUG["contrast"]
        ))
    ops += [
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ]
    return transforms.Compose(ops)


def get_val_transform():
    return transforms.Compose([
        transforms.Resize(int(IMG_SIZE * 1.14)),
        transforms.CenterCrop(IMG_SIZE),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])
