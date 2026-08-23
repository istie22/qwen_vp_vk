import { useMemo, useState } from "react";
import type { LinkState } from "../lib/tunnel";
import { CopyBtn, Icon, I, QRBox, SectionTitle } from "./ui";

interface Props {
  state: LinkState;
  offer: string | null;
  onCallP2P: () => void;
  onAcceptAnswer: (ans: string) => void;
  onCallWS: (url: string) => void;
  onStop: () => void;
  initialAnswer: string | null;
}

export default function ClientPanel({ state, offer, onCallP2P, onAcceptAnswer, onCallWS, onStop, initialAnswer }: Props) {
  const [transport, setTransport] = useState<"p2p" | "ws">("p2p");
  const [answer, setAnswer] = useState(initialAnswer ?? "");
  const [wsUrl, setWsUrl] = useState(() => localStorage.getItem("krot.ws") ?? "");

  const busy = state === "connecting";
  const online = state === "online";

  const shareLink = useMemo(() => {
    if (!offer) return null;
    try {
      return `${location.origin}${location.pathname}#s=${offer}&as=exit`;
    } catch { return null; }
  }, [offer]);

  return (
    <div className="flex flex-col gap-4">
      <div className="panel p-4">
        <SectionTitle n="01" right={
          online ? (
            <button className="btn btn-rose px-3 py-1.5 text-[11.5px] inline-flex items-center gap-2" onClick={onStop}>
              <Icon d={I.x} size={12} /> Разорвать
            </button>
          ) : undefined
        }>Транспорт</SectionTitle>

        <div className="grid grid-cols-2 gap-2">
          {([
            { id: "p2p", name: "P2P-мост", sub: "WebRTC · без сервера", icon: I.bridge },
            { id: "ws", name: "WS-реле", sub: "свой ретранслятор", icon: I.plug },
          ] as const).map((t) => (
            <button key={t.id} onClick={() => setTransport(t.id)} disabled={online || busy}
              className={`btn px-3.5 py-3 text-left ${transport === t.id ? "border-mint-dim bg-[#15251d]" : ""}`}>
              <span className="flex items-center gap-2.5">
                <span className={transport === t.id ? "text-mint" : "text-ink3"}><Icon d={t.icon} size={17} /></span>
                <span>
                  <span className="block text-[13px] font-semibold leading-tight">{t.name}</span>
                  <span className="block text-[10.5px] text-ink3 font-mono mt-0.5">{t.sub}</span>
                </span>
              </span>
            </button>
          ))}
        </div>

        {transport === "p2p" ? (
          <div className="mt-4">
            {!offer && (
              <>
                <p className="text-[12.5px] text-ink2 leading-relaxed mb-3.5">
                  Вызов уйдёт напрямую вашему выходному устройству по зашифрованному
                  WebRTC-каналу. Для DPI это выглядит как медиа-звонок — STUN/TURN на 443.
                </p>
                <button className="btn btn-mint w-full py-3 text-[13.5px] inline-flex items-center justify-center gap-2.5" onClick={onCallP2P} disabled={busy}>
                  <Icon d={I.bolt} size={15} />
                  {busy ? "Собираем вызов…" : "Создать вызов"}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-2.5">
            <label className="label" htmlFor="ws-url">адрес реле · ws:// или wss://</label>
            <input id="ws-url" className="field" placeholder="wss://relay.example.org/tunnel"
              value={wsUrl} onChange={(e) => setWsUrl(e.target.value)} disabled={online || busy}
              onKeyDown={(e) => { if (e.key === "Enter" && wsUrl.trim()) { localStorage.setItem("krot.ws", wsUrl.trim()); onCallWS(wsUrl.trim()); } }} />
            <button className="btn w-full py-2.5 text-[12.5px] inline-flex items-center justify-center gap-2" disabled={!wsUrl.trim() || busy || online}
              onClick={() => { localStorage.setItem("krot.ws", wsUrl.trim()); onCallWS(wsUrl.trim()); }}>
              <Icon d={I.plug} size={14} /> {busy ? "Стучимся…" : "Подключиться к реле"}
            </button>
            <p className="text-[11px] text-ink3 font-mono leading-relaxed">протокол реле — как у csqtt/olcrtc: JSON {`{t:"req"…}`} · пример сервера в «Справке»</p>
          </div>
        )}
      </div>

      {transport === "p2p" && offer && !online && (
        <div className="panel p-4 reveal">
          <SectionTitle n="02">Сигнал вызова</SectionTitle>
          <p className="text-[12.5px] text-ink2 leading-relaxed mb-3">
            Передайте строку на <b className="text-ink">свободное устройство</b> — ссылкой, QR или текстом.
            Там откройте вкладку «Мост» и примите вызов.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            {shareLink && <QRBox value={shareLink} fallback={offer} caption="отсканировать на выходе" />}
            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <textarea readOnly className="field h-[92px] resize-none text-[11px] leading-snug" value={offer} />
              <div className="flex flex-wrap gap-2">
                <CopyBtn text={offer} label="Строка" />
                {shareLink && <CopyBtn text={shareLink} label="Ссылка" />}
                <button className="btn px-3.5 py-2 text-[12.5px] inline-flex items-center gap-2" onClick={() => { setAnswer(""); }}>
                  <Icon d={I.refresh} size={13} /> Сброс
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {transport === "p2p" && offer && !online && (
        <div className="panel p-4 reveal">
          <SectionTitle n="03">Ответ выхода</SectionTitle>
          <p className="text-[12.5px] text-ink2 leading-relaxed mb-2.5">
            Вставьте ANSWER, который сгенерировала вкладка «Мост»{busy ? " — идёт подключение…" : "."}
          </p>
          <textarea
            className="field h-[84px] resize-none text-[11px] leading-snug"
            placeholder="eyJ0eXBlIjoiYW5zd2VyIi…"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={busy}
          />
          <div className="flex flex-wrap gap-2 mt-2.5">
            <button className="btn btn-mint px-4 py-2.5 text-[12.5px] inline-flex items-center gap-2"
              disabled={!answer.trim() || busy} onClick={() => onAcceptAnswer(answer)}>
              <Icon d={I.send} size={14} /> {busy ? "Соединяем…" : "Принять ответ и поднять туннель"}
            </button>
          </div>
        </div>
      )}

      {online && (
        <div className="panel p-4 reveal border-mint-dim">
          <div className="flex items-center gap-3">
            <span className="led led-on" />
            <div>
              <p className="font-display text-[13px] font-semibold tracking-wide text-mint">ТУННЕЛЬ ПОДНЯТ</p>
              <p className="text-[11.5px] text-ink2 font-mono mt-0.5">
                {transport === "p2p" ? "p2p · dtls-srtp · e2ee" : "ws-relay · tls"} — запросы доступны в консоли ниже
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
