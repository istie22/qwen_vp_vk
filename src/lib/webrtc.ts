/* ── WebRTC-сигналинг КРОТа: offer/answer одной строкой ─────── */

const STUN_CONF: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
  iceTransportPolicy: "all",
};

/** base64url без паддинга — строка короче и безопасна для URL/мессенджеров */
function encodeSdp(sdp: string): string {
  return btoa(unescape(encodeURIComponent(sdp)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeSdp(b64: string): string {
  const s = b64.trim().replace(/-/g, "+").replace(/_/g, "/");
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  return decodeURIComponent(escape(atob(s + pad)));
}

/** ждём завершения сбора ICE-кандидатов (или таймаут 3.5 с) */
function waitIce(pc: RTCPeerConnection): Promise<void> {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === "complete") { resolve(); return; }
    const timer = window.setTimeout(cleanupAndResolve, 3500);
    function onState() { if (pc.iceGatheringState === "complete") cleanupAndResolve(); }
    function cleanupAndResolve() {
      window.clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", onState);
      resolve();
    }
    pc.addEventListener("icegatheringstatechange", onState);
  });
}

export async function createCaller(): Promise<{ pc: RTCPeerConnection; channel: RTCDataChannel; offer: string }> {
  const pc = new RTCPeerConnection(STUN_CONF);
  const channel = pc.createDataChannel("krot", { ordered: true });
  const off = await pc.createOffer();
  await pc.setLocalDescription(off);
  await waitIce(pc);
  return { pc, channel, offer: encodeSdp(pc.localDescription!.sdp) };
}

export async function createResponder(offerB64: string): Promise<{
  pc: RTCPeerConnection;
  channelPromise: Promise<RTCDataChannel>;
  answer: string;
}> {
  const pc = new RTCPeerConnection(STUN_CONF);
  const channelPromise = new Promise<RTCDataChannel>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("канал данных не открылся за 15 с")), 15000);
    pc.ondatachannel = (e) => { window.clearTimeout(timer); resolve(e.channel); };
  });
  try {
    await pc.setRemoteDescription({ type: "offer", sdp: decodeSdp(offerB64) });
  } catch {
    throw new Error("битый offer — строка повреждена при передаче");
  }
  const ans = await pc.createAnswer();
  await pc.setLocalDescription(ans);
  await waitIce(pc);
  return { pc, channelPromise, answer: encodeSdp(pc.localDescription!.sdp) };
}

export async function acceptAnswer(pc: RTCPeerConnection, answerB64: string): Promise<void> {
  try {
    await pc.setRemoteDescription({ type: "answer", sdp: decodeSdp(answerB64) });
  } catch {
    throw new Error("битый answer — строка повреждена при передаче");
  }
}

export function watchConnection(pc: RTCPeerConnection, onState: (s: RTCPeerConnectionState) => void): () => void {
  const handler = () => onState(pc.connectionState);
  pc.addEventListener("connectionstatechange", handler);
  return () => pc.removeEventListener("connectionstatechange", handler);
}
