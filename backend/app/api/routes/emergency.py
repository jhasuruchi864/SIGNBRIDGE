from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.core.rate_limit import rate_limit_dependency
from app.core.security import generate_opaque_token, hash_token
from app.models.auth import User
from app.models.emergency import (
    EmergencyAcknowledgement,
    EmergencyContact,
    EmergencyNotification,
    EmergencyProfile,
    EmergencyRequest,
)
from app.schemas.auth import MessageResponse
from app.schemas.emergency import (
    AcknowledgeRequest,
    ContactCreateRequest,
    ContactResponse,
    EmergencyProfileUpdate,
    EmergencyRequestCreate,
    EmergencyRequestResponse,
)

router = APIRouter(prefix="/emergency", tags=["Emergency Assistance"])

EMERGENCY_TEMPLATES = [
    {"id": "en-1", "language": "en", "title": "Immediate Help", "message": "I need immediate help. I am Deaf/Hard-of-Hearing. Please communicate with me using text."},
    {"id": "en-2", "language": "en", "title": "Medical Assistance", "message": "I need medical assistance. Please contact my trusted emergency contact."},
    {"id": "en-3", "language": "en", "title": "ISL Interpreter", "message": "I communicate using Indian Sign Language (ISL). Please help me with text or an ISL interpreter."},
    {"id": "en-4", "language": "en", "title": "Travel Help", "message": "I need help with transportation. Please write down directions or show them on a map."},
    {"id": "hi-1", "language": "hi", "title": "तुरंत मदद (Immediate Help)", "message": "मुझे तुरंत मदद की ज़रूरत है। मैं बधिर/कम सुनने वाला हूँ। कृपया मुझसे लिखकर बात करें।"},
    {"id": "hi-2", "language": "hi", "title": "चिकित्सा सहायता (Medical Help)", "message": "मुझे चिकित्सा सहायता की ज़रूरत है। कृपया मेरे आपातकालीन संपर्क को सूचित करें।"},
]


def _serialize_request(
    r: EmergencyRequest,
    ack_token: str | None = None,
    delivery_notice: str | None = None,
) -> EmergencyRequestResponse:
    return EmergencyRequestResponse(
        id=r.id,
        emergency_type=r.emergency_type,
        description=r.description,
        status=r.status,
        location_shared=r.location_shared,
        latitude=r.latitude,
        longitude=r.longitude,
        location_accuracy_note=r.location_accuracy_note,
        notified_contact_ids=r.notified_contact_ids,
        acknowledgement_token=ack_token,
        delivery_notice=delivery_notice,
        created_at=r.created_at,
    )


@router.get("/contacts", response_model=list[ContactResponse])
def list_contacts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ContactResponse]:
    rows = list(
        db.scalars(
            select(EmergencyContact).where(EmergencyContact.user_id == current_user.id)
        ).all()
    )
    return [
        ContactResponse(
            id=c.id,
            name=c.name,
            phone=c.phone,
            email=c.email,
            relationship_label=c.relationship_label,
            preferred_channel=c.preferred_channel,  # type: ignore[arg-type]
            is_primary=c.is_primary,
            notify_on_sos=c.notify_on_sos,
            created_at=c.created_at,
        )
        for c in rows
    ]


@router.post("/contacts", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
def create_contact(
    payload: ContactCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ContactResponse:
    c = EmergencyContact(
        user_id=current_user.id,
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        email=payload.email,
        relationship_label=payload.relationship_label.strip(),
        preferred_channel=payload.preferred_channel,
        is_primary=payload.is_primary,
        notify_on_sos=payload.notify_on_sos,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return ContactResponse(
        id=c.id,
        name=c.name,
        phone=c.phone,
        email=c.email,
        relationship_label=c.relationship_label,
        preferred_channel=c.preferred_channel,  # type: ignore[arg-type]
        is_primary=c.is_primary,
        notify_on_sos=c.notify_on_sos,
        created_at=c.created_at,
    )


@router.put("/contacts/{contact_id}", response_model=ContactResponse)
def update_contact(
    contact_id: str,
    payload: ContactCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ContactResponse:
    c = db.scalars(
        select(EmergencyContact).where(
            EmergencyContact.id == contact_id,
            EmergencyContact.user_id == current_user.id,
        )
    ).first()
    if not c:
        raise HTTPException(status_code=404, detail="Emergency contact not found.")
    for field, val in payload.model_dump().items():
        setattr(c, field, val)
    db.commit()
    db.refresh(c)
    return ContactResponse(
        id=c.id,
        name=c.name,
        phone=c.phone,
        email=c.email,
        relationship_label=c.relationship_label,
        preferred_channel=c.preferred_channel,  # type: ignore[arg-type]
        is_primary=c.is_primary,
        notify_on_sos=c.notify_on_sos,
        created_at=c.created_at,
    )


@router.delete("/contacts/{contact_id}", response_model=MessageResponse)
def delete_contact(
    contact_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    c = db.scalars(
        select(EmergencyContact).where(
            EmergencyContact.id == contact_id,
            EmergencyContact.user_id == current_user.id,
        )
    ).first()
    if not c:
        raise HTTPException(status_code=404, detail="Emergency contact not found.")
    db.delete(c)
    db.commit()
    return MessageResponse(message="Emergency contact removed.")


@router.post(
    "/requests",
    response_model=EmergencyRequestResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_dependency)],
)
def create_emergency_request(
    payload: EmergencyRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EmergencyRequestResponse:
    """Create a Pending Confirmation SOS draft; requires explicit confirm step."""
    req = EmergencyRequest(
        user_id=current_user.id,
        emergency_type=payload.emergency_type,
        description=payload.description.strip(),
        status="Pending Confirmation",
        location_shared=payload.location_shared,
        latitude=payload.latitude if payload.location_shared else None,
        longitude=payload.longitude if payload.location_shared else None,
        location_accuracy_note=payload.location_accuracy_note if payload.location_shared else None,
        notified_contact_ids=payload.contact_ids,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return _serialize_request(req)


@router.get("/requests", response_model=list[EmergencyRequestResponse])
def list_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EmergencyRequestResponse]:
    rows = list(
        db.scalars(
            select(EmergencyRequest)
            .where(EmergencyRequest.user_id == current_user.id)
            .order_by(desc(EmergencyRequest.created_at))
            .limit(20)
        ).all()
    )
    return [_serialize_request(r) for r in rows]


@router.get("/requests/{request_id}", response_model=EmergencyRequestResponse)
def get_request(
    request_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EmergencyRequestResponse:
    r = db.scalars(
        select(EmergencyRequest).where(
            EmergencyRequest.id == request_id,
            EmergencyRequest.user_id == current_user.id,
        )
    ).first()
    if not r:
        raise HTTPException(status_code=404, detail="Emergency request not found.")
    return _serialize_request(r)


@router.post("/requests/{request_id}/confirm", response_model=EmergencyRequestResponse)
def confirm_request(
    request_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EmergencyRequestResponse:
    r = db.scalars(
        select(EmergencyRequest).where(
            EmergencyRequest.id == request_id,
            EmergencyRequest.user_id == current_user.id,
        )
    ).first()
    if not r:
        raise HTTPException(status_code=404, detail="Emergency request not found.")
    if r.status == "Cancelled":
        raise HTTPException(status_code=400, detail="Cannot confirm a cancelled request.")

    # Idempotency: if already submitted, return existing state
    if r.status != "Pending Confirmation":
        return _serialize_request(r)

    r.status = "Submitted"
    raw_token = generate_opaque_token()
    db.add(
        EmergencyAcknowledgement(
            request_id=r.id,
            token_hash=hash_token(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=2),
        )
    )

    for cid in r.notified_contact_ids:
        db.add(
            EmergencyNotification(
                request_id=r.id,
                contact_id=cid,
                channel="external-provider",
                delivery_status="unavailable",
                detail="No external SMS/Email provider configured in local environment.",
            )
        )

    db.commit()
    db.refresh(r)
    return _serialize_request(
        r,
        ack_token=raw_token,
        delivery_notice="Request recorded. External SMS/Email delivery is unavailable (no provider configured); this does not contact official emergency services.",
    )


@router.post("/requests/{request_id}/cancel", response_model=EmergencyRequestResponse)
def cancel_request(
    request_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EmergencyRequestResponse:
    r = db.scalars(
        select(EmergencyRequest).where(
            EmergencyRequest.id == request_id,
            EmergencyRequest.user_id == current_user.id,
        )
    ).first()
    if not r:
        raise HTTPException(status_code=404, detail="Emergency request not found.")
    r.status = "Cancelled"
    db.commit()
    db.refresh(r)
    return _serialize_request(r)


@router.post("/requests/{request_id}/acknowledge", response_model=EmergencyRequestResponse)
def acknowledge_request(
    request_id: str,
    payload: AcknowledgeRequest,
    db: Session = Depends(get_db),
) -> EmergencyRequestResponse:
    ack = db.scalars(
        select(EmergencyAcknowledgement).where(
            EmergencyAcknowledgement.request_id == request_id,
            EmergencyAcknowledgement.token_hash == hash_token(payload.token),
        )
    ).first()
    if not ack:
        raise HTTPException(status_code=400, detail="Invalid acknowledgement token.")
    exp = ack.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Acknowledgement token expired.")

    r = db.scalars(select(EmergencyRequest).where(EmergencyRequest.id == request_id)).first()
    if not r:
        raise HTTPException(status_code=404, detail="Emergency request not found.")

    ack.acknowledged_at = datetime.now(timezone.utc)
    r.status = "Acknowledged"
    db.commit()
    db.refresh(r)
    return _serialize_request(r)


@router.get("/templates")
def get_templates(_: User = Depends(get_current_user)) -> list[dict]:
    return EMERGENCY_TEMPLATES


@router.get("/profile")
def get_emergency_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    p = db.scalars(
        select(EmergencyProfile).where(EmergencyProfile.user_id == current_user.id)
    ).first()
    if not p:
        return {
            "preferred_communication_method": "Text & Indian Sign Language",
            "preferred_language": "English",
            "communication_instructions": "",
            "optional_medical_notes": "",
        }
    return {
        "preferred_communication_method": p.preferred_communication_method,
        "preferred_language": p.preferred_language,
        "communication_instructions": p.communication_instructions,
        "optional_medical_notes": p.optional_medical_notes,
    }


@router.put("/profile")
def update_emergency_profile(
    payload: EmergencyProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    p = db.scalars(
        select(EmergencyProfile).where(EmergencyProfile.user_id == current_user.id)
    ).first()
    if not p:
        p = EmergencyProfile(user_id=current_user.id)
        db.add(p)
    p.preferred_communication_method = payload.preferred_communication_method
    p.preferred_language = payload.preferred_language
    p.communication_instructions = payload.communication_instructions
    p.optional_medical_notes = payload.optional_medical_notes
    db.commit()
    return payload.model_dump()
