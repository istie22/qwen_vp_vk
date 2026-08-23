import { useMemo, useState } from "react";
import type { LinkState } from "../lib/tunnel";
import { CopyBtn, Icon, I, QRBox, SectionTitle } from "./ui";

interface Props {
  state: LinkState;
  answer: string | null;
  served: number;
  onAcceptOffer: (offer: string) => void;
  onStop: () => void;
  initialOffer: string | null;
  busy: boolean;
}

export default function BridgePanel({ state, answer, served, onAcceptOffer, onStop, initialOffer, busy }: Props) {
  const [offer, setOffer] = useState(initialOffer ?? "");
  const online = state === "online";

  const shareLink = useMemo(() => {
    if (!answer) return null;
    try { return `${location.origin}${location.pathname}#s=${answer}&as=answer`; } catch { return null; }
  }, [answer]);

  return (
    <div className="flex flex-col gap-4">
      <div className="panel p-4">
        <SectionTitle n="01" right={
          online ? (
            <button className="btn btn-rose px-3 py-1.5 text-[11.5px] inline-flex items-center gap-2" onClick={onStop}>
              <Icon d={I.x} size={12} /> Закрыть мост
            </button>
          ) : undefined
        }>Выходной узел</SectionTitle>

        <p className="text-[12.5px] text-ink2 leading-relaxed mb-3.5">
          Запустите эту вкладку на устройстве, где интернет <b className="text-ink">есть</b> (телефон с Wi-Fi, VPS-браузер,
          второй ноутбук). Оно будет выполнять запросы за клиента и отдавать ответы по P2P-каналу.
        </p>

        {!answer && (
          <>
            <label className="label">offer от клиента</label>
            <textarea
              className="field h-[92px] resize-none text-[11px] leading-snug mt-1.5"
              placeholder="Вставьте сюда строку вызова из вкладки «Туннель» (или откройте ссылку вызова — offer подставится сам)"
              value={offer}
              onChange={(e) => setOffer(e.target.value)}
              disabled={busy || online}
            />
            <button className="btn btn-amber w-full py-3 text-[13px] mt-3 inline-flex items-center justify-center gap-2.5"
              disabled={!offer.trim() || busy || online} onClick={() => onAcceptOffer(offer)}>
              <Icon d={I.bridge} size={15} />
              {busy ? "Готовим ответ…" : "Принять вызов и стать выходом"}
            </button>
            {initialOffer && (
              <p className="text-[11px] text-amber font-mono mt-2">★ offer подставлен из ссылки вызова</p>
            )}
          </>
        )}
      </div>

      {answer && !online && (
        <div className="panel p-4 reveal">
          <SectionTitle n="02">Ответ моста</SectionTitle>
          <p className="text-[12.5px] text-ink2 leading-relaxed mb-3">
            Верните эту строку клиенту: ссылкой, QR или текстом — в поле «Ответ выхода» на его стороне.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            {shareLink && <QRBox value={shareLink} fallback={answer} caption="отсканировать клиентом" />}
            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <textarea readOnly className="field h-[92px] resize-none text-[11px] leading-snug" value={answer} />
              <div className="flex flex-wrap gap-2">
                <CopyBtn text={answer} label="Строка" />
                {shareLink && <CopyBtn text={shareLink} label="Ссылка" />}
              </div>
            </div>
          </div>
        </div>
      )}

      {online && (
        <div className="panel p-4 reveal border-mint-dim">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <span className="led led-on" />
              <div>
                <p className="font-display text-[13px] font-semibold tracking-wide text-mint">МОСТ В ЭФИРЕ</p>
                <p className="text-[11.5px] text-ink2 font-mono mt-0.5">исполняю fetch-запросы клиента · e2ee</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-display text-[26px] font-bold text-amber leading-none">{served}</p>
              <p className="label mt-1">обслужено запросов</p>
            </div>
          </div>
          <div className="mt-3.5 border-t border-line pt-3 grid grid-cols-2 gap-2 text-[11.5px] font-mono text-ink3">
            <p>▸ клиент шлёт req — вы исполняете</p>
            <p>▸ тело ответа режется до 1.2 МБ</p>
            <p>▸ CORS-непрозрачные ответы помечаются</p>
            <p>▸ разрыв — автоматический bye обеим</p>
          </div>
        </div>
      )}

      {!answer && !busy && (
        <div className="panel-flat p-4">
          <p className="text-[12px] text-ink3 leading-relaxed">
            <span className="text-amber font-semibold">Совет:</span> на клиенте нажмите «Создать вызов» и откройте
            QR-ссылку камерой этого устройства — offer подставится автоматически, останется одно нажатие.
          </p>
        </div>
      )}
    </div>
  );
}
