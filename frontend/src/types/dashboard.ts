export interface UserProfile {
  full_name: string;
  user_type: "Deaf" | "Hard-of-Hearing" | "Hearing";
  avatar_url: string | null;
  preferred_language: string;
  preferred_communication_methods: string[];
}

export interface AccessibilitySettings {
  high_contrast: boolean;
  captions_enabled: boolean;
  sign_avatar_speed: "slow" | "normal" | "fast";
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  is_active: boolean;
  is_verified: boolean;
  roles: string[];
  profile: UserProfile | null;
  accessibility_settings: AccessibilitySettings | null;
  created_at: string;
}

export interface LearningLessonItem {
  id: string;
  course_title: string;
  lesson_title: string;
  completed: boolean;
  saved: boolean;
  progress_percent: number;
  updated_at: string;
}

export interface LearningSummary {
  enrolled_courses: number;
  completed_lessons: number;
  progress_percent: number;
  recent_lessons: LearningLessonItem[];
  saved_lessons: LearningLessonItem[];
}

export interface DashboardOverviewResponse {
  user: AuthenticatedUser;
  learning: {
    enrolled_courses: number;
    completed_lessons: number;
    progress_percent: number;
    recent_lessons: LearningLessonItem[];
    saved_lessons: LearningLessonItem[];
  };
  unread_notifications_count: number;
}

export interface ActivityItem {
  id: string;
  event_type: string;
  title: string;
  href: string;
  created_at: string;
}

export interface RecommendationItem {
  id: string;
  category: string;
  title: string;
  description: string;
  href: string;
}

export interface NotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}
