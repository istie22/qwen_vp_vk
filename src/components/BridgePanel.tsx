import { useState } from "react";
import type { LinkState } from "../lib/tunnel";
import { CopyBtn, Icon, I, QRBox, SectionTitle } from "./ui";

interface Props {
  state: LinkState;
  answer: string | null;
  served: number;
  busy: boolean;
  onAcceptOffer: (o: string) => void;
  onStop: () => void;
  initialOffer: string | null;
}

export default function BridgePanel({ state, answer, served, busy, onAcceptOffer, onStop, initialOffer }: Props) {
  const [offer, setOffer] = useState(initialOffer ?? "");
  const online = state === "online";
  const answerLink = answer ? `${location.origin}${location.pathname}#s=${answer}&as=answer` : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="panel p-4">
        <SectionTitle n="01" right={
          <span className="chip text-amber">обслужено: {served}</span>
        }>Мост — свободная сторона</SectionTitle>
        <p className="text-[12.5px] text-ink2 leading-relaxed max-w-[68ch]">
          Эта машина исполняет запросы клиента со стороны свободного интернета.
          Вставьте строку CALL клиента — появится ANSWER, который нужно вернуть ему.
        </p>

        {!online && (
          <>
            <textarea className="field min-h-[92px] resize-y mt-3.5" value={offer}
              onChange={(e) => setOffer(e.target.value)}
              placeholder="вставьте строку CALL от клиента…" spellCheck={false} />
            <button className="btn btn-mint px-4 py-2.5 text-[12.5px] mt-2.5 inline-flex items-center gap-2"
              disabled={!offer.trim() || busy} onClick={() => onAcceptOffer(offer.trim())}>
              <Icon d={I.bridge} size={14} /> {busy ? "Разбираем…" : "Принять выход"}
            </button>
          </>
        )}

        {online && (
          <div className="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <button className="btn btn-rose px-4 py-2.5 text-[12.5px]" onClick={onStop}>Разорвать</button>
            <span className="font-mono text-[11px] text-ink3">канал горяч — запросы исполняются автоматически</span>
          </div>
        )}
      </div>

      {answer && !online && (
        <div className="panel p-4 reveal border-mint-dim">
          <SectionTitle n="02">Строка ответа ANSWER</SectionTitle>
          <div className="grid sm:grid-cols-[minmax(0,1fr)_auto] gap-4">
            <div className="min-w-0">
              <pre className="bg-[#0a0f0d] border border-line p-3 text-[10.5px] leading-relaxed font-mono text-ink2 whitespace-pre-wrap break-all max-h-[132px] overflow-auto">{answer}</pre>
              <div className="flex gap-2 mt-2.5">
                <CopyBtn text={answer} label="ANSWER" small />
                {answerLink && <CopyBtn text={answerLink} label="Ответ-ссылка" small />}
              </div>
              <p className="font-mono text-[10px] text-ink3 mt-2 leading-relaxed">
                // верните клиенту — он вставит строку в «Туннель → Принять ответ»
                <br />// или отошлите ответ-ссылку: клиент откроет её и всё подставится само
              </p>
            </div>
            <div className="hidden sm:block"><QRBox value={answer} /></div>
          </div>
        </div>
      )}

      {online && (
        <div className="panel-flat p-4 reveal">
          <p className="font-mono text-[11.5px] text-ink2 leading-relaxed">
            <span className="text-mint">●</span> выходной узел активен · исполнено запросов: <b className="text-ink">{served}</b>
            <br />журнал запросов — справа в телеметрии
          </p>
        </div>
      )}
    </div>
  );
}
