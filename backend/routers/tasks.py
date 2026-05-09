from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
import models
import auth as auth_utils
from routers.teams import _require_member

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    team_id: int
    assignee_id: Optional[int] = None
    due_date: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    assignee_id: Optional[int] = None
    due_date: Optional[str] = None


class AssigneeOut(BaseModel):
    id: int
    username: str
    avatar_color: str


class TaskOut(BaseModel):
    id: int
    title: str
    description: str
    status: str
    team_id: int
    creator_id: int
    creator_username: str
    assignee: Optional[AssigneeOut]
    due_date: Optional[str]
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


@router.post("", response_model=TaskOut)
def create_task(req: TaskCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    _require_member(req.team_id, current_user.id, db)
    task = models.Task(
        title=req.title,
        description=req.description or "",
        team_id=req.team_id,
        creator_id=current_user.id,
        assignee_id=req.assignee_id,
        due_date=datetime.fromisoformat(req.due_date) if req.due_date else None,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return _task_out(task)


@router.get("/team/{team_id}", response_model=List[TaskOut])
def list_tasks(team_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    _require_member(team_id, current_user.id, db)
    tasks = db.query(models.Task).filter(models.Task.team_id == team_id).order_by(models.Task.created_at.desc()).all()
    return [_task_out(t) for t in tasks]


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(task_id: int, req: TaskUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    _require_member(task.team_id, current_user.id, db)

    if req.title is not None:
        task.title = req.title
    if req.description is not None:
        task.description = req.description
    if req.status is not None:
        task.status = req.status
    if req.assignee_id is not None:
        task.assignee_id = req.assignee_id
    if req.due_date is not None:
        task.due_date = datetime.fromisoformat(req.due_date)
    task.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(task)
    return _task_out(task)


@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth_utils.get_current_user)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    _require_member(task.team_id, current_user.id, db)
    db.delete(task)
    db.commit()
    return {"ok": True}


def _task_out(t: models.Task) -> dict:
    return {
        "id": t.id,
        "title": t.title,
        "description": t.description,
        "status": t.status.value if hasattr(t.status, "value") else t.status,
        "team_id": t.team_id,
        "creator_id": t.creator_id,
        "creator_username": t.creator.username,
        "assignee": {
            "id": t.assignee.id,
            "username": t.assignee.username,
            "avatar_color": t.assignee.avatar_color,
        } if t.assignee else None,
        "due_date": t.due_date.isoformat() if t.due_date else None,
        "created_at": t.created_at.isoformat(),
        "updated_at": t.updated_at.isoformat(),
    }
