"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Download, FileText, Loader2, Mic, MicOff, MonitorUp, PhoneOff, ScreenShare, Users, Video, VideoOff, X } from "lucide-react";
import { LIVE_SIGNAL_POLL_MS, iceServers, shouldInitiateOffer, type LiveParticipantInfo, type LiveSignalType } from "@/lib/live-room";
import type { CircleActivity } from "@/lib/study-circles";
import { PdfReader } from "@/components/chat/PdfReader";

type Props = { conversationId: string; userId: string; memberNames: Map<string, string>; onClose: () => void };
type Remote = { peerId: string; userId: string; stream: MediaStream | null };
type Phase = "joining" | "live" | "ended";
type Signal = { from: string; type: LiveSignalType; payload: string };

const controlClass = "inline-flex h-12 w-12 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-40";
const panelButtonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition disabled:opacity-50";

function attachStream(element: HTMLVideoElement | null, stream: MediaStream | null) {
  if (element && element.srcObject !== stream) element.srcObject = stream;
}

export function LiveRoom({ conversationId, userId, memberNames, onClose }: Props) {
  const endpoint = `/api/chat/conversations/${conversationId}/live`;
  const circleEndpoint = `/api/chat/conversations/${conversationId}/circle`;
  const [phase, setPhase] = useState<Phase>("joining");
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
    let ended = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let polling = false;
    let failures = 0;
    const abort = new AbortController();
    const pendingIce = new Map<string, string[]>();
    const peers = peersRef.current;
    // A remount (dev StrictMode) must restart from the joining screen.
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
      if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") {
        hangUp("Live rooms need a modern browser over HTTPS (or localhost).");
        return;
      }
      try {
        mediaRef.current = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { width: { ideal: 640 }, height: { ideal: 480 } },
        });
      } catch {
        try {
          mediaRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch {
          mediaRef.current = null; // Joining to watch and listen is still useful.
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
  }, [endpoint]);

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

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950" role="dialog" aria-modal="true" aria-label="Live study room">
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-white">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">Live study room</h2>
          <p className="flex items-center gap-1 text-xs text-slate-400"><Users className="h-3.5 w-3.5" /> {remotes.length + (phase === "live" ? 1 : 0)} in the room · audio and video stay between participants</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" aria-pressed={docsOpen} onClick={() => setDocsOpen((open) => !open)} className={`${panelButtonClass} ${docsOpen ? "bg-emerald-600 text-white" : "bg-white/10 text-white hover:bg-white/20"}`}><BookOpen className="h-4 w-4" /> Documents</button>
          <button type="button" onClick={() => { hangUpRef.current(); onClose(); }} className={`${panelButtonClass} bg-rose-600 text-white hover:bg-rose-700`}><PhoneOff className="h-4 w-4" /> Leave</button>
        </div>
      </header>

      {notice && <p role="status" className="bg-amber-500/15 px-4 py-2 text-xs text-amber-200">{notice}</p>}

      <div className="relative flex min-h-0 flex-1">
        <main className="min-h-0 flex-1 overflow-y-auto p-3">
          {phase === "joining" && (
            <div role="status" className="flex h-full flex-col items-center justify-center gap-3 text-slate-300">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="px-6 text-center text-sm">Joining the live room… allow microphone and camera access to be seen and heard.</p>
            </div>
          )}
          {phase === "ended" && (
            <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center text-slate-200">
              <p className="text-sm">{error || "You left the live room."}</p>
              <button type="button" onClick={onClose} className={`${panelButtonClass} bg-white text-slate-900 hover:bg-slate-200`}>Back to the circle</button>
            </div>
          )}
          {phase === "live" && (
            <div className={`grid gap-3 ${remotes.length <= 3 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
              <figure className="relative aspect-video overflow-hidden rounded-2xl bg-slate-900">
                <video ref={(el) => attachStream(el, selfStream)} autoPlay playsInline muted className={`h-full w-full object-cover ${camOn || sharing ? "" : "hidden"}`} />
                {!camOn && !sharing && <span aria-hidden className="flex h-full items-center justify-center text-3xl font-bold text-slate-600">{(memberNames.get(userId) || "You").charAt(0)}</span>}
                <figcaption className="absolute bottom-2 left-2 flex items-center gap-1 rounded-lg bg-black/60 px-2 py-1 text-xs text-white">
                  {sharing && <MonitorUp className="h-3 w-3 text-emerald-400" />}{!micOn && <MicOff className="h-3 w-3 text-rose-400" />} You{sharing ? " · sharing" : ""}
                </figcaption>
              </figure>
              {remotes.map((remote) => (
                <figure key={remote.peerId} className="relative aspect-video overflow-hidden rounded-2xl bg-slate-900">
                  {remote.stream
                    ? <video ref={(el) => attachStream(el, remote.stream)} autoPlay playsInline className="h-full w-full object-cover" />
                    : <span role="status" className="flex h-full flex-col items-center justify-center gap-2 text-xs text-slate-400"><Loader2 className="h-5 w-5 animate-spin" /> Connecting…</span>}
                  <figcaption className="absolute bottom-2 left-2 rounded-lg bg-black/60 px-2 py-1 text-xs text-white">{name(remote.userId)}</figcaption>
                </figure>
              ))}
              {!remotes.length && (
                <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 p-4 text-center text-sm text-slate-400">
                  <Users className="h-6 w-6" /> You&apos;re the first one here. Others can join from the Study Circle tab.
                </div>
              )}
            </div>
          )}
        </main>
        {docsOpen && <LiveDocuments circleEndpoint={circleEndpoint} onClose={() => setDocsOpen(false)} />}
      </div>

      {phase === "live" && (
        <footer className="flex items-center justify-center gap-3 border-t border-white/10 px-4 py-3">
          <button type="button" onClick={toggleMic} disabled={!hasMedia.audio} aria-pressed={micOn} aria-label={micOn ? "Mute microphone" : "Unmute microphone"} className={`${controlClass} ${micOn ? "bg-white/10 text-white hover:bg-white/20" : "bg-rose-600 text-white"}`}>
            {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </button>
          <button type="button" onClick={toggleCamera} disabled={!hasMedia.video || sharing} aria-pressed={camOn} aria-label={camOn ? "Turn camera off" : "Turn camera on"} className={`${controlClass} ${camOn ? "bg-white/10 text-white hover:bg-white/20" : "bg-rose-600 text-white"}`}>
            {camOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
          </button>
          <button type="button" onClick={() => void shareScreen()} aria-pressed={sharing} aria-label={sharing ? "Stop sharing your screen" : "Share your screen"} className={`${controlClass} ${sharing ? "bg-emerald-600 text-white" : "bg-white/10 text-white hover:bg-white/20"}`}>
            <ScreenShare className="h-5 w-5" />
          </button>
        </footer>
      )}
    </div>
  );
}

function LiveDocuments({ circleEndpoint, onClose }: { circleEndpoint: string; onClose: () => void }) {
  const [resources, setResources] = useState<CircleActivity[]>([]);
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
        if (!controller.signal.aborted) setResources((data.activities as CircleActivity[]).filter((activity) => activity.document || activity.url));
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

  return (
    <aside className="absolute inset-y-0 right-0 z-10 flex w-full max-w-sm flex-col border-l border-white/10 bg-slate-900 text-white" aria-label="Circle documents">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <h3 className="text-sm font-semibold">Resource shelf</h3>
        <button type="button" onClick={onClose} aria-label="Close documents" className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10"><X className="h-4 w-4" /></button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {error && <p role="alert" className="text-sm text-amber-300">{error}</p>}
        {loading ? (
          <p role="status" className="flex items-center gap-2 text-sm text-slate-300"><Loader2 className="h-4 w-4 animate-spin" /> Loading resources…</p>
        ) : !resources.length ? (
          <p className="text-sm text-slate-400">No documents or links on the shelf yet. Pin resources from the Study Circle tab.</p>
        ) : resources.map((resource) => (
          <div key={resource.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="flex items-start gap-2 break-words text-sm font-semibold"><FileText className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{resource.title}</p>
            {resource.document ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {resource.document.contentType === "application/pdf" && (
                  <button type="button" onClick={() => setReading(resource)} className={`${panelButtonClass} bg-emerald-600 text-white hover:bg-emerald-700`}><BookOpen className="h-4 w-4" /> Read</button>
                )}
                <button type="button" disabled={busyId === resource.id} onClick={() => void download(resource)} className={`${panelButtonClass} bg-white/10 text-white hover:bg-white/20`}><Download className="h-4 w-4" /> Download</button>
              </div>
            ) : (
              <a href={resource.url} target="_blank" rel="noopener noreferrer" className={`${panelButtonClass} mt-2 bg-white/10 text-emerald-300 hover:bg-white/20`}>Open link</a>
            )}
          </div>
        ))}
        <p className="text-xs text-slate-500">Files are not virus-scanned. Open only files you trust.</p>
      </div>
      {reading?.document && <PdfReader key={reading.id} url={`${circleEndpoint}/${reading.id}/document`} name={reading.document.name} onClose={() => setReading(null)} />}
    </aside>
  );
}
