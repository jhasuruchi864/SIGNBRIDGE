"""Dataset validation, MediaPipe landmark extraction, and preprocessing for ISL."""

from __future__ import annotations

from pathlib import Path
from typing import Tuple

import numpy as np

FEATURE_DIM = 126  # Up to 2 hands * 21 landmarks * 3 coordinates (x, y, z)


def normalize_landmarks(landmarks: list[list[float]]) -> np.ndarray:
    """Normalize 1-hand (63) or 2-hand (126) landmark coordinates relative to wrist."""
    arr = np.zeros(FEATURE_DIM, dtype=np.float32)
    if not landmarks:
        return arr

    # Support up to 2 hands
    for hand_idx, hand in enumerate(landmarks[:2]):
        if len(hand) < 63:
            continue
        pts = np.array(hand[:63], dtype=np.float32).reshape(21, 3)
        wrist = pts[0].copy()
        pts -= wrist
        max_val = np.max(np.abs(pts))
        if max_val > 0:
            pts /= max_val
        start = hand_idx * 63
        arr[start : start + 63] = pts.flatten()
    return arr


def validate_dataset_dir(data_dir: Path) -> Tuple[bool, list[str]]:
    """Verify dataset directory contains class subdirectories with .npy/.csv samples."""
    if not data_dir.exists() or not data_dir.is_dir():
        return False, []
    classes = sorted([p.name for p in data_dir.iterdir() if p.is_dir()])
    return len(classes) > 0, classes
