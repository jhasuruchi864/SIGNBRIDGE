from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass
class FeedbackItem:
    category: str  # hand_visibility | hand_configuration | movement | practice_guidance
    message: str
    severity: str  # info | warning | success | unavailable
    confidence: float
    reference_property: str
    suggested_correction: str


def evaluate_practice_landmarks(
    *,
    hands_detected: int,
    landmark_confidence: float,
    requires_two_hands: bool,
    movement_type: str,
    sequence_frames: int,
    landmarks_normalized: list[dict[str, float]] | None = None,
) -> tuple[list[FeedbackItem], bool]:
    """
    Evaluate normalized hand landmarks against verified sign requirements.
    Never fabricates feedback: if landmarks or confidence are insufficient,
    explicitly reports the limitation or marks the property unavailable.
    """
    items: list[FeedbackItem] = []

    if hands_detected <= 0:
        items.append(
            FeedbackItem(
                category="hand_visibility",
                message="No hand detected in the camera frame.",
                severity="warning",
                confidence=1.0,
                reference_property="hand_visibility",
                suggested_correction="Move your hand into the center of the camera frame with clear lighting.",
            )
        )
        return items, False

    if landmark_confidence < 0.5:
        items.append(
            FeedbackItem(
                category="hand_visibility",
                message="Hand landmarks are not clearly visible (low detection confidence).",
                severity="warning",
                confidence=round(landmark_confidence, 2),
                reference_property="landmark_confidence",
                suggested_correction="Improve lighting, reduce motion blur, and avoid occluding your fingers.",
            )
        )
        return items, False

    if requires_two_hands and hands_detected < 2:
        items.append(
            FeedbackItem(
                category="hand_visibility",
                message="This ISL sign requires both hands, but only one hand is visible.",
                severity="warning",
                confidence=round(landmark_confidence, 2),
                reference_property="two_hand_visibility",
                suggested_correction="Bring both hands into the camera frame so both can be tracked.",
            )
        )
        return items, False

    items.append(
        FeedbackItem(
            category="hand_visibility",
            message=f"{hands_detected} hand(s) clearly tracked.",
            severity="success",
            confidence=round(landmark_confidence, 2),
            reference_property="hand_visibility",
            suggested_correction="",
        )
    )

    if landmarks_normalized and len(landmarks_normalized) >= 21:
        wrist = landmarks_normalized[0]
        index_tip = landmarks_normalized[8]
        spread = abs(index_tip.get("x", 0.0) - wrist.get("x", 0.0)) + abs(index_tip.get("y", 0.0) - wrist.get("y", 0.0))
        if spread < 0.05:
            items.append(
                FeedbackItem(
                    category="hand_configuration",
                    message="Hand appears too small or fingers are not clearly separated.",
                    severity="warning",
                    confidence=round(landmark_confidence, 2),
                    reference_property="finger_spread",
                    suggested_correction="Bring your hand slightly closer to the camera and keep finger joints visible.",
                )
            )
        else:
            items.append(
                FeedbackItem(
                    category="hand_configuration",
                    message="Hand scale and finger visibility are within a clear range.",
                    severity="success",
                    confidence=round(landmark_confidence, 2),
                    reference_property="finger_spread",
                    suggested_correction="",
                )
            )
    else:
        items.append(
            FeedbackItem(
                category="hand_configuration",
                message="Detailed 21-point finger configuration comparison is unavailable for this frame.",
                severity="unavailable",
                confidence=0.0,
                reference_property="finger_configuration",
                suggested_correction="Use the 3D avatar reference to visually verify your finger and thumb positions.",
            )
        )

    if movement_type == "dynamic":
        if sequence_frames < 8:
            items.append(
                FeedbackItem(
                    category="movement",
                    message="Dynamic sign requires a continuous movement sequence; sequence too short.",
                    severity="warning",
                    confidence=round(landmark_confidence, 2),
                    reference_property="temporal_sequence",
                    suggested_correction="Perform the full sign movement smoothly from start to finish.",
                )
            )
            return items, False
        items.append(
            FeedbackItem(
                category="movement",
                message=f"Captured {sequence_frames} frames of movement sequence.",
                severity="info",
                confidence=round(landmark_confidence, 2),
                reference_property="temporal_sequence",
                suggested_correction="Compare your movement path with the 3D avatar in Slow Motion mode.",
            )
        )

    items.append(
        FeedbackItem(
            category="practice_guidance",
            message="Practice attempt recorded. Visual hand tracking succeeded.",
            severity="success",
            confidence=round(landmark_confidence, 2),
            reference_property="completion",
            suggested_correction="Replay the 3D reference to double-check wrist orientation and facial expression.",
        )
    )
    return items, True
