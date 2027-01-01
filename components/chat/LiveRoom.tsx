"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, Clock3, Download, ExternalLink, FileText, FolderOpen, Loader2, MessageCircle, Mic, MicOff, MonitorUp, Pause, PhoneOff, Play, RotateCcw, Search, Send, Settings2, ScreenShare, ShieldCheck, Sparkles, Users, Video, VideoOff, X } from "lucide-react";
import type { ChatMessage } from "@/lib/chat";
import { LIVE_SIGNAL_POLL_MS, iceServers, shouldInitiateOffer, type LiveParticipantInfo, type LiveSignalType } from "@/lib/live-room";
import type { CircleActivity } from "@/lib/study-circles";
import { PdfReader } from "@/components/chat/PdfReader";

type Props = { conversationId: string; roomTitle: string; userId: string; memberNames: Map<string, string>; onClose: () => void };
type Remote = { peerId: string; userId: string; stream: MediaStream | null };
type Phase = "lobby" | "joining" | "live" | "ended";
type Signal = { from: string; type: LiveSignalType; payload: string };

const controlClass = "inline-flex h-12 w-12 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-40";
const panelButtonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition disabled:opacity-50";

function attachStream(element: HTMLVideoElement | null, stream: MediaStream | null) {
  if (element && element.srcObject !== stream) element.srcObject = stream;
}

export function LiveRoom({ conversationId, roomTitle, userId, memberNames, onClose }: Props) {
  const endpoint = `/api/chat/conversations/${conversationId}/live`;
  const circleEndpoint = `/api/chat/conversations/${conversationId}/circle`;
  const [phase, setPhase] = useState<Phase>("lobby");
  const [joinRequested, setJoinRequested] = useState(false);
  const [joinWithMic, setJoinWithMic] = useState(true);
  const [joinWithCamera, setJoinWithCamera] = useState(true);
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [focusSettingsOpen, setFocusSettingsOpen] = useState(false);
  const [focusRunning, setFocusRunning] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [remotes, setRemotes] = useState<Remote[]>([]);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [hasMedia, setHasMedia] = useState({ audio: false, video: false });
  const [docsOpen, setDocsOpen] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);

  const peerIdRef = useRef("");
  const peersRef = useRef(new Map<string, RTCPeerConnection>());
  const mediaRef = useRef<MediaStream | null>(null);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);
  const hangUpRef = useRef<(message?: string) => void>(() => {});

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (!joinRequested) return;
    let ended = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let polling = false;
    let failures = 0;
    const abort = new AbortController();
    const pendingIce = new Map<string, string[]>();
    const peers = peersRef.current;
    setPhase("joining");
    setError("");

    const audioTrack = () => mediaRef.current?.getAudioTracks()[0] ?? null;
    const cameraTrack = () => mediaRef.current?.getVideoTracks()[0] ?? null;
    const outgoingVideoTrack = () => screenTrackRef.current ?? cameraTrack();

    const sendSignal = (to: string, type: LiveSignalType, payload: string) =>
      fetch(`${endpoint}/signals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ peerId: peerIdRef.current, to, type, payload }),
      }).catch(() => undefined);

    const closePeer = (peerId: string) => {
      peers.get(peerId)?.close();
      peers.delete(peerId);
      pendingIce.delete(peerId);
      setRemotes((current) => current.filter((remote) => remote.peerId !== peerId));
    };

    const upsertRemote = (info: LiveParticipantInfo, stream?: MediaStream) => {
      setRemotes((current) => {
        const existing = current.find((remote) => remote.peerId === info.peerId);
        if (!existing) return [...current, { ...info, stream: stream ?? null }];
        if (!stream || existing.stream === stream) return current;
        return current.map((remote) => remote.peerId === info.peerId ? { ...remote, stream } : remote);
      });
    };

    function wirePeer(info: LiveParticipantInfo, pc: RTCPeerConnection) {
      peers.set(info.peerId, pc);
      pc.onicecandidate = (event) => {
        if (event.candidate) void sendSignal(info.peerId, "ice", JSON.stringify(event.candidate));
      };
      pc.ontrack = (event) => {
        const stream = event.streams[0];
        if (stream) upsertRemote(info, stream);
      };
      pc.onconnectionstatechange = () => {
        if (ended || pc.connectionState !== "failed" || peers.get(info.peerId) !== pc) return;
        // The calling side restarts a dropped pair; the other side waits for the new offer.
        closePeer(info.peerId);
        if (shouldInitiateOffer(peerIdRef.current, info.peerId)) void createInitiatorPeer(info);
        else upsertRemote(info);
      };
      upsertRemote(info);
    }

    /** The lower peer id calls first; this side creates the media slots and the offer. */
    async function createInitiatorPeer(info: LiveParticipantInfo) {
      const pc = new RTCPeerConnection({ iceServers: iceServers() });
      wirePeer(info, pc);
      const audio = pc.addTransceiver("audio", { direction: "sendrecv" });
      const video = pc.addTransceiver("video", { direction: "sendrecv" });
      if (audioTrack()) void audio.sender.replaceTrack(audioTrack());
      if (outgoingVideoTrack()) void video.sender.replaceTrack(outgoingVideoTrack());
      try {
        await pc.setLocalDescription(await pc.createOffer());
        if (pc.localDescription) await sendSignal(info.peerId, "offer", JSON.stringify(pc.localDescription));
      } catch {
        closePeer(info.peerId);
      }
    }

    const flushPendingIce = async (peerId: string, pc: RTCPeerConnection) => {
      for (const payload of pendingIce.get(peerId) ?? []) {
        await pc.addIceCandidate(JSON.parse(payload)).catch(() => undefined);
      }
      pendingIce.delete(peerId);
    };

    const handleSignal = async (signal: Signal, roster: LiveParticipantInfo[]) => {
      const { from, type, payload } = signal;
      try {
        if (type === "offer") {
          // An offer may arrive before the roster poll announces the newcomer.
          const info = roster.find((participant) => participant.peerId === from) ?? { peerId: from, userId: "" };
          if (peers.has(from)) closePeer(from); // A fresh offer replaces the dropped pair.
          const pc = new RTCPeerConnection({ iceServers: iceServers() });
          wirePeer(info, pc);
          await pc.setRemoteDescription(JSON.parse(payload));
          for (const transceiver of pc.getTransceivers()) {
            transceiver.direction = "sendrecv";
            const kind = transceiver.receiver.track.kind;
            const track = kind === "audio" ? audioTrack() : kind === "video" ? outgoingVideoTrack() : null;
            if (track) void transceiver.sender.replaceTrack(track);
          }
          await pc.setLocalDescription(await pc.createAnswer());
          if (pc.localDescription) await sendSignal(from, "answer", JSON.stringify(pc.localDescription));
          await flushPendingIce(from, pc);
          return;
        }
        const pc = peers.get(from);
        if (!pc) return;
        if (type === "answer") {
          if (pc.signalingState !== "have-local-offer") return;
          await pc.setRemoteDescription(JSON.parse(payload));
          await flushPendingIce(from, pc);
          return;
        }
        if (pc.remoteDescription) await pc.addIceCandidate(JSON.parse(payload)).catch(() => undefined);
        else pendingIce.set(from, [...(pendingIce.get(from) ?? []), payload]);
      } catch {
        // A malformed or stale signal must not take down the whole call.
      }
    };

    const syncRoster = (roster: LiveParticipantInfo[]) => {
      const present = new Set(roster.map((participant) => participant.peerId));
      for (const peerId of [...peers.keys()]) {
        if (!present.has(peerId)) closePeer(peerId);
      }
      setRemotes((current) => current.filter((remote) => present.has(remote.peerId)));
      for (const participant of roster) {
        if (peers.has(participant.peerId)) continue;
        if (shouldInitiateOffer(peerIdRef.current, participant.peerId)) void createInitiatorPeer(participant);
        else upsertRemote(participant); // Shown as connecting until their offer arrives.
      }
    };

    const hangUp = (message = "") => {
      if (ended) return;
      ended = true;
      if (timer) clearInterval(timer);
      for (const pc of peers.values()) pc.close();
      peers.clear();
      screenTrackRef.current?.stop();
      screenTrackRef.current = null;
      mediaRef.current?.getTracks().forEach((track) => track.stop());
      mediaRef.current = null;
      if (peerIdRef.current) {
        void fetch(endpoint, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ peerId: peerIdRef.current }),
          keepalive: true,
        }).catch(() => undefined);
        peerIdRef.current = "";
      }
      setPhase("ended");
      if (message) setError(message);
    };
    hangUpRef.current = hangUp;

    const poll = async () => {
      if (polling || ended) return;
      polling = true;
      try {
        const response = await fetch(`${endpoint}/signals?peerId=${peerIdRef.current}`, { cache: "no-store", signal: abort.signal });
        if (response.status === 410) {
          hangUp("This seat was taken over by a newer join (for example another tab). Close and rejoin to continue.");
          return;
        }
        if (!response.ok) throw new Error("poll failed");
        const data: { signals: Signal[]; participants: LiveParticipantInfo[] } = await response.json();
        failures = 0;
        setNotice("");
        for (const signal of data.signals) await handleSignal(signal, data.participants);
        if (!ended) syncRoster(data.participants);
      } catch {
        if (!ended && !abort.signal.aborted && ++failures >= 5) {
          setNotice("Connection to the room service is unstable. Trying to stay in the call…");
        }
      } finally {
        polling = false;
      }
    };

    const join = async () => {
      if (typeof RTCPeerConnection === "undefined") {
        hangUp("Live rooms need a modern browser over HTTPS (or localhost).");
        return;
      }
      if (joinWithMic || joinWithCamera) {
        try {
          mediaRef.current = await navigator.mediaDevices.getUserMedia({
            audio: joinWithMic,
            video: joinWithCamera ? { width: { ideal: 640 }, height: { ideal: 480 } } : false,
          });
        } catch {
          if (joinWithMic) {
            try {
              mediaRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
            } catch {
              mediaRef.current = null;
            }
          } else {
            mediaRef.current = null;
          }
        }
      }
      if (ended) {
        mediaRef.current?.getTracks().forEach((track) => track.stop());
        mediaRef.current = null;
        return;
      }
      setLocalStream(mediaRef.current);
      setHasMedia({ audio: Boolean(audioTrack()), video: Boolean(cameraTrack()) });
      setMicOn(Boolean(audioTrack()));
      setCamOn(Boolean(cameraTrack()));
      const response = await fetch(endpoint, { method: "POST", signal: abort.signal }).catch(() => null);
      if (ended) return;
      const data = response?.headers.get("content-type")?.includes("application/json") ? await response.json() : null;
      if (!response?.ok || !data?.peerId) {
        hangUp(data?.error || "Unable to join the live room. Please try again.");
        return;
      }
      peerIdRef.current = data.peerId;
      setPhase("live");
      setError("");
      syncRoster(data.participants as LiveParticipantInfo[]);
      timer = setInterval(() => void poll(), LIVE_SIGNAL_POLL_MS);
    };

    const onPageHide = () => hangUp();
    window.addEventListener("pagehide", onPageHide);
    void join();
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      abort.abort();
      hangUp();
    };
  }, [endpoint, joinRequested, joinWithCamera, joinWithMic]);

  useEffect(() => {
    if (!focusRunning || phase !== "live") return;
    const timer = window.setInterval(() => {
      setFocusSeconds((seconds) => {
        if (seconds > 1) return seconds - 1;
        setFocusRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [focusRunning, phase]);

  const toggleMic = () => {
    const track = mediaRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  };

  const toggleCamera = () => {
    const track = mediaRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCamOn(track.enabled);
  };

  const replaceOutgoingVideo = (track: MediaStreamTrack | null) => {
    for (const pc of peersRef.current.values()) {
      const sender = pc.getTransceivers().find((transceiver) => transceiver.receiver.track.kind === "video")?.sender;
      if (sender) void sender.replaceTrack(track);
    }
  };

  const stopSharing = () => {
    screenTrackRef.current?.stop();
    screenTrackRef.current = null;
    setScreenStream(null);
    setSharing(false);
    replaceOutgoingVideo(mediaRef.current?.getVideoTracks()[0] ?? null);
  };

  const shareScreen = async () => {
    if (sharing) { stopSharing(); return; }
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = display.getVideoTracks()[0];
      if (!track) return;
      screenTrackRef.current = track;
      track.onended = stopSharing;
      setScreenStream(new MediaStream([track]));
      setSharing(true);
      replaceOutgoingVideo(track);
    } catch {
      // The student cancelled the share picker.
    }
  };

  const name = (remoteUserId: string) => memberNames.get(remoteUserId) || "Circle member";
  const selfStream = sharing && screenStream ? screenStream : localStream;
  const selfName = memberNames.get(userId) || "You";
  const focusDisplay = `${String(Math.floor(focusSeconds / 60)).padStart(2, "0")}:${String(focusSeconds % 60).padStart(2, "0")}`;

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col bg-[#10251d] text-white" role="dialog" aria-modal="true" aria-label={`${roomTitle} live study room`}>
      <header className="flex min-h-16 items-center justify-between gap-3 border-b border-white/10 bg-[#0d1d17]/90 px-4 py-3 backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#e8d9b8] text-emerald-950"><BookOpen className="h-5 w-5" /></span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm font-bold sm:text-base">{roomTitle}</h2>
              <span className="hidden rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-200 sm:inline">Private study room</span>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-emerald-100/60"><ShieldCheck className="h-3.5 w-3.5" /> Invitation-only · peer-to-peer media</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {phase === "live" && <span className="hidden items-center gap-1.5 rounded-full bg-white/5 px-3 py-2 text-xs text-emerald-100/70 sm:flex"><Users className="h-4 w-4" /> {remotes.length + 1} seated</span>}
          <button type="button" aria-pressed={docsOpen} onClick={() => setDocsOpen((open) => !open)} className={`${panelButtonClass} ${docsOpen ? "bg-emerald-600 text-white" : "bg-white/10 text-white hover:bg-white/20"}`}><BookOpen className="h-4 w-4" /> Documents</button>
          <button type="button" onClick={() => { hangUpRef.current(); onClose(); }} className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20" aria-label="Close study room"><X className="h-5 w-5" /></button>
        </div>
      </header>

      {notice && <p role="status" className="bg-amber-500/15 px-4 py-2 text-xs text-amber-200">{notice}</p>}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <main className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          {phase === "lobby" && (
            <div className="mx-auto flex min-h-full max-w-5xl items-center py-4">
              <div className="grid w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#f5efe3] text-emerald-950 shadow-2xl shadow-black/20 lg:grid-cols-[1.2fr_.8fr]">
                <div className="relative flex min-h-80 items-end overflow-hidden bg-gradient-to-br from-[#315b48] via-[#1b3b2e] to-[#10271e] p-6 sm:p-9">
                  <div aria-hidden className="absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(165deg,transparent_34%,#d3b47d_35%,#b99157_65%,#856338_66%)]" />
                  <div aria-hidden className="absolute right-10 top-8 h-44 w-32 rounded-t-full bg-[#e8d9b8]/10" />
                  <div className="relative mx-auto mb-14 flex aspect-video w-full max-w-lg items-center justify-center overflow-hidden rounded-3xl border border-white/20 bg-[#0a1712]/80 shadow-2xl">
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#d9c49a] text-4xl font-bold text-emerald-950">{selfName.charAt(0).toUpperCase()}</div>
                    <p className="absolute bottom-4 left-4 rounded-full bg-black/45 px-3 py-1.5 text-xs font-medium text-white">{selfName} · preview</p>
                  </div>
                  <div className="relative ml-[-1rem] hidden -rotate-6 rounded-xl bg-[#f3e4c4] p-4 text-xs font-semibold text-emerald-950 shadow-xl xl:block">
                    <Sparkles className="mb-2 h-4 w-4 text-emerald-700" /> Bring one question.<br /> Leave with clarity.
                  </div>
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-9">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">Your seat is ready</p>
                  <h3 className="mt-2 text-3xl font-bold tracking-tight">Check in, then focus.</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">Choose what to share before entering. You can change your microphone and camera at any time.</p>
                  <div className="mt-6 grid grid-cols-2 gap-2" aria-label="Join settings">
                    <button type="button" aria-pressed={joinWithMic} onClick={() => setJoinWithMic((value) => !value)} className={`min-h-14 rounded-2xl border p-3 text-left text-xs font-bold ${joinWithMic ? "border-emerald-700 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-500"}`}>{joinWithMic ? <Mic className="mb-1 h-4 w-4" /> : <MicOff className="mb-1 h-4 w-4" />}{joinWithMic ? "Mic on" : "Mic off"}</button>
                    <button type="button" aria-pressed={joinWithCamera} onClick={() => setJoinWithCamera((value) => !value)} className={`min-h-14 rounded-2xl border p-3 text-left text-xs font-bold ${joinWithCamera ? "border-emerald-700 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-500"}`}>{joinWithCamera ? <Video className="mb-1 h-4 w-4" /> : <VideoOff className="mb-1 h-4 w-4" />}{joinWithCamera ? "Camera on" : "Camera off"}</button>
                  </div>
                  <button type="button" onClick={() => setJoinRequested(true)} className={`${panelButtonClass} mt-5 w-full bg-emerald-800 py-3 text-white shadow-lg shadow-emerald-950/10 hover:bg-emerald-900`}><BookOpen className="h-4 w-4" /> Enter the room</button>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-700" /> Only accepted members of this cycle can join.</p>
                </div>
              </div>
            </div>
          )}
          {phase === "joining" && (
            <div role="status" className="flex h-full flex-col items-center justify-center gap-3 text-slate-300">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="px-6 text-center text-sm">Finding your seat… browser permission may be requested for your selected devices.</p>
            </div>
          )}
          {phase === "ended" && (
            <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center text-slate-200">
              <p className="text-sm">{error || "You left the live room."}</p>
              <button type="button" onClick={onClose} className={`${panelButtonClass} bg-white text-slate-900 hover:bg-slate-200`}>Back to the circle</button>
            </div>
          )}
          {phase === "live" && (
            <div className="mx-auto grid min-h-full max-w-7xl gap-4 xl:grid-cols-[1fr_280px]">
              <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#e8dcc3] p-4 shadow-2xl shadow-black/20 sm:p-6" aria-label="Study table">
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(170deg,transparent_35%,#b28b56_36%,#7f5a32)] opacity-70" />
                <div className="relative mb-4 flex items-center justify-between gap-3 text-emerald-950">
                  <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-800">At the table</p><h3 className="mt-1 text-lg font-bold">Learn together, without the noise.</h3></div>
                  <span className="rounded-full bg-white/70 px-3 py-1.5 text-xs font-semibold">Room {conversationId.slice(-4).toUpperCase()}</span>
                </div>
                <div className={`relative grid gap-3 ${remotes.length <= 1 ? "md:grid-cols-2" : remotes.length <= 3 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
                  <ParticipantTile videoStream={selfStream} activeVideo={camOn || sharing} label={`${selfName} · you`} muted={!micOn} sharing={sharing} initials={selfName.charAt(0)} />
                  {remotes.map((remote) => (
                    <ParticipantTile key={remote.peerId} videoStream={remote.stream} activeVideo={Boolean(remote.stream)} label={name(remote.userId)} initials={name(remote.userId).charAt(0)} connecting={!remote.stream} />
                  ))}
                  {!remotes.length && (
                    <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-emerald-900/15 bg-white/25 p-5 text-center text-sm text-emerald-950/60">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/60"><Users className="h-6 w-6" /></span>
                      <p><strong className="block text-emerald-950">The table is open.</strong>Other invited students will appear here when they take a seat.</p>
                    </div>
                  )}
                </div>
              </section>
              <aside className="space-y-3" aria-label="Study room tools">
                <section className="rounded-3xl border border-white/10 bg-[#f5efe3] p-4 text-emerald-950">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Clock3 className="h-4 w-4 shrink-0 text-emerald-700" />
                      <p className="truncate text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">Focus cycle</p>
                    </div>
                    <button type="button" onClick={() => setFocusSettingsOpen(true)} aria-label="Open focus timer settings" className="flex h-10 w-10 items-center justify-center rounded-xl text-emerald-800 hover:bg-emerald-100"><Settings2 className="h-4 w-4" /></button>
                  </div>
                  <div className="mt-2 flex items-end justify-center gap-2">
                    <p className="text-center font-mono text-4xl font-bold tracking-tight" aria-live="polite">{focusDisplay}</p>
                    <span className="mb-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">{focusMinutes}m cycle</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => { if (!focusSeconds) setFocusSeconds(focusMinutes * 60); setFocusRunning((running) => !running); }} className={`${panelButtonClass} flex-1 bg-emerald-800 text-white hover:bg-emerald-900`}>{focusRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{focusRunning ? "Pause" : focusSeconds < focusMinutes * 60 ? "Resume" : "Start focus"}</button>
                    <button type="button" onClick={() => { setFocusRunning(false); setFocusSeconds(focusMinutes * 60); }} aria-label="Reset focus cycle" className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-900/10 bg-white text-emerald-900 hover:bg-emerald-50"><RotateCcw className="h-4 w-4" /></button>
                  </div>
                  <p className="mt-2 text-center text-[11px] text-slate-500">{focusSeconds === 0 ? "Cycle complete. Take a short break." : focusRunning ? "Focus cycle in progress." : `${focusMinutes} minutes when you are ready.`}</p>
                </section>
                <LiveChat conversationId={conversationId} userId={userId} memberNames={memberNames} />
              </aside>
            </div>
          )}
        </main>
        {docsOpen && <LiveDocuments circleEndpoint={circleEndpoint} onClose={() => setDocsOpen(false)} />}
        {focusSettingsOpen && (
          <FocusSettings
            minutes={focusMinutes}
            running={focusRunning}
            onClose={() => setFocusSettingsOpen(false)}
            onChange={(minutes) => {
              setFocusMinutes(minutes);
              setFocusSeconds(minutes * 60);
              setFocusSettingsOpen(false);
            }}
          />
        )}
      </div>

      {phase === "live" && (
        <footer className="flex items-center justify-center gap-2 border-t border-white/10 bg-[#0d1d17] px-3 py-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] sm:gap-3">
          <button type="button" onClick={toggleMic} disabled={!hasMedia.audio} aria-pressed={micOn} aria-label={micOn ? "Mute microphone" : "Unmute microphone"} className={`${controlClass} ${micOn ? "bg-white/10 text-white hover:bg-white/20" : "bg-rose-600 text-white"}`}>{micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}</button>
          <button type="button" onClick={toggleCamera} disabled={!hasMedia.video || sharing} aria-pressed={camOn} aria-label={camOn ? "Turn camera off" : "Turn camera on"} className={`${controlClass} ${camOn ? "bg-white/10 text-white hover:bg-white/20" : "bg-rose-600 text-white"}`}>{camOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}</button>
          <button type="button" onClick={() => void shareScreen()} aria-pressed={sharing} aria-label={sharing ? "Stop sharing your screen" : "Share your screen"} className={`${controlClass} ${sharing ? "bg-emerald-600 text-white" : "bg-white/10 text-white hover:bg-white/20"}`}><ScreenShare className="h-5 w-5" /></button>
          <span className="mx-1 h-7 w-px bg-white/10" aria-hidden />
          <button type="button" onClick={() => { hangUpRef.current(); onClose(); }} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-rose-600 px-4 text-sm font-bold text-white hover:bg-rose-700"><PhoneOff className="h-4 w-4" /><span className="hidden sm:inline">Leave room</span><span className="sr-only sm:hidden">Leave room</span></button>
        </footer>
      )}
    </div>
  );
}

function ParticipantTile({ videoStream, activeVideo, label, initials, muted, sharing, connecting }: {
  videoStream: MediaStream | null;
  activeVideo: boolean;
  label: string;
  initials: string;
  muted?: boolean;
  sharing?: boolean;
  connecting?: boolean;
}) {
  return (
    <figure className="relative aspect-video overflow-hidden rounded-3xl border border-white/60 bg-[#173426] shadow-lg">
      {activeVideo && videoStream
        ? <video ref={(element) => attachStream(element, videoStream)} autoPlay playsInline muted={label.endsWith("· you")} className="h-full w-full object-cover" />
        : <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_top,#315f49,#11281d_65%)]">
            {connecting ? <Loader2 className="h-7 w-7 animate-spin text-emerald-200" /> : <span className="flex h-20 w-20 items-center justify-center rounded-full border border-white/20 bg-[#e5d4ae] text-3xl font-bold text-emerald-950 shadow-xl">{initials.toUpperCase()}</span>}
          </div>}
      <figcaption className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
        {sharing && <MonitorUp className="h-3.5 w-3.5 text-emerald-300" />}{muted && <MicOff className="h-3.5 w-3.5 text-rose-300" />}<span className="truncate">{label}</span>
      </figcaption>
    </figure>
  );
}

function FocusSettings({ minutes, running, onClose, onChange }: {
  minutes: number;
  running: boolean;
  onClose: () => void;
  onChange: (minutes: number) => void;
}) {
  const [draft, setDraft] = useState(String(minutes));
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const value = Math.min(120, Math.max(5, Number(draft) || 5));
  return (
    <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); onClose(); }} aria-labelledby="focus-settings-title" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-sm rounded-3xl border-0 bg-[#f5efe3] p-0 text-emerald-950 shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-sm">
      <div className="flex items-start justify-between gap-3 border-b border-emerald-950/10 px-5 py-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Focus timer</p>
          <h3 id="focus-settings-title" className="mt-1 text-lg font-bold">Set your study interval</h3>
        </div>
        <button type="button" onClick={onClose} aria-label="Close focus timer settings" className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-emerald-100"><X className="h-4 w-4" /></button>
      </div>
      <div className="space-y-4 p-5">
        {running && <p role="status" className="rounded-xl bg-amber-100 p-3 text-xs leading-relaxed text-amber-950">Pause the current cycle before changing its duration.</p>}
        <label className="block text-xs font-semibold text-slate-600">
          Custom duration
          <div className="mt-2 flex items-center gap-2">
            <input type="number" min={5} max={120} step={5} value={draft} disabled={running} onChange={(event) => setDraft(event.target.value)} aria-label="Focus length in minutes" className="ui-input !min-h-11 !text-sm !text-emerald-950 disabled:opacity-60" />
            <span className="text-xs text-slate-500">minutes</span>
          </div>
        </label>
        <div className="grid grid-cols-4 gap-2" aria-label="Focus length presets">
          {[15, 25, 45, 60].map((preset) => (
            <button key={preset} type="button" disabled={running} aria-pressed={value === preset} onClick={() => setDraft(String(preset))} className={`min-h-11 rounded-xl text-xs font-bold disabled:opacity-50 ${value === preset ? "bg-emerald-800 text-white" : "border border-emerald-950/10 bg-white text-slate-600 hover:bg-emerald-50"}`}>{preset}m</button>
          ))}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">Choose between 5 and 120 minutes. Changing the duration starts a fresh cycle.</p>
      </div>
      <div className="flex gap-2 border-t border-emerald-950/10 p-4">
        <button type="button" onClick={onClose} className={`${panelButtonClass} flex-1 border border-emerald-950/10 bg-white text-emerald-950 hover:bg-emerald-50`}>Cancel</button>
        <button type="button" disabled={running} onClick={() => onChange(value)} className={`${panelButtonClass} flex-1 bg-emerald-800 text-white hover:bg-emerald-900`}>Use {value} minutes</button>
      </div>
    </dialog>
  );
}

function LiveChat({ conversationId, userId, memberNames }: { conversationId: string; userId: string; memberNames: Map<string, string> }) {
  const endpoint = `/api/chat/conversations/${conversationId}/messages`;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const latestRef = useRef("");
  const shouldFollowRef = useRef(true);

  useEffect(() => {
    const controller = new AbortController();
    let polling = false;

    const mergeMessages = (incoming: ChatMessage[]) => {
      if (!incoming.length) return;
      setMessages((current) => {
        const known = new Set(current.map((message) => message.id));
        return [...current, ...incoming.filter((message) => !known.has(message.id))];
      });
      latestRef.current = [...incoming].at(-1)?.createdAt ?? latestRef.current;
    };

    const load = async (initial = false) => {
      if (polling || document.hidden) return;
      polling = true;
      try {
        const after = initial ? "" : latestRef.current;
        const response = await fetch(`${endpoint}${after ? `?after=${encodeURIComponent(after)}` : ""}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load room chat.");
        if (controller.signal.aborted) return;
        if (initial) {
          const initialMessages = data.messages as ChatMessage[];
          setMessages(initialMessages);
          latestRef.current = initialMessages.at(-1)?.createdAt ?? "";
        } else {
          mergeMessages(data.messages as ChatMessage[]);
        }
        setError("");
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Unable to load room chat.");
      } finally {
        if (!controller.signal.aborted) {
          polling = false;
          setLoading(false);
        }
      }
    };

    void load(true);
    const timer = window.setInterval(() => void load(), 3000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [endpoint]);

  useEffect(() => {
    const list = listRef.current;
    if (list && shouldFollowRef.current) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setText("");
    setSending(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: body }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send this message.");
      const message = data.message as ChatMessage;
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
      latestRef.current = message.createdAt;
      shouldFollowRef.current = true;
    } catch (cause) {
      setText(body);
      setError(cause instanceof Error ? cause.message : "Unable to send this message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="flex min-h-72 flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/5 xl:max-h-[calc(100dvh-25rem)]" aria-label="Live room chat">
      <header className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-200"><MessageCircle className="h-4 w-4" /> Room chat</p>
          <p className="mt-1 text-[10px] text-emerald-50/45">Private to accepted cycle members</p>
        </div>
        <span className="rounded-full bg-emerald-400/10 px-2 py-1 text-[10px] font-bold text-emerald-200">Live</span>
      </header>
      <div ref={listRef} onScroll={(event) => {
        const list = event.currentTarget;
        shouldFollowRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < 50;
      }} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3" aria-live="polite">
        {loading ? (
          <p role="status" className="flex items-center justify-center gap-2 py-8 text-xs text-emerald-50/50"><Loader2 className="h-4 w-4 animate-spin" /> Loading messages</p>
        ) : messages.length === 0 ? (
          <div className="flex h-full min-h-32 flex-col items-center justify-center px-3 text-center">
            <MessageCircle className="h-7 w-7 text-emerald-300/60" />
            <p className="mt-2 text-xs font-semibold text-white">Start the side conversation</p>
            <p className="mt-1 text-[11px] text-emerald-50/45">Share links, quick answers, or what you&apos;re working on.</p>
          </div>
        ) : messages.map((message) => {
          const mine = message.senderId === userId;
          return (
            <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[88%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${mine ? "rounded-br-sm bg-emerald-600 text-white" : "rounded-bl-sm bg-white/10 text-emerald-50/90"}`}>
                {!mine && <p className="mb-0.5 text-[10px] font-bold text-emerald-300">{memberNames.get(message.senderId) || "Circle member"}</p>}
                <p className="whitespace-pre-wrap break-words">{message.deleted ? "Message deleted" : message.text}</p>
                <p className={`mt-1 text-right text-[9px] ${mine ? "text-emerald-100/65" : "text-emerald-50/35"}`}>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
              </div>
            </div>
          );
        })}
      </div>
      {error && <p role="alert" className="border-t border-amber-200/10 bg-amber-300/10 px-3 py-2 text-[11px] text-amber-200">{error}</p>}
      <form onSubmit={send} className="flex items-end gap-2 border-t border-white/10 p-2.5">
        <textarea
          rows={1}
          value={text}
          maxLength={2000}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          aria-label="Message the room"
          placeholder="Message the room…"
          className="max-h-24 min-h-11 flex-1 resize-none rounded-xl border border-white/10 bg-black/10 px-3 py-2.5 text-xs text-white outline-none placeholder:text-emerald-50/35 focus:border-emerald-400"
        />
        <button type="submit" disabled={!text.trim() || sending} aria-label="Send room message" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white disabled:opacity-40"><Send className="h-4 w-4" /></button>
      </form>
    </section>
  );
}

function LiveDocuments({ circleEndpoint, onClose }: { circleEndpoint: string; onClose: () => void }) {
  const [resources, setResources] = useState<CircleActivity[]>([]);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | "document" | "link">("all");
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reading, setReading] = useState<CircleActivity | null>(null);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(`${circleEndpoint}?kind=resource`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load the resource shelf.");
        if (!controller.signal.aborted) {
          const available = (data.activities as CircleActivity[]).filter((activity) => activity.document || activity.url);
          setResources(available);
          setSelectedId((current) => current || available[0]?.id || "");
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Unable to load the resource shelf.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [circleEndpoint]);

  const download = async (activity: CircleActivity) => {
    if (!activity.document) return;
    setBusyId(activity.id);
    try {
      const response = await fetch(`${circleEndpoint}/${activity.id}/document`, { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to download this document. Please try again.");
      const href = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = href;
      link.download = activity.document.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to download this document.");
    } finally {
      setBusyId("");
    }
  };

  const visible = resources.filter((resource) => {
    const matchesKind = kind === "all" || (kind === "document" ? Boolean(resource.document) : !resource.document);
    const matchesQuery = `${resource.title} ${resource.document?.name ?? resource.url ?? ""}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesKind && matchesQuery;
  });
  const selected = resources.find((resource) => resource.id === selectedId) ?? visible[0] ?? null;
  const documentCount = resources.filter((resource) => resource.document).length;
  const linkCount = resources.length - documentCount;

  return (
    <aside className="absolute inset-y-0 right-0 z-20 flex w-full max-w-xl flex-col border-l border-white/10 bg-[#0d1d17] text-white shadow-2xl shadow-black/40 sm:max-w-2xl" aria-label="Live resource workspace">
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">Study desk</p>
          <h3 className="mt-1 text-base font-bold">Documents & links</h3>
          <p className="mt-1 text-xs text-emerald-50/50">{resources.length} shared {resources.length === 1 ? "resource" : "resources"} · stays open beside the call</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close documents" className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10"><X className="h-4 w-4" /></button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search shared resources" placeholder="Search notes, files or links" className="min-h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-emerald-50/35 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20" />
        </div>
        <div className="flex gap-2" aria-label="Filter shared resources">
          {([
            ["all", "All", resources.length],
            ["document", "Documents", documentCount],
            ["link", "Links", linkCount],
          ] as const).map(([value, label, count]) => (
            <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)} className={`min-h-10 rounded-xl px-3 text-xs font-bold ${kind === value ? "bg-emerald-600 text-white" : "bg-white/5 text-emerald-50/60 hover:bg-white/10"}`}>{label} <span className="ml-1 opacity-70">{count}</span></button>
          ))}
        </div>
        {error && <p role="alert" className="text-sm text-amber-300">{error}</p>}
        {loading ? (
          <p role="status" className="flex items-center gap-2 text-sm text-slate-300"><Loader2 className="h-4 w-4 animate-spin" /> Loading resources…</p>
        ) : !resources.length ? (
          <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
            <FolderOpen className="mx-auto h-9 w-9 text-emerald-300/60" />
            <p className="mt-3 text-sm font-semibold">Your study desk is empty</p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-50/50">Pin PDFs, DOCX files or useful links from the Circle board before or during the session.</p>
          </div>
        ) : !visible.length ? (
          <p className="rounded-xl bg-white/5 p-4 text-center text-sm text-emerald-50/50">No resources match this search.</p>
        ) : (
          <div className="grid gap-3">
            {visible.map((resource) => {
              const active = selected?.id === resource.id;
              const isPdf = resource.document?.contentType === "application/pdf";
              return (
                <article key={resource.id} className={`rounded-2xl border p-3 transition ${active ? "border-emerald-400 bg-emerald-400/10" : "border-white/10 bg-white/5"}`}>
                  <button type="button" onClick={() => setSelectedId(resource.id)} className="flex min-h-14 w-full items-start gap-3 text-left">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${resource.document ? "bg-amber-100/10 text-amber-200" : "bg-emerald-100/10 text-emerald-200"}`}>{resource.document ? <FileText className="h-5 w-5" /> : <ExternalLink className="h-5 w-5" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-bold">{resource.title}</span>
                      <span className="mt-1 block truncate text-xs text-emerald-50/45">{resource.document ? `${resource.document.name} · ${(resource.document.size / (1024 * 1024)).toFixed(2)} MB` : resource.url}</span>
                    </span>
                    {active && <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-300" />}
                  </button>
                  {active && (
                    <div className="mt-3 border-t border-white/10 pt-3">
                      {resource.description && <p className="mb-3 text-xs leading-relaxed text-emerald-50/60">{resource.description}</p>}
                      <div className="flex flex-wrap gap-2">
                        {isPdf && <button type="button" onClick={() => setReading(resource)} className={`${panelButtonClass} bg-emerald-600 text-white hover:bg-emerald-700`}><BookOpen className="h-4 w-4" /> Read PDF</button>}
                        {resource.document && <button type="button" disabled={busyId === resource.id} onClick={() => void download(resource)} className={`${panelButtonClass} bg-white/10 text-white hover:bg-white/20`}><Download className="h-4 w-4" />{busyId === resource.id ? "Preparing…" : "Download"}</button>}
                        {!resource.document && <a href={resource.url} target="_blank" rel="noopener noreferrer" className={`${panelButtonClass} bg-white/10 text-emerald-200 hover:bg-white/20`}><ExternalLink className="h-4 w-4" /> Open link</a>}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        <p className="text-xs text-slate-500">Files are not virus-scanned. Open only files you trust.</p>
      </div>
      {reading?.document && <PdfReader key={reading.id} url={`${circleEndpoint}/${reading.id}/document`} name={reading.document.name} onClose={() => setReading(null)} />}
    </aside>
  );
}
