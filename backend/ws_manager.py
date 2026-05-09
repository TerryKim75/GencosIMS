from collections import defaultdict
from typing import Dict, List
from fastapi import WebSocket
import json


class ConnectionManager:
    def __init__(self):
        # channel_id -> list of (websocket, user_id, username, color)
        self.rooms: Dict[int, List[dict]] = defaultdict(list)

    async def connect(self, websocket: WebSocket, channel_id: int, user_id: int, username: str, color: str):
        await websocket.accept()
        self.rooms[channel_id].append({"ws": websocket, "user_id": user_id, "username": username, "color": color})

    def disconnect(self, websocket: WebSocket, channel_id: int):
        self.rooms[channel_id] = [c for c in self.rooms[channel_id] if c["ws"] != websocket]

    async def broadcast(self, channel_id: int, data: dict):
        dead = []
        for conn in self.rooms[channel_id]:
            try:
                await conn["ws"].send_text(json.dumps(data))
            except Exception:
                dead.append(conn)
        for d in dead:
            self.rooms[channel_id].remove(d)


manager = ConnectionManager()
