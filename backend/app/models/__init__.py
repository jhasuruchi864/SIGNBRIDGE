from app.models.admin import (
    AdminAuditLog,
    AdminNotification,
    ModerationAction,
    ReportAssignment,
    VerificationReview,
)
from app.models.auth import (
    AccessibilitySetting,
    PasswordResetToken,
    Profile,
    Role,
    User,
    UserRole,
    UserSession,
)
from app.models.career import (
    CareerApplication,
    CareerCompany,
    CareerEmployer,
    CareerInternship,
    CareerInterviewSession,
    CareerJob,
    CareerRecommendation,
    CareerResume,
    CareerSavedJob,
)
from app.models.community import (
    CommunityBlock,
    CommunityComment,
    CommunityEvent,
    CommunityEventRegistration,
    CommunityFollow,
    CommunityGroup,
    CommunityMedia,
    CommunityMembership,
    CommunityPost,
    CommunityReaction,
    CommunityReport,
    CommunitySavedPost,
)
from app.models.communication import CommunicationSession
from app.models.dashboard import LearningProgress, Notification, UserActivity
from app.models.education import (
    AssignmentFeedback,
    AssignmentSubmission,
    CourseAnnouncement,
    CourseEnrollment,
    EducationAssignment,
    EducationCourse,
    EducationLesson,
    EducationModule,
    EducationResource,
)
from app.models.emergency import (
    EmergencyAcknowledgement,
    EmergencyContact,
    EmergencyMessageTemplate,
    EmergencyNotification,
    EmergencyProfile,
    EmergencyRequest,
)
from app.models.isl import (
    ISLAchievement,
    ISLCertificate,
    ISLCourse,
    ISLEnrollment,
    ISLLesson,
    ISLLessonProgress,
    ISLQuestion,
    ISLQuiz,
    ISLQuizAttempt,
    ISLUserAchievement,
)
from app.models.isl_avatar import (
    ISLAvatarFavorite,
    ISLAvatarHistory,
    ISLAvatarPracticeSession,
    ISLAvatarPreference,
    ISLSignAnimation,
)
from app.models.messaging import (
    Conversation,
    ConversationMember,
    Message,
    MessageAttachment,
    MessageReceipt,
    MessageReport,
    NotificationPreference,
)
from app.models.recognition import (
    RecognitionModelMetadata,
    RecognitionPrediction,
    RecognitionSession,
)
from app.models.translator import (
    FavoriteLanguage,
    SavedPhrase,
    SavedTranslation,
    TranslationHistory,
    TranslationPreference,
)
from app.models.video import (
    InterpreterRequest,
    VideoCallSession,
    VideoMeeting,
    VideoMeetingInvitation,
    VideoMeetingParticipant,
)
from app.models.isl_practice import (
    ISLPracticeAchievement,
    ISLPracticeAttempt,
    ISLPracticeFeedback,
    ISLPracticeGoal,
    ISLPracticePreference,
    ISLPracticeSession,
)
from app.models.sound_alerts import (
    SoundAlertEvent,
    SoundAlertPreference,
    SoundMonitoringSession,
)

__all__ = [
    "User",
    "Profile",
    "AccessibilitySetting",
    "Role",
    "UserRole",
    "UserSession",
    "PasswordResetToken",
    "LearningProgress",
    "UserActivity",
    "Notification",
    "CommunicationSession",
    "ISLCourse",
    "ISLLesson",
    "ISLQuiz",
    "ISLQuestion",
    "ISLQuizAttempt",
    "ISLEnrollment",
    "ISLLessonProgress",
    "ISLAchievement",
    "ISLUserAchievement",
    "ISLCertificate",
]
