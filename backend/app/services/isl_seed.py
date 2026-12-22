from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.isl import ISLAchievement, ISLCourse, ISLLesson, ISLQuestion, ISLQuiz


def ensure_isl_seed_data(db: Session) -> None:
    """Seed authentic ISL Academy courses, lessons, quizzes, and achievements once."""
    if db.scalars(select(ISLCourse)).first() is not None:
        return

    courses_data = [
        {
            "slug": "isl-beginner-foundations",
            "title": "ISL Foundations & Alphabet (A–Z)",
            "level": "Beginner",
            "description": "Introduction to Indian Sign Language (ISL), basic hand shapes, two-handed ISL alphabet, numbers, and everyday greetings.",
            "estimated_minutes": 45,
            "order_index": 1,
            "lessons": [
                {
                    "title": "Introduction to Indian Sign Language (ISL)",
                    "introduction": "Understand the history, Deaf culture, and visual-spatial grammar of Indian Sign Language.",
                    "objectives": [
                        "Understand what makes ISL a complete natural language",
                        "Learn the role of facial expressions (non-manual markers)",
                    ],
                    "explanation": "Indian Sign Language (ISL) is a visual-gestural language used across India. Unlike English, ISL uses space, handshape, orientation, movement, and facial expressions to convey meaning.",
                    "practice_activity": "Practice maintaining eye contact and using clear facial expressions while signing 'Hello' and 'Thank You'.",
                    "media_reference": "ISLRTC Official Curriculum Module 1",
                    "transcript": "Welcome to Indian Sign Language. ISL uses both hands for most alphabet signs and relies on facial expressions for questions and tone.",
                    "duration_minutes": 10,
                    "order_index": 1,
                },
                {
                    "title": "ISL Two-Handed Alphabet (A–Z) & Numbers",
                    "introduction": "Learn how ISL represents letters A–Z using two-handed finger-spelling.",
                    "objectives": [
                        "Distinguish ISL two-handed alphabet from one-handed ASL",
                        "Finger-spell your name clearly in ISL",
                    ],
                    "explanation": "Indian Sign Language primarily uses a two-handed manual alphabet (similar to BSL/BANZSL) for fingerspelling names and English words.",
                    "practice_activity": "Use the interactive A–Z Alphabet Studio to practice spelling your own name.",
                    "media_reference": "ISLRTC Alphabet Reference Chart",
                    "transcript": "In ISL, vowels A, E, I, O, U are indicated by touching the fingertips of the non-dominant hand.",
                    "duration_minutes": 20,
                    "order_index": 2,
                },
                {
                    "title": "Greetings & Everyday Words",
                    "introduction": "Master essential daily greetings: Hello, Namaste, Thank You, Sorry, and Please.",
                    "objectives": [
                        "Greet Deaf and Hard-of-Hearing peers respectfully",
                        "Use polite everyday expressions in ISL",
                    ],
                    "explanation": "Greetings in ISL combine clear hand movements with warm facial expressions. 'Namaste' brings both palms together, while 'Thank You' moves an open hand outward from the chin.",
                    "practice_activity": "Pair up or practice in front of a mirror: sign 'Hello, my name is...' followed by fingerspelling your name.",
                    "media_reference": "ISLRTC Everyday Greetings Guide",
                    "transcript": "To say Thank You in ISL, touch your chin with your fingertips and move your hand forward.",
                    "duration_minutes": 15,
                    "order_index": 3,
                },
            ],
            "quiz": {
                "title": "Beginner ISL Foundations Quiz",
                "passing_score": 70,
                "questions": [
                    {
                        "question_type": "mcq",
                        "prompt": "How is the Indian Sign Language (ISL) alphabet primarily signed?",
                        "options": [
                            "Two-handed fingerspelling",
                            "One-handed fingerspelling only",
                            "Feet gestures",
                            "Written cards",
                        ],
                        "correct_answer": "Two-handed fingerspelling",
                        "explanation": "ISL uses a two-handed manual alphabet for fingerspelling A–Z.",
                    },
                    {
                        "question_type": "true_false",
                        "prompt": "True or False: Facial expressions are an important part of ISL grammar.",
                        "options": ["True", "False"],
                        "correct_answer": "True",
                        "explanation": "Non-manual markers such as eyebrows and head tilt indicate questions and tone in ISL.",
                    },
                ],
            },
        },
        {
            "slug": "isl-intermediate-daily-life",
            "title": "Daily Conversations, Family & Workplace ISL",
            "level": "Intermediate",
            "description": "Build fluency with family, food, education, workplace communication, emotions, and daily conversations.",
            "estimated_minutes": 50,
            "order_index": 2,
            "lessons": [
                {
                    "title": "Family, Relationships & Emotions",
                    "introduction": "Express family roles and feelings clearly in ISL.",
                    "objectives": [
                        "Sign Mother, Father, Sister, Brother, and Friend",
                        "Communicate emotions like Happy, Sad, Excited, and Calm",
                    ],
                    "explanation": "Family and emotion signs rely heavily on location near the face/chest and matching facial expressions.",
                    "practice_activity": "Introduce two family members and describe how you feel today.",
                    "media_reference": "ISLRTC Intermediate Family & Emotions",
                    "transcript": "Practice pairing each emotion sign with the corresponding facial expression.",
                    "duration_minutes": 20,
                    "order_index": 1,
                },
                {
                    "title": "Education & Workplace Communication",
                    "introduction": "Essential ISL vocabulary for classrooms, meetings, and offices.",
                    "objectives": [
                        "Sign Teacher, Student, Meeting, Project, Help, and Understand",
                        "Ask clarifying questions in a workplace setting",
                    ],
                    "explanation": "Workplace ISL helps Deaf and hearing colleagues collaborate smoothly during standups and interviews.",
                    "practice_activity": "Practice signing: 'I have a question about the project.'",
                    "media_reference": "ISLRTC Workplace & Education Vocabulary",
                    "transcript": "Clear signing space at chest level keeps workplace communication comfortable to read.",
                    "duration_minutes": 30,
                    "order_index": 2,
                },
            ],
            "quiz": {
                "title": "Intermediate ISL Communication Quiz",
                "passing_score": 70,
                "questions": [
                    {
                        "question_type": "mcq",
                        "prompt": "Where should most workplace ISL signs be positioned for comfortable visibility?",
                        "options": [
                            "Chest-level signing space",
                            "Behind the back",
                            "Above the head",
                            "Below the knees",
                        ],
                        "correct_answer": "Chest-level signing space",
                        "explanation": "Neutral signing space at chest level ensures clear visibility of both hands and facial expressions.",
                    }
                ],
            },
        },
        {
            "slug": "isl-advanced-storytelling",
            "title": "Sentence Construction & Storytelling in ISL",
            "level": "Advanced",
            "description": "Master ISL sentence structure, conversational practice, storytelling, and real-world scenarios.",
            "estimated_minutes": 60,
            "order_index": 3,
            "lessons": [
                {
                    "title": "ISL Sentence Structure & Topic-Comment Order",
                    "introduction": "Learn how ISL orders time, topic, and comment in natural sentences.",
                    "objectives": [
                        "Construct natural ISL sentences using Time-Topic-Comment order",
                        "Use spatial referencing for people and places",
                    ],
                    "explanation": "ISL typically places time markers first, followed by the topic and then the comment or action.",
                    "practice_activity": "Translate 'Yesterday I went to the office' into Time-Topic-Comment structure.",
                    "media_reference": "ISLRTC Advanced Grammar Guide",
                    "transcript": "Time comes first in ISL: YESTERDAY OFFICE I GO.",
                    "duration_minutes": 30,
                    "order_index": 1,
                },
                {
                    "title": "Storytelling & Real-World Scenarios",
                    "introduction": "Practice role-shifting and expressive storytelling in ISL.",
                    "objectives": [
                        "Use role-shifting to represent different speakers",
                        "Narrate a short real-world event clearly",
                    ],
                    "explanation": "Role-shifting (body/shoulder turns) lets a signer represent multiple characters in a story.",
                    "practice_activity": "Narrate a 30-second story about helping a friend.",
                    "media_reference": "ISLRTC Storytelling Workshop",
                    "transcript": "Slight shoulder shifts help the viewer follow who is speaking in your story.",
                    "duration_minutes": 30,
                    "order_index": 2,
                },
            ],
            "quiz": {
                "title": "Advanced ISL Grammar & Storytelling Quiz",
                "passing_score": 70,
                "questions": [
                    {
                        "question_type": "mcq",
                        "prompt": "Which word order is commonly used in natural ISL sentences?",
                        "options": [
                            "Time – Topic – Comment",
                            "Verb – Subject – Object only",
                            "Random order",
                            "Alphabetical order",
                        ],
                        "correct_answer": "Time – Topic – Comment",
                        "explanation": "ISL commonly places time first, then the topic, then the comment.",
                    }
                ],
            },
        },
    ]

    for c_data in courses_data:
        course = ISLCourse(
            slug=c_data["slug"],
            title=c_data["title"],
            level=c_data["level"],
            description=c_data["description"],
            estimated_minutes=c_data["estimated_minutes"],
            order_index=c_data["order_index"],
        )
        db.add(course)
        db.flush()

        for l_data in c_data["lessons"]:
            db.add(
                ISLLesson(
                    course_id=course.id,
                    title=l_data["title"],
                    introduction=l_data["introduction"],
                    objectives=l_data["objectives"],
                    explanation=l_data["explanation"],
                    practice_activity=l_data["practice_activity"],
                    media_reference=l_data["media_reference"],
                    transcript=l_data["transcript"],
                    duration_minutes=l_data["duration_minutes"],
                    order_index=l_data["order_index"],
                )
            )

        q_data = c_data["quiz"]
        quiz = ISLQuiz(
            course_id=course.id,
            title=q_data["title"],
            passing_score=q_data["passing_score"],
        )
        db.add(quiz)
        db.flush()

        for ques in q_data["questions"]:
            db.add(
                ISLQuestion(
                    quiz_id=quiz.id,
                    question_type=ques["question_type"],
                    prompt=ques["prompt"],
                    options=ques["options"],
                    correct_answer=ques["correct_answer"],
                    explanation=ques["explanation"],
                )
            )

    achievements = [
        ISLAchievement(
            code="first_lesson",
            title="First Step in ISL",
            description="Completed your first Indian Sign Language lesson.",
        ),
        ISLAchievement(
            code="quiz_master",
            title="ISL Quiz Achiever",
            description="Passed an ISL Academy course quiz.",
        ),
        ISLAchievement(
            code="course_graduate",
            title="Course Graduate",
            description="Completed all lessons and passed the quiz for a course.",
        ),
    ]
    db.add_all(achievements)
    db.commit()
