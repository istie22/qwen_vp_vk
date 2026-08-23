import { useState } from "react";
import { PRESETS, downloadText } from "../lib/presets";
import { Icon, I, Meter, SectionTitle } from "./ui";

export default function PresetsPanel({ toast }: { toast: (s: string) => void }) {
  const [values, setValues] = useState<Record<string, Record<string, string>>>(() =>
    Object.fromEntries(PRESETS.map((p) => [p.id, Object.fromEntries(p.fields.map((f) => [f.key, f.def]))])),
  );

  const set = (pid: string, key: string, v: string) =>
    setValues((prev) => ({ ...prev, [pid]: { ...prev[pid], [key]: v } }));

  return (
    <div className="flex flex-col gap-4">
      <div className="panel p-4">
        <SectionTitle n="×">Нативные транспорты белого списка</SectionTitle>
        <p className="text-[12.5px] text-ink2 leading-relaxed max-w-[64ch]">
          КРОТ в браузере — быстрый способ поднять мост прямо сейчас. Для постоянного трафика
          удобнее нативные клиенты под «белые» протоколы: DPI видит TLS к разрешённому сервису
          и не трогает поток. Заполните поля — конфиг скачается готовым к импорту.
        </p>
      </div>

      <div className="grid md:grid-cols-12 gap-4">
        {PRESETS.map((p, idx) => {
          const wide = idx % 3 === 0;
          return (
            <article key={p.id}
              className={`panel p-4 md:col-span-6 ${wide ? "md:col-span-6 xl:col-span-7" : "xl:col-span-5"} reveal flex flex-col`}
              style={{ animationDelay: `${idx * 70}ms` }}>
              <header className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid place-items-center w-11 h-11 border border-line2 bg-[#0c1210] font-display font-bold text-[13px] text-amber flex-none">
                    {p.mark}
                  </span>
                  <div>
                    <h3 className="font-display text-[13.5px] font-semibold leading-tight">{p.name}</h3>
                    <p className="font-mono text-[10.5px] text-ink3 mt-0.5">{p.transport} · маскировка: {p.mask}</p>
                  </div>
                </div>
              </header>

              <p className="text-[12px] text-ink2 leading-relaxed mt-3 flex-1">{p.desc}</p>

              <div className="flex items-center gap-5 mt-3 font-mono text-[10px] text-ink3">
                <span className="inline-flex items-center gap-2">живучесть <Meter v={p.reliability} color="#4ee6a0" /></span>
                <span className="inline-flex items-center gap-2">скорость <Meter v={p.speed} color="#ffb224" /></span>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3.5">
                {p.fields.map((f) => (
                  <div key={f.key} className={f.key === "host" || f.key === "broker" || f.key === "sni" ? "col-span-2" : ""}>
                    <label className="label text-[9px]">{f.label}</label>
                    <input className="field py-[7px] text-[11.5px] mt-1" placeholder={f.ph}
                      value={values[p.id][f.key]} onChange={(e) => set(p.id, f.key, e.target.value)} spellCheck={false} />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 mt-3.5">
                <button className="btn btn-amber px-3.5 py-2 text-[12px] inline-flex items-center gap-2"
                  onClick={() => {
                    const b = p.build(values[p.id]);
                    downloadText(b.name, b.content);
                    toast(`конфиг ${b.name} скачан`);
                  }}>
                  <Icon d={I.down} size={13} /> Скачать {p.file}
                </button>
                <a className="btn px-3.5 py-2 text-[12px] inline-flex items-center gap-2 no-underline"
                  href={p.repoUrl} target="_blank" rel="noreferrer">
                  <Icon d={I.link} size={13} /> {p.repo}
                </a>
              </div>
            </article>
          );
        })}
      </div>

      <div className="panel-flat p-4">
        <p className="text-[11.5px] text-ink3 leading-relaxed font-mono">
          ▲ конфиги — шаблоны под актуальные версии клиентов; ключи и логины подставляйте свои.
          Ссылки ведут на исходники: <span className="text-ink2">proxy-turn-vk-android · csqtt · olcrtc</span>.
        </p>
      </div>
    </div>
  );
}
