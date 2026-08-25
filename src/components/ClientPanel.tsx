import { useEffect, useState } from "react";
import type { LinkState } from "../lib/tunnel";
import { CopyBtn, Icon, I, QRBox, SectionTitle } from "./ui";

interface Props {
  state: LinkState;
  offer: string | null;
  onCallP2P: () => void;
  onAcceptAnswer: (a: string) => void;
  onCallWS: (url: string) => void;
  onStop: () => void;
  initialAnswer: string | null;
}

const TRANSPORTS = [
  { id: "p2p", name: "P2P WebRTC", note: "напрямую · DTLS-SRTP", tag: "основной" },
  { id: "ws", name: "WS-реле", note: "через доверенный relay", tag: "глубокий NAT" },
] as const;

export default function ClientPanel({ state, offer, onCallP2P, onAcceptAnswer, onCallWS, onStop, initialAnswer }: Props) {
  const [transport, setTransport] = useState<"p2p" | "ws">("p2p");
  const [wsUrl, setWsUrl] = useState(() => localStorage.getItem("krot.ws") ?? "");
  const [answer, setAnswer] = useState(initialAnswer ?? "");
  const online = state === "online";
  const busy = state === "connecting";

  useEffect(() => { localStorage.setItem("krot.ws", wsUrl); }, [wsUrl]);

  const callLink = offer ? `${location.origin}${location.pathname}#s=${offer}&as=exit` : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="panel p-4">
        <SectionTitle n="01" right={
          <span className="chip text-ink3 hidden sm:inline-flex">роль: клиент</span>
        }>Туннель — закрытая сторона</SectionTitle>

        <div className="grid grid-cols-2 gap-2">
          {TRANSPORTS.map((t) => (
            <button key={t.id} onClick={() => setTransport(t.id)} disabled={online}
              className={`btn px-3.5 py-3 text-left ${transport === t.id ? "border-mint-dim bg-[#15251d]" : ""}`}>
              <span className="block text-[13px] font-semibold">{t.name}</span>
              <span className="block font-mono text-[10px] text-ink3 mt-0.5">{t.note} · {t.tag}</span>
            </button>
          ))}
        </div>

        {transport === "p2p" && (
          <div className="mt-3.5 flex flex-wrap gap-2">
            {!offer && !online && (
              <button className="btn btn-mint px-4 py-2.5 text-[12.5px] inline-flex items-center gap-2"
                onClick={onCallP2P} disabled={busy}>
                <Icon d={I.bolt} size={14} /> {busy ? "Собираем…" : "Создать вызов"}
              </button>
            )}
            {offer && !online && (
              <>
                <CopyBtn text={offer} label="CALL" />
                {callLink && <CopyBtn text={callLink} label="Ссылка" />}
              </>
            )}
            {online && (
              <button className="btn btn-rose px-4 py-2.5 text-[12.5px] inline-flex items-center gap-2" onClick={onStop}>
                <Icon d={I.x} size={13} /> Разорвать
              </button>
            )}
          </div>
        )}

        {transport === "ws" && (
          <div className="mt-3.5 flex flex-wrap gap-2">
            <input className="field flex-1 min-w-[220px]" value={wsUrl} onChange={(e) => setWsUrl(e.target.value)}
              placeholder="wss://relay.example.com/tunnel?room=нора-42" disabled={online} spellCheck={false} />
            {!online && (
              <button className="btn btn-mint px-4 py-2 text-[12.5px]"
                disabled={!wsUrl.trim() || busy} onClick={() => onCallWS(wsUrl.trim())}>
                Поднять по реле
              </button>
            )}
            {online && (
              <button className="btn btn-rose px-3 py-2 text-[12px]" onClick={onStop}>Разорвать</button>
            )}
          </div>
        )}

        <p className="font-mono text-[10px] text-ink3 mt-3 leading-relaxed">
          // p2p: строка вызова → выход → ответ → эфир · ws: адрес реле → сразу эфир
        </p>
      </div>

      {transport === "p2p" && offer && !online && (
        <div className="panel p-4 reveal border-mint-dim">
          <SectionTitle n="02">Строка вызова CALL</SectionTitle>
          <div className="grid sm:grid-cols-[minmax(0,1fr)_auto] gap-4">
            <div className="min-w-0">
              <pre className="bg-[#0a0f0d] border border-line p-3 text-[10.5px] leading-relaxed font-mono text-ink2 whitespace-pre-wrap break-all max-h-[132px] overflow-auto">{offer}</pre>
              <div className="flex gap-2 mt-2.5 sm:hidden">
                <CopyBtn text={offer} label="CALL" small />
                {callLink && <CopyBtn text={callLink} label="Ссылка" small />}
              </div>
              <p className="font-mono text-[10px] text-ink3 mt-2 leading-relaxed">
                // {offer.length} символов · передайте на выходной узел: мессенджером, QR или ссылкой
                <br />// строка одноразовая и самодостаточная — ключей и трафика в ней нет
              </p>
            </div>
            <div className="hidden sm:block"><QRBox value={offer} /></div>
          </div>
        </div>
      )}

      {transport === "p2p" && offer && !online && (
        <div className="panel p-4 reveal">
          <SectionTitle n="03">Ответ выхода ANSWER</SectionTitle>
          <textarea className="field min-h-[84px] resize-y" value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="вставьте строку ANSWER от выходного узла…" spellCheck={false} />
          <button className="btn btn-amber px-4 py-2.5 text-[12.5px] mt-2.5 inline-flex items-center gap-2"
            disabled={!answer.trim() || busy} onClick={() => onAcceptAnswer(answer.trim())}>
            <Icon d={I.plug} size={14} /> Принять ответ
          </button>
        </div>
      )}

      {online && (
        <div className="panel-flat p-4 reveal">
          <p className="font-mono text-[11.5px] text-ink2 leading-relaxed">
            <span className="text-mint">●</span> канал горяч · запросы исполняются на выходном узле
            <br />телеметрия справа, консоль запросов — ниже
          </p>
        </div>
      )}
    </div>
  );
}
