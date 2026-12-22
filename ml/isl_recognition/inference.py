"""Inference service for ISL Recognition with explicit model availability checks."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from ml.isl_recognition.dataset import FEATURE_DIM, normalize_landmarks

MODELS_DIR = Path(__file__).resolve().parents[1] / "models"


def list_available_models() -> list[dict[str, Any]]:
    if not MODELS_DIR.exists():
        return []
    models: list[dict[str, Any]] = []
    for meta_file in MODELS_DIR.glob("*.meta.json"):
        try:
            meta = json.loads(meta_file.read_text(encoding="utf-8"))
            pt_file = MODELS_DIR / f"{meta['name']}.pt"
            if pt_file.exists():
                models.append(meta)
        except Exception:
            continue
    return models


def predict_from_landmarks(
    landmarks: list[list[float]],
    threshold: float = 0.7,
) -> dict[str, Any]:
    """Run inference only if a trained model artifact exists; never fabricate results."""
    models = list_available_models()
    if not models:
        return {
            "status": "model_unavailable",
            "predicted_sign": None,
            "confidence": 0.0,
            "model_version": None,
            "message": "No trained ISL recognition model is currently loaded in ml/models/.",
        }

    import torch
    from ml.isl_recognition.model import ISLLandmarkClassifier

    meta = models[0]
    classes: list[str] = meta["classes"]
    pt_path = MODELS_DIR / f"{meta['name']}.pt"

    model = ISLLandmarkClassifier(input_dim=FEATURE_DIM, num_classes=len(classes))
    model.load_state_dict(torch.load(pt_path, map_location="cpu"))
    model.eval()

    features = normalize_landmarks(landmarks)
    with torch.no_grad():
        logits = model(torch.from_numpy(features).unsqueeze(0))
        probs = torch.softmax(logits, dim=1)[0]
        conf, idx = torch.max(probs, dim=0)
        confidence = float(conf.item())
        label = classes[int(idx.item())]

    if confidence < threshold:
        return {
            "status": "uncertain",
            "predicted_sign": None,
            "confidence": round(confidence, 4),
            "model_version": meta["version"],
            "message": "Confidence below threshold.",
        }

    return {
        "status": "ok",
        "predicted_sign": label,
        "confidence": round(confidence, 4),
        "model_version": meta["version"],
        "message": "Prediction successful.",
    }
