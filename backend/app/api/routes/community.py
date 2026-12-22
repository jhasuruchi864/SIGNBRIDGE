from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.auth import Profile, User
from app.models.community import (
    CommunityBlock,
    CommunityComment,
    CommunityEvent,
    CommunityEventRegistration,
    CommunityFollow,
    CommunityGroup,
    CommunityMembership,
    CommunityPost,
    CommunityReaction,
    CommunityReport,
    CommunitySavedPost,
)
from app.models.dashboard import Notification
from app.schemas.auth import MessageResponse
from app.schemas.community import (
    CommentCreateRequest,
    CommentResponse,
    EventCreateRequest,
    EventResponse,
    GroupCreateRequest,
    GroupResponse,
    PostCreateRequest,
    PostResponse,
    PostUpdateRequest,
    ReportCreateRequest,
)

router = APIRouter(prefix="/community", tags=["Community"])


def _name_map(db: Session) -> dict[str, str]:
    return {
        p.user_id: p.full_name for p in db.scalars(select(Profile)).all()
    }


def _blocked_user_ids(db: Session, user_id: str) -> set[str]:
    return set(
        db.scalars(
            select(CommunityBlock.blocked_id).where(
                CommunityBlock.blocker_id == user_id
            )
        ).all()
    )


def _serialize_post(
    db: Session,
    post: CommunityPost,
    current_user_id: str,
    names: dict[str, str],
) -> PostResponse:
    likes = list(
        db.scalars(
            select(CommunityReaction.user_id).where(
                CommunityReaction.post_id == post.id
            )
        ).all()
    )
    comments_count = len(
        list(
            db.scalars(
                select(CommunityComment.id).where(
                    CommunityComment.post_id == post.id
                )
            ).all()
        )
    )
    saved = (
        db.scalars(
            select(CommunitySavedPost).where(
                CommunitySavedPost.user_id == current_user_id,
                CommunitySavedPost.post_id == post.id,
            )
        ).first()
        is not None
    )
    return PostResponse(
        id=post.id,
        author_id=post.author_id,
        author_name=names.get(post.author_id, "SignBridge Member"),
        group_id=post.group_id,
        post_type=post.post_type,
        content=post.content,
        likes_count=len(likes),
        comments_count=comments_count,
        liked_by_me=current_user_id in likes,
        saved_by_me=saved,
        created_at=post.created_at,
    )


@router.get("/feed", response_model=list[PostResponse])
def get_feed(
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PostResponse]:
    blocked = _blocked_user_ids(db, current_user.id)
    joined_groups = set(
        db.scalars(
            select(CommunityMembership.group_id).where(
                CommunityMembership.user_id == current_user.id
            )
        ).all()
    )
    private_groups = set(
        db.scalars(
            select(CommunityGroup.id).where(CommunityGroup.is_private.is_(True))
        ).all()
    )

    rows = list(
        db.scalars(
            select(CommunityPost)
            .where(CommunityPost.is_hidden.is_(False))
            .order_by(desc(CommunityPost.created_at))
            .limit(limit)
            .offset(offset)
        ).all()
    )
    names = _name_map(db)
    visible: list[PostResponse] = []
    for p in rows:
        if p.author_id in blocked:
            continue
        if p.group_id and p.group_id in private_groups and p.group_id not in joined_groups:
            continue
        visible.append(_serialize_post(db, p, current_user.id, names))
    return visible


@router.post("/posts", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
def create_post(
    payload: PostCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PostResponse:
    if payload.group_id:
        grp = db.scalars(
            select(CommunityGroup).where(CommunityGroup.id == payload.group_id)
        ).first()
        if not grp:
            raise HTTPException(status_code=404, detail="Group not found.")
        if grp.is_private:
            member = db.scalars(
                select(CommunityMembership).where(
                    CommunityMembership.group_id == grp.id,
                    CommunityMembership.user_id == current_user.id,
                )
            ).first()
            if not member:
                raise HTTPException(status_code=403, detail="Join this private group to post.")

    post = CommunityPost(
        author_id=current_user.id,
        group_id=payload.group_id,
        post_type=payload.post_type,
        content=payload.content.strip(),
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return _serialize_post(db, post, current_user.id, _name_map(db))


@router.put("/posts/{post_id}", response_model=PostResponse)
def update_post(
    post_id: str,
    payload: PostUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PostResponse:
    post = db.scalars(select(CommunityPost).where(CommunityPost.id == post_id)).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    if post.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this post.")
    post.content = payload.content.strip()
    db.commit()
    db.refresh(post)
    return _serialize_post(db, post, current_user.id, _name_map(db))


@router.delete("/posts/{post_id}", response_model=MessageResponse)
def delete_post(
    post_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    post = db.scalars(select(CommunityPost).where(CommunityPost.id == post_id)).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    if post.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this post.")
    db.delete(post)
    db.commit()
    return MessageResponse(message="Post deleted.")


@router.post("/posts/{post_id}/like", response_model=MessageResponse)
def toggle_like(
    post_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalars(
        select(CommunityReaction).where(
            CommunityReaction.user_id == current_user.id,
            CommunityReaction.post_id == post_id,
        )
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return MessageResponse(message="Post unliked.")
    db.add(CommunityReaction(user_id=current_user.id, post_id=post_id))
    db.commit()
    return MessageResponse(message="Post liked.")


@router.get("/posts/{post_id}/comments", response_model=list[CommentResponse])
def list_comments(
    post_id: str,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CommentResponse]:
    rows = list(
        db.scalars(
            select(CommunityComment)
            .where(CommunityComment.post_id == post_id)
            .order_by(CommunityComment.created_at)
        ).all()
    )
    names = _name_map(db)
    return [
        CommentResponse(
            id=c.id,
            post_id=c.post_id,
            author_id=c.author_id,
            author_name=names.get(c.author_id, "SignBridge Member"),
            parent_comment_id=c.parent_comment_id,
            content=c.content,
            created_at=c.created_at,
        )
        for c in rows
    ]


@router.post("/posts/{post_id}/comments", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
def add_comment(
    post_id: str,
    payload: CommentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CommentResponse:
    post = db.scalars(select(CommunityPost).where(CommunityPost.id == post_id)).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    c = CommunityComment(
        post_id=post_id,
        author_id=current_user.id,
        content=payload.content.strip(),
    )
    db.add(c)
    if post.author_id != current_user.id:
        db.add(
            Notification(
                user_id=post.author_id,
                category="Community",
                title="New comment on your post",
                message=payload.content[:100],
            )
        )
    db.commit()
    db.refresh(c)
    return CommentResponse(
        id=c.id,
        post_id=c.post_id,
        author_id=c.author_id,
        author_name=_name_map(db).get(current_user.id, "SignBridge Member"),
        parent_comment_id=None,
        content=c.content,
        created_at=c.created_at,
    )


@router.post("/comments/{comment_id}/reply", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
def reply_comment(
    comment_id: str,
    payload: CommentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CommentResponse:
    parent = db.scalars(
        select(CommunityComment).where(CommunityComment.id == comment_id)
    ).first()
    if not parent:
        raise HTTPException(status_code=404, detail="Comment not found.")
    reply = CommunityComment(
        post_id=parent.post_id,
        author_id=current_user.id,
        parent_comment_id=parent.id,
        content=payload.content.strip(),
    )
    db.add(reply)
    db.commit()
    db.refresh(reply)
    return CommentResponse(
        id=reply.id,
        post_id=reply.post_id,
        author_id=reply.author_id,
        author_name=_name_map(db).get(current_user.id, "SignBridge Member"),
        parent_comment_id=reply.parent_comment_id,
        content=reply.content,
        created_at=reply.created_at,
    )


@router.post("/users/{user_id}/follow", response_model=MessageResponse)
def follow_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot follow yourself.")
    existing = db.scalars(
        select(CommunityFollow).where(
            CommunityFollow.follower_id == current_user.id,
            CommunityFollow.following_id == user_id,
        )
    ).first()
    if not existing:
        db.add(CommunityFollow(follower_id=current_user.id, following_id=user_id))
        db.add(
            Notification(
                user_id=user_id,
                category="Community",
                title="New Follower",
                message="Someone started following you on SignBridge Community.",
            )
        )
        db.commit()
    return MessageResponse(message="Following user.")


@router.delete("/users/{user_id}/follow", response_model=MessageResponse)
def unfollow_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalars(
        select(CommunityFollow).where(
            CommunityFollow.follower_id == current_user.id,
            CommunityFollow.following_id == user_id,
        )
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
    return MessageResponse(message="Unfollowed user.")


@router.get("/groups", response_model=list[GroupResponse])
def list_groups(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[GroupResponse]:
    groups = list(db.scalars(select(CommunityGroup)).all())
    memberships = list(db.scalars(select(CommunityMembership)).all())
    return [
        GroupResponse(
            id=g.id,
            name=g.name,
            description=g.description,
            is_private=g.is_private,
            members_count=sum(1 for m in memberships if m.group_id == g.id),
            joined=any(
                m.group_id == g.id and m.user_id == current_user.id for m in memberships
            ),
        )
        for g in groups
    ]


@router.post("/groups", response_model=GroupResponse, status_code=status.HTTP_201_CREATED)
def create_group(
    payload: GroupCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GroupResponse:
    grp = CommunityGroup(
        creator_id=current_user.id,
        name=payload.name.strip(),
        description=payload.description.strip(),
        is_private=payload.is_private,
    )
    db.add(grp)
    db.flush()
    db.add(CommunityMembership(user_id=current_user.id, group_id=grp.id))
    db.commit()
    db.refresh(grp)
    return GroupResponse(
        id=grp.id,
        name=grp.name,
        description=grp.description,
        is_private=grp.is_private,
        members_count=1,
        joined=True,
    )


@router.post("/groups/{group_id}/join", response_model=MessageResponse)
def join_group(
    group_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalars(
        select(CommunityMembership).where(
            CommunityMembership.user_id == current_user.id,
            CommunityMembership.group_id == group_id,
        )
    ).first()
    if not existing:
        db.add(CommunityMembership(user_id=current_user.id, group_id=group_id))
        db.commit()
    return MessageResponse(message="Joined group.")


@router.post("/groups/{group_id}/leave", response_model=MessageResponse)
def leave_group(
    group_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalars(
        select(CommunityMembership).where(
            CommunityMembership.user_id == current_user.id,
            CommunityMembership.group_id == group_id,
        )
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
    return MessageResponse(message="Left group.")


@router.get("/events", response_model=list[EventResponse])
def list_events(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EventResponse]:
    events = list(db.scalars(select(CommunityEvent).order_by(CommunityEvent.event_date)).all())
    reg_ids = set(
        db.scalars(
            select(CommunityEventRegistration.event_id).where(
                CommunityEventRegistration.user_id == current_user.id
            )
        ).all()
    )
    return [
        EventResponse(
            id=e.id,
            title=e.title,
            description=e.description,
            event_date=e.event_date,
            location=e.location,
            accessibility_info=e.accessibility_info,
            capacity=e.capacity,
            registered=e.id in reg_ids,
        )
        for e in events
    ]


@router.post("/events", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EventResponse:
    ev = CommunityEvent(
        organizer_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        event_date=payload.event_date,
        location=payload.location.strip(),
        accessibility_info=payload.accessibility_info,
        capacity=payload.capacity,
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return EventResponse(
        id=ev.id,
        title=ev.title,
        description=ev.description,
        event_date=ev.event_date,
        location=ev.location,
        accessibility_info=ev.accessibility_info,
        capacity=ev.capacity,
        registered=False,
    )


@router.post("/events/{event_id}/register", response_model=MessageResponse)
def register_event(
    event_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalars(
        select(CommunityEventRegistration).where(
            CommunityEventRegistration.user_id == current_user.id,
            CommunityEventRegistration.event_id == event_id,
        )
    ).first()
    if not existing:
        db.add(CommunityEventRegistration(user_id=current_user.id, event_id=event_id))
        db.commit()
    return MessageResponse(message="Registered for event.")


@router.post("/posts/{post_id}/save", response_model=MessageResponse)
def save_post(
    post_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalars(
        select(CommunitySavedPost).where(
            CommunitySavedPost.user_id == current_user.id,
            CommunitySavedPost.post_id == post_id,
        )
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return MessageResponse(message="Removed from saved posts.")
    db.add(CommunitySavedPost(user_id=current_user.id, post_id=post_id))
    db.commit()
    return MessageResponse(message="Post saved.")


@router.get("/saved-posts", response_model=list[PostResponse])
def get_saved_posts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PostResponse]:
    saved_ids = list(
        db.scalars(
            select(CommunitySavedPost.post_id).where(
                CommunitySavedPost.user_id == current_user.id
            )
        ).all()
    )
    if not saved_ids:
        return []
    posts = list(
        db.scalars(select(CommunityPost).where(CommunityPost.id.in_(saved_ids))).all()
    )
    names = _name_map(db)
    return [_serialize_post(db, p, current_user.id, names) for p in posts]


@router.post("/reports", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def create_report(
    payload: ReportCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    db.add(
        CommunityReport(
            reporter_id=current_user.id,
            target_type=payload.target_type,
            target_id=payload.target_id,
            reason=payload.reason,
            details=payload.details,
        )
    )
    db.commit()
    return MessageResponse(message="Report submitted for moderation review.")


@router.post("/users/{user_id}/block", response_model=MessageResponse)
def block_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot block yourself.")
    existing = db.scalars(
        select(CommunityBlock).where(
            CommunityBlock.blocker_id == current_user.id,
            CommunityBlock.blocked_id == user_id,
        )
    ).first()
    if not existing:
        db.add(CommunityBlock(blocker_id=current_user.id, blocked_id=user_id))
        db.commit()
    return MessageResponse(message="User blocked.")


@router.delete("/users/{user_id}/block", response_model=MessageResponse)
def unblock_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalars(
        select(CommunityBlock).where(
            CommunityBlock.blocker_id == current_user.id,
            CommunityBlock.blocked_id == user_id,
        )
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
    return MessageResponse(message="User unblocked.")
