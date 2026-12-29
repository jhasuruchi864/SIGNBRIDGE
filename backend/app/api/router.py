from fastapi import APIRouter

from app.api.routes.accessibility import router as accessibility_router
from app.api.routes.admin import router as admin_router
from app.api.routes.auth import router as auth_router
from app.api.routes.career import router as career_router
from app.api.routes.communication import router as communication_router
from app.api.routes.community import router as community_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.education import router as education_router
from app.api.routes.emergency import router as emergency_router
from app.api.routes.health import router as health_router
from app.api.routes.isl import router as isl_router
from app.api.routes.isl_avatar import router as isl_avatar_router
from app.api.routes.isl_practice import router as isl_practice_router
from app.api.routes.sound_alerts import router as sound_alerts_router
from app.api.routes.messaging import router as messaging_router
from app.api.routes.recognition import router as recognition_router
from app.api.routes.translator import router as translator_router
from app.api.routes.users import router as users_router
from app.api.routes.video import router as video_router

api_router = APIRouter(prefix="/api")
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(dashboard_router)
api_router.include_router(accessibility_router)
api_router.include_router(communication_router)
api_router.include_router(isl_router)
api_router.include_router(recognition_router)
api_router.include_router(education_router)
api_router.include_router(career_router)
api_router.include_router(emergency_router)
api_router.include_router(community_router)
api_router.include_router(messaging_router)
api_router.include_router(admin_router)
api_router.include_router(video_router)
api_router.include_router(translator_router)
api_router.include_router(isl_avatar_router)
api_router.include_router(isl_practice_router)
api_router.include_router(sound_alerts_router)
