import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
import models
import auth as auth_utils

router = APIRouter(prefix="/api/teams", tags=["teams"])


class TeamCreate(BaseModel):
    name: str
    description: Optional[str] = ""


class MemberOut(BaseModel):
    id: int
    username: str
    email: str
    avatar_color: str
    role: str

    class Config:
        from_attributes = True


class TeamOut(BaseModel):
    id: int
    name: str
    description: str
    invite_code: str
    members: List[MemberOut] = []

    class Config:
        from_attributes = True


def _member_role(team: models.Team, user_id: int) -> str:
    from sqlalchemy import text
    db = None
    # role is stored in association table — fetch via raw query in get_team helper
    return "member"


@router.post("", response_model=TeamOut)
def create_team(req: TeamCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    team = models.Team(
        name=req.name,
        description=req.description or "",
        invite_code=secrets.token_urlsafe(8),
    )
    db.add(team)
    db.flush()

    assoc = models.TeamMember(team_id=team.id, user_id=current_user.id, role="owner")
    db.add(assoc)
    db.commit()
    db.refresh(team)
    return _enrich_team(team, db)


@router.get("", response_model=List[TeamOut])
def list_teams(db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    teams = db.query(models.Team).join(models.TeamMember).filter(models.TeamMember.user_id == current_user.id).all()
    return [_enrich_team(t, db) for t in teams]


@router.get("/{team_id}", response_model=TeamOut)
def get_team(team_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    team = _require_member(team_id, current_user.id, db)
    return _enrich_team(team, db)


@router.post("/join")
def join_team(invite_code: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    team = db.query(models.Team).filter(models.Team.invite_code == invite_code).first()
    if not team:
        raise HTTPException(status_code=404, detail="Invalid invite code")

    existing = db.query(models.TeamMember).filter_by(team_id=team.id, user_id=current_user.id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already a member")

    assoc = models.TeamMember(team_id=team.id, user_id=current_user.id, role="member")
    db.add(assoc)

    # Create default general channel if first join
    db.commit()
    db.refresh(team)
    return _enrich_team(team, db)


@router.delete("/{team_id}/members/{user_id}")
def remove_member(team_id: int, user_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    _require_owner(team_id, current_user.id, db)
    assoc = db.query(models.TeamMember).filter_by(team_id=team_id, user_id=user_id).first()
    if not assoc:
        raise HTTPException(status_code=404, detail="Member not found")
    db.delete(assoc)
    db.commit()
    return {"ok": True}


# ── helpers ──────────────────────────────────────────────────────────────────

def _require_member(team_id: int, user_id: int, db: Session) -> models.Team:
    team = db.query(models.Team).filter(models.Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    assoc = db.query(models.TeamMember).filter_by(team_id=team_id, user_id=user_id).first()
    if not assoc:
        raise HTTPException(status_code=403, detail="Not a member of this team")
    return team


def _require_owner(team_id: int, user_id: int, db: Session) -> models.Team:
    team = db.query(models.Team).filter(models.Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    assoc = db.query(models.TeamMember).filter_by(team_id=team_id, user_id=user_id).first()
    if not assoc or assoc.role != "owner":
        raise HTTPException(status_code=403, detail="Owner permission required")
    return team


def _enrich_team(team: models.Team, db: Session) -> dict:
    assocs = db.query(models.TeamMember).filter_by(team_id=team.id).all()
    role_map = {a.user_id: a.role for a in assocs}
    members = []
    for user in team.members:
        members.append({
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "avatar_color": user.avatar_color,
            "role": role_map.get(user.id, "member"),
        })
    return {
        "id": team.id,
        "name": team.name,
        "description": team.description,
        "invite_code": team.invite_code,
        "members": members,
    }
