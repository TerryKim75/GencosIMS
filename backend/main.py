from datetime import datetime
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import json

from database import engine, get_db
import models
from models import Base
from routers import auth, teams, channels, tasks
from ws_manager import manager
from auth import decode_token

Base.metadata.create_all(bind=engine)

app = FastAPI(title="GencosIMS – Team Collaboration")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(teams.router)
app.include_router(channels.router)
app.include_router(tasks.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


# ── WebSocket chat ────────────────────────────────────────────────────────────

def _auth_ws(token: str, db: Session) -> models.User:
    try:
        payload = decode_token(token)
        user_id = int(payload.get("sub"))
    except Exception:
        return None
    return db.query(models.User).filter(models.User.id == user_id).first()


@app.websocket("/ws/channel/{channel_id}")
async def websocket_channel(
    websocket: WebSocket,
    channel_id: int,
    token: str = Query(...),
    db: Session = Depends(get_db),
):
    user = _auth_ws(token, db)
    if not user:
        await websocket.close(code=4001)
        return

    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        await websocket.close(code=4004)
        return

    # verify membership
    assoc = db.query(models.TeamMember).filter_by(team_id=channel.team_id, user_id=user.id).first()
    if not assoc:
        await websocket.close(code=4003)
        return

    await manager.connect(websocket, channel_id, user.id, user.username, user.avatar_color)

    # notify others
    await manager.broadcast(channel_id, {
        "type": "system",
        "text": f"{user.username} joined",
    })

    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)

            if data.get("type") == "message":
                content = data.get("content", "").strip()
                if not content:
                    continue

                # persist
                msg = models.Message(
                    content=content,
                    channel_id=channel_id,
                    author_id=user.id,
                )
                db.add(msg)
                db.commit()
                db.refresh(msg)

                await manager.broadcast(channel_id, {
                    "type": "message",
                    "id": msg.id,
                    "content": msg.content,
                    "author_id": user.id,
                    "author_username": user.username,
                    "author_color": user.avatar_color,
                    "created_at": msg.created_at.isoformat(),
                    "edited": False,
                })

            elif data.get("type") == "typing":
                await manager.broadcast(channel_id, {
                    "type": "typing",
                    "username": user.username,
                    "user_id": user.id,
                })

    except WebSocketDisconnect:
        manager.disconnect(websocket, channel_id)
        await manager.broadcast(channel_id, {
            "type": "system",
            "text": f"{user.username} left",
        })
