"""Training & evaluation pipeline for SignBridge ISL Landmark Classifier.

Usage:
    python -m ml.isl_recognition.train --data-dir ml/data/processed --output-dir ml/models
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset, random_split

from ml.isl_recognition.dataset import FEATURE_DIM, validate_dataset_dir
from ml.isl_recognition.model import ISLLandmarkClassifier


def load_samples(data_dir: Path, classes: list[str]) -> tuple[np.ndarray, np.ndarray]:
    xs: list[np.ndarray] = []
    ys: list[int] = []
    for idx, cls_name in enumerate(classes):
        for npy_file in (data_dir / cls_name).glob("*.npy"):
            arr = np.load(npy_file).astype(np.float32).flatten()
            if arr.shape[0] == FEATURE_DIM:
                xs.append(arr)
                ys.append(idx)
    if not xs:
        raise ValueError("No valid .npy landmark samples found in dataset directory.")
    return np.stack(xs), np.array(ys, dtype=np.int64)


def train_model(data_dir: Path, output_dir: Path, epochs: int = 30) -> None:
    ok, classes = validate_dataset_dir(data_dir)
    if not ok:
        raise FileNotFoundError(
            f"Dataset directory '{data_dir}' is missing or has no class folders."
        )

    x_np, y_np = load_samples(data_dir, classes)
    dataset = TensorDataset(torch.from_numpy(x_np), torch.from_numpy(y_np))

    val_size = max(1, int(0.2 * len(dataset)))
    train_size = len(dataset) - val_size
    train_ds, val_ds = random_split(dataset, [train_size, val_size])

    train_loader = DataLoader(train_ds, batch_size=32, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=32)

    model = ISLLandmarkClassifier(input_dim=FEATURE_DIM, num_classes=len(classes))
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)

    for _ in range(epochs):
        model.train()
        for bx, by in train_loader:
            optimizer.zero_grad()
            loss = criterion(model(bx), by)
            loss.backward()
            optimizer.step()

    model.eval()
    correct = 0
    total = 0
    with torch.no_grad():
        for bx, by in val_loader:
            preds = model(bx).argmax(dim=1)
            correct += int((preds == by).sum().item())
            total += len(by)

    accuracy = round(correct / max(1, total), 4)
    output_dir.mkdir(parents=True, exist_ok=True)
    model_path = output_dir / "isl_landmark_v1.pt"
    meta_path = output_dir / "isl_landmark_v1.meta.json"

    torch.save(model.state_dict(), model_path)
    meta = {
        "name": "isl_landmark_v1",
        "version": "1.0.0",
        "mode": "alphabet",
        "classes": classes,
        "accuracy": accuracy,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"Saved model to {model_path} (val_accuracy={accuracy})")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, default=Path("ml/models"))
    parser.add_argument("--epochs", type=int, default=30)
    args = parser.parse_args()
    train_model(args.data_dir, args.output_dir, args.epochs)
