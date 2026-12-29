from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.isl_avatar import ISLSignAnimation


def ensure_isl_avatar_seed(db: Session) -> None:
    if db.scalars(select(ISLSignAnimation)).first() is not None:
        return

    signs = [
        {
            "slug": "isl-hello-namaste",
            "english_word": "Hello / Namaste",
            "hindi_word": "नमस्ते",
            "category": "Greetings",
            "isl_meaning": "Polite greeting in Indian Sign Language",
            "description": "Bring both open palms together at chest level and nod slightly with a warm expression.",
            "left_hand_config": "Flat open palm facing right",
            "right_hand_config": "Flat open palm facing left",
            "movement_type": "dynamic",
            "facial_expression": "Warm smile, gentle head nod",
            "animation_keyframes": [
                {"t": 0.0, "lArm": [0.4, 0.2, 0.3], "rArm": [-0.4, 0.2, -0.3], "head": [0, 0, 0]},
                {"t": 0.5, "lArm": [0.8, 0.6, 0.5], "rArm": [-0.8, 0.6, -0.5], "head": [0.15, 0, 0]},
                {"t": 1.0, "lArm": [0.4, 0.2, 0.3], "rArm": [-0.4, 0.2, -0.3], "head": [0, 0, 0]},
            ],
        },
        {
            "slug": "isl-thank-you",
            "english_word": "Thank You",
            "hindi_word": "धन्यवाद",
            "category": "Greetings",
            "isl_meaning": "Expressing gratitude",
            "description": "Touch fingertips of the dominant hand near the chin and move forward smoothly.",
            "left_hand_config": "Relaxed at neutral position",
            "right_hand_config": "Flat open hand, palm facing inward then upward",
            "movement_type": "dynamic",
            "facial_expression": "Sincere smile",
            "animation_keyframes": [
                {"t": 0.0, "lArm": [0.1, 0, 0.1], "rArm": [-1.1, 0.3, -0.2], "head": [0, 0, 0]},
                {"t": 0.6, "lArm": [0.1, 0, 0.1], "rArm": [-0.5, 0.8, -0.1], "head": [0.1, 0, 0]},
                {"t": 1.0, "lArm": [0.1, 0, 0.1], "rArm": [-0.3, 0.2, -0.1], "head": [0, 0, 0]},
            ],
        },
        {
            "slug": "isl-help",
            "english_word": "Help",
            "hindi_word": "मदद",
            "category": "Emergency communication",
            "isl_meaning": "Requesting or offering assistance",
            "description": "Place a closed fist with thumb up onto the open palm of the non-dominant hand and lift upward.",
            "left_hand_config": "Open palm facing up",
            "right_hand_config": "Closed fist resting on left palm",
            "movement_type": "dynamic",
            "facial_expression": "Attentive / questioning",
            "animation_keyframes": [
                {"t": 0.0, "lArm": [0.5, 0.2, 0.2], "rArm": [-0.5, 0.3, -0.2], "head": [0, 0, 0]},
                {"t": 0.5, "lArm": [0.8, 0.4, 0.3], "rArm": [-0.8, 0.5, -0.3], "head": [-0.08, 0, 0]},
                {"t": 1.0, "lArm": [0.5, 0.2, 0.2], "rArm": [-0.5, 0.3, -0.2], "head": [0, 0, 0]},
            ],
        },
        {
            "slug": "isl-water",
            "english_word": "Water",
            "hindi_word": "पानी",
            "category": "Food",
            "isl_meaning": "Drinking water",
            "description": "Cup the dominant hand near the mouth as if holding a small glass and tilt gently.",
            "left_hand_config": "Relaxed at neutral position",
            "right_hand_config": "C-shaped handshape near chin/mouth",
            "movement_type": "dynamic",
            "facial_expression": "Neutral",
            "animation_keyframes": [
                {"t": 0.0, "lArm": [0.1, 0, 0.1], "rArm": [-0.9, 0.2, -0.2], "head": [0, 0, 0]},
                {"t": 0.5, "lArm": [0.1, 0, 0.1], "rArm": [-1.2, 0.3, -0.3], "head": [-0.1, 0, 0]},
                {"t": 1.0, "lArm": [0.1, 0, 0.1], "rArm": [-0.9, 0.2, -0.2], "head": [0, 0, 0]},
            ],
        },
    ]

    for s in signs:
        db.add(ISLSignAnimation(**s))
    db.commit()
