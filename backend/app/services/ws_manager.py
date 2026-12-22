from collections import defaultdict
from fastapi import WebSocket


class ConnectionManager:
    """In-memory WebSocket connection manager scoped by conversation_id."""

    def __init__(self) -> None:
        self._rooms: dict[str, list[WebSocket]] = defaultdict(list)

    async def connect(self, conversation_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._rooms[conversation_id].append(websocket)

    def disconnect(self, conversation_id: str, websocket: WebSocket) -> None:
        if websocket in self._rooms[conversation_id]:
            self._rooms[conversation_id].remove(websocket)

    async def broadcast(self, conversation_id: str, payload: dict) -> None:
        for ws in list(self._rooms[conversation_id]):
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(conversation_id, ws)


ws_manager = ConnectionManager()
