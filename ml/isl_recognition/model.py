"""PyTorch landmark classifier for static Indian Sign Language (ISL) signs."""

from __future__ import annotations

import torch
import torch.nn as nn


class ISLLandmarkClassifier(nn.Module):
    """Lightweight MLP classifier over normalized 2-hand MediaPipe landmarks."""

    def __init__(self, input_dim: int = 126, num_classes: int = 26) -> None:
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(input_dim, 256),
            nn.ReLU(),
            nn.Dropout(0.25),
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(128, num_classes),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x)
