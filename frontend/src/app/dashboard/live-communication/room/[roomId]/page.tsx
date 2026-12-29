"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Camera,
  CameraOff,
  Copy,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Send,
  Subtitles,
} from "lucide-react";
import { API_BASE_URL, apiFetch } from "@/lib/api";

interface ChatMessage {
  id: string;
  sender: string;
  text: string;
}

export default function VideoRoomPage() {
  const params = useParams<{ roomId: string }>();
  const roomId = params.roomId;
  const router = useRouter();

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [status, setStatus] = useState("Connecting...");
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    let active = true;

    Promise.all([
      apiFetch(`/api/video-meetings/${roomId}`),
      apiFetch<{ iceServers: RTCIceServer[] }>("/api/video-meetings/ice-config"),
    ])
      .then(([, ice]) => {
        if (!active) return;
        const pc = new RTCPeerConnection(ice);
        pcRef.current = pc;

        pc.ontrack = (ev) => {
          if (remoteVideoRef.current && ev.streams[0]) {
            remoteVideoRef.current.srcObject = ev.streams[0];
          }
        };

        const wsUrl = API_BASE_URL.replace(/^http/, "ws") + `/api/ws/video/${roomId}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => setStatus("Connected to room");
        ws.onclose = () => setStatus("Disconnected");
        ws.onmessage = async (event) => {
          const data = JSON.parse(event.data);
          if (data.type === "chat" && data.text) {
            setChatMessages((prev) => [
              ...prev,
              { id: crypto.randomUUID(), sender: data.sender_id ?? "Peer", text: data.text },
            ]);
          } else if (data.type === "offer" && pcRef.current) {
            await pcRef.current.setRemoteDescription(data.offer);
            const ans = await pcRef.current.createAnswer();
            await pcRef.current.setLocalDescription(ans);
            ws.send(JSON.stringify({ type: "answer", answer: ans }));
          } else if (data.type === "answer" && pcRef.current) {
            await pcRef.current.setRemoteDescription(data.answer);
          } else if (data.type === "ice-candidate" && pcRef.current && data.candidate) {
            await pcRef.current.addIceCandidate(data.candidate);
          }
        };

        pc.onicecandidate = (ev) => {
          if (ev.candidate && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ice-candidate", candidate: ev.candidate }));
          }
        };
      })
      .catch(() => router.push("/dashboard/live-communication"));

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      pcRef.current?.close();
      wsRef.current?.close();
    };
  }, [roomId, router]);

  const toggleMedia = async (wantCam: boolean, wantMic: boolean) => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (!wantCam && !wantMic) {
      setCamOn(false);
      setMicOn(false);
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: wantCam,
        audio: wantMic,
      });
      streamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      stream.getTracks().forEach((track) => pcRef.current?.addTrack(track, stream));
      setCamOn(wantCam);
      setMicOn(wantMic);
    } catch {
      setStatus("Camera/Microphone permission denied or unavailable.");
    }
  };

  const shareScreen = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = screenStream.getVideoTracks()[0];
      if (track && pcRef.current) {
        pcRef.current.addTrack(track, screenStream);
      }
    } catch {
      // User cancelled screen share
    }
  };

  const createInvite = async () => {
    const res = await apiFetch<{ invitation_token: string }>(
      `/api/video-meetings/${roomId}/invitations`,
      { method: "POST" }
    );
    setInviteToken(res.invitation_token);
  };

  const sendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: "chat", text: chatInput.trim() }));
    setChatInput("");
  };

  const endCall = async () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    await apiFetch(`/api/video-meetings/${roomId}/leave`, { method: "POST" });
    router.push("/dashboard/live-communication");
  };

  return (
    <div id="main-content" className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm">Room: {roomId.slice(0, 8)}</span>
          <span className="text-xs text-muted-foreground">{status}</span>
        </div>
        <button
          type="button"
          onClick={createInvite}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold"
        >
          <Copy className="h-3.5 w-3.5" />
          <span>{inviteToken ? `Token: ${inviteToken.slice(0, 10)}...` : "Generate Invite"}</span>
        </button>
      </header>

      <main className="grid flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-border bg-black/90">
            <video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-cover" />
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute bottom-4 right-4 h-28 w-40 rounded-2xl border border-white/20 bg-black object-cover"
            />
            {captionsOn && (
              <div className="absolute bottom-4 left-4 rounded-xl bg-black/75 px-3 py-1.5 text-xs text-white">
                Live Captions Enabled
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-border bg-card p-3">
            <button
              type="button"
              onClick={() => toggleMedia(!camOn, micOn)}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {camOn ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />}
              <span>{camOn ? "Cam On" : "Cam Off"}</span>
            </button>
            <button
              type="button"
              onClick={() => toggleMedia(camOn, !micOn)}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              <span>{micOn ? "Mic On" : "Mic Off"}</span>
            </button>
            <button
              type="button"
              onClick={shareScreen}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <MonitorUp className="h-4 w-4" />
              <span>Share Screen</span>
            </button>
            <button
              type="button"
              onClick={() => setCaptionsOn((c) => !c)}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Subtitles className="h-4 w-4" />
              <span>Captions</span>
            </button>
            <button
              type="button"
              onClick={endCall}
              className="rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <PhoneOff className="h-4 w-4" />
              <span>End Call</span>
            </button>
          </div>
        </div>

        {/* In-Call Text Chat */}
        <aside className="flex flex-col rounded-3xl border border-border bg-card p-4 lg:col-span-4">
          <h2 className="font-bold text-sm pb-2 border-b border-border">In-Call Chat</h2>
          <div className="flex-1 space-y-2 overflow-y-auto py-3">
            {chatMessages.map((m) => (
              <div key={m.id} className="rounded-xl bg-background p-2.5 text-xs">
                <p className="font-semibold text-primary">{m.sender.slice(0, 8)}</p>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
          <form onSubmit={sendChat} className="flex gap-2 pt-2 border-t border-border">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type message..."
              className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="rounded-xl bg-primary px-3 py-2 text-primary-foreground"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      </main>
    </div>
  );
}
