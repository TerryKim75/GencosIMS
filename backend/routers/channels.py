from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
from database import get_db
import models
import auth as auth_utils
from routers.teams import _require_member

router = APIRouter(prefix="/api/channels", tags=["channels"])


class ChannelCreate(BaseModel):
    name: str
    team_id: int


class ChannelOut(BaseModel):
    id: int
    name: str
    team_id: int

    class Config:
        from_attributes = True


class MessageOut(BaseModel):
    id: int
    content: str
    channel_id: int
    author_id: int
    author_username: str
    author_color: str
    created_at: str
    edited: bool

    class Config:
        from_attributes = True


@router.post("", response_model=ChannelOut)
def create_channel(req: ChannelCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    _require_member(req.team_id, current_user.id, db)
    channel = models.Channel(name=req.name, team_id=req.team_id)
    db.add(channel)
    db.commit()
    db.refresh(channel)
    return channel


@router.get("/team/{team_id}", response_model=List[ChannelOut])
def list_channels(team_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    _require_member(team_id, current_user.id, db)
    return db.query(models.Channel).filter(models.Channel.team_id == team_id).all()


@router.get("/{channel_id}/messages", response_model=List[MessageOut])
def get_messages(channel_id: int, limit: int = 50, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")
    _require_member(channel.team_id, current_user.id, db)

    msgs = (
        db.query(models.Message)
        .filter(models.Message.channel_id == channel_id)
        .order_by(models.Message.created_at.desc())
        .limit(limit)
        .all()
    )
    return [_msg_out(m) for m in reversed(msgs)]


def _msg_out(m: models.Message) -> dict:
    return {
        "id": m.id,
        "content": m.content,
        "channel_id": m.channel_id,
        "author_id": m.author_id,
        "author_username": m.author.username,
        "author_color": m.author.avatar_color,
        "created_at": m.created_at.isoformat(),
        "edited": m.edited,
    }
