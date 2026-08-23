// WebRTC-сигналинг: немодульный P2P-вызов без сервера.
// Сторона А создаёт offer, сторона Б — answer; оба ждут завершения ICE-gathering,
// чтобы весь сессионный ключ уместился в одну строку (ссылка / QR / буфер).

const RTC_CFG: RTCConfiguration = {
  iceServers: [
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
    { urls: ["stun:stun.l.cloudflare.com:3478"] },
  ],
};

export interface DescPayload {
  type: RTCSdpType;
  sdp: string;
}

export function encodeDesc(d: RTCSessionDescription | RTCSessionDescriptionInit): string {
  const payload: DescPayload = { type: d.type as RTCSdpType, sdp: d.sdp ?? "" };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\n/g, "");
}

export function decodeDesc(s: string): RTCSessionDescriptionInit {
  const clean = s.trim().replace(/\s+/g, "");
  const payload = JSON.parse(decodeURIComponent(escape(atob(clean)))) as DescPayload;
  if (!payload || !payload.type || typeof payload.sdp !== "string") {
    throw new Error("похоже, это не сигнальная строка КРОТа");
  }
  return { type: payload.type, sdp: payload.sdp };
}

function waitIceGathering(pc: RTCPeerConnection, timeoutMs = 3000): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      window.clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", check);
      resolve();
    };
    const check = () => {
      if (pc.iceGatheringState === "complete") done();
    };
    const timer = window.setTimeout(done, timeoutMs);
    pc.addEventListener("icegatheringstatechange", check);
  });
}

export interface CallerHandle {
  pc: RTCPeerConnection;
  channel: RTCDataChannel;
  offer: string;
}

/** Сторона-инициатор (клиент в ограниченной сети). */
export async function createCaller(): Promise<CallerHandle> {
  const pc = new RTCPeerConnection(RTC_CFG);
  const channel = pc.createDataChannel("krot-tunnel", { ordered: true });
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  await waitIceGathering(pc);
  if (!pc.localDescription) throw new Error("не удалось собрать локальное описание");
  return { pc, channel, offer: encodeDesc(pc.localDescription) };
}

export interface ResponderHandle {
  pc: RTCPeerConnection;
  channelPromise: Promise<RTCDataChannel>;
  answer: string;
}

/** Сторона-выход (свободное устройство с интернетом). */
export async function createResponder(offerB64: string): Promise<ResponderHandle> {
  const pc = new RTCPeerConnection(RTC_CFG);
  const channelPromise = new Promise<RTCDataChannel>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("канал данных не открылся за 20 c")), 20000);
    pc.ondatachannel = (e) => {
      window.clearTimeout(timer);
      resolve(e.channel);
    };
  });
  const desc = decodeDesc(offerB64);
  if (desc.type !== "offer") throw new Error("ожидается OFFER от клиента, а получено: " + desc.type);
  await pc.setRemoteDescription(desc);
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  await waitIceGathering(pc);
  if (!pc.localDescription) throw new Error("не удалось собрать ответ");
  return { pc, channelPromise, answer: encodeDesc(pc.localDescription) };
}

/** Инициатор принимает ANSWER от выхода. */
export async function acceptAnswer(pc: RTCPeerConnection, answerB64: string): Promise<void> {
  const desc = decodeDesc(answerB64);
  if (desc.type !== "answer") throw new Error("ожидается ANSWER от выхода, а получено: " + desc.type);
  await pc.setRemoteDescription(desc);
}

export function watchConnection(
  pc: RTCPeerConnection,
  onState: (state: RTCPeerConnectionState) => void,
): () => void {
  const handler = () => onState(pc.connectionState);
  pc.addEventListener("connectionstatechange", handler);
  return () => pc.removeEventListener("connectionstatechange", handler);
}
