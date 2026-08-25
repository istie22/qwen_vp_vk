import { useMemo, useState } from "react";
import { REPO_TREE, type RepoFile } from "../lib/repoDocs";
import { CopyBtn, copyText, Icon, I, SectionTitle } from "./ui";

const PUSH_NEW = `git init
git add -A
git commit -m "feat: КРОТ v0.9 — веб-клиент, WS-реле, конфиги и документация"
git branch -M main
git remote add origin git@github.com:istie22/qwen_vp_vk.git
git push -u origin main`;

const PUSH_UPDATE = `git add -A
git commit -m "feat: полный проект — код, реле, конфиги, документация"
git push --force-with-lease origin main`;

function downloadBlob(name: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function RepoPanel({ toast }: { toast: (s: string) => void }) {
  const [path, setPath] = useState("README.md");
  const [showPush, setShowPush] = useState(true);

  const flat = useMemo(() => REPO_TREE.flatMap((g) => g.files), []);
  const active = flat.find((f) => f.name === path) ?? flat[0];
  const stats = useMemo(() => {
    const lines = flat.reduce((acc, f) => acc + f.content.split("\n").length, 0);
    const kb = flat.reduce((acc, f) => acc + f.content.length, 0) / 1024;
    return { files: flat.length, lines, kb: kb.toFixed(1) };
  }, [flat]);

  const activeDir = REPO_TREE.find((g) => g.files.includes(active))?.dir ?? ".";
  const activePath = activeDir === "." ? active.name : activeDir + active.name;
  const activeLines = active.content.split("\n").length;

  const downloadAll = () => {
    flat.forEach((f, i) => window.setTimeout(() => downloadBlob(f.name, f.content), i * 350));
    toast(`скачиваем ${flat.length} файлов…`);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ── публикация на GitHub ── */}
      <div className="panel p-4">
        <SectionTitle n="git" right={
          <button className="btn px-3 py-1.5 text-[11px]" onClick={() => setShowPush((v) => !v)}>
            {showPush ? "свернуть" : "команды git"}
          </button>
        }>
          Опубликовать репозиторий целиком
        </SectionTitle>
        <p className="text-[12.5px] text-ink2 leading-relaxed max-w-[72ch] mb-3">
          Если со стороны виден один коммит и голый README — значит, файлы проекта ещё не отправлены.
          Скачайте всё кнопкой ниже, разложите по папкам и выполните из корня проекта:
        </p>
        {showPush && (
          <div className="grid md:grid-cols-2 gap-3 reveal">
            <div className="relative border border-line bg-[#0a0f0d]">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-line bg-[#0e1512]">
                <span className="font-mono text-[10px] tracking-[0.14em] text-ink3 uppercase">если репозитория ещё нет</span>
                <CopyBtn text={PUSH_NEW} small label="копировать" />
              </div>
              <pre className="p-3.5 text-[11px] leading-[1.7] font-mono text-ink2 overflow-x-auto">{PUSH_NEW}</pre>
            </div>
            <div className="relative border border-line bg-[#0a0f0d]">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-line bg-[#0e1512]">
                <span className="font-mono text-[10px] tracking-[0.14em] text-ink3 uppercase">если репозиторий уже есть (обновить)</span>
                <CopyBtn text={PUSH_UPDATE} small label="копировать" />
              </div>
              <pre className="p-3.5 text-[11px] leading-[1.7] font-mono text-ink2 overflow-x-auto">{PUSH_UPDATE}</pre>
            </div>
          </div>
        )}
        {showPush && (
          <div className="mt-3 px-3.5 py-3 border border-amber/35 bg-amber/5" style={{ borderLeft: "3px solid var(--color-amber)" }}>
            <p className="font-mono text-[10px] tracking-[0.18em] uppercase font-bold text-amber">осторожно</p>
            <p className="text-[12px] text-ink2 leading-relaxed mt-1">
              <span className="font-mono text-[11px]">--force-with-lease</span> перезаписывает историю удалённой ветки.
              Применяйте только к собственному репозиторию, где сейчас один коммит-заглушка.
              <span className="font-mono text-[11px]"> .gitignore</span> уже исключает <span className="font-mono text-[11px]">node_modules/</span>,
              <span className="font-mono text-[11px]"> dist/</span> и секреты.
            </p>
          </div>
        )}
      </div>

      {/* ── дерево + просмотрщик ── */}
      <div className="panel p-4">
        <SectionTitle n="ls" right={
          <span className="chip text-ink3">{stats.files} файлов · {stats.lines} строк · {stats.kb} КБ</span>
        }>
          Файлы репозитория
        </SectionTitle>

        <div className="grid md:grid-cols-[250px_minmax(0,1fr)] gap-4 items-start">
          {/* дерево */}
          <nav className="panel-flat p-2.5 md:max-h-[560px] md:overflow-y-auto">
            {REPO_TREE.map((g) => (
              <div key={g.dir} className="mb-2.5 last:mb-0">
                <p className="font-mono text-[10px] tracking-[0.18em] text-amber uppercase px-2 py-1 flex items-center gap-1.5">
                  <Icon d={I.folder} size={12} /> {g.dir}
                </p>
                <ul>
                  {g.files.map((f) => (
                    <li key={f.name}>
                      <button onClick={() => setPath(f.name)}
                        className={`w-full text-left px-2.5 py-[7px] text-[12px] font-mono border-l-2 transition-colors cursor-pointer flex items-center justify-between gap-2 ${path === f.name ? "border-mint text-mint bg-[#13201a]" : "border-line text-ink2 hover:text-ink hover:border-line2"}`}>
                        <span className="truncate">{f.name}</span>
                        <span className="text-[9px] text-ink3 flex-none">{f.content.split("\n").length}L</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="px-2 pt-1 font-mono text-[10px] text-ink3 leading-relaxed border-t border-line mt-1">
              // src/ — исходники этого веб-клиента: lib/webrtc.ts, lib/tunnel.ts, lib/presets.ts, lib/repoDocs.ts, components/*
            </p>
            <button className="btn btn-mint w-full mt-2.5 px-3 py-2 text-[11.5px] inline-flex items-center justify-center gap-2" onClick={downloadAll}>
              <Icon d={I.down} size={13} /> Скачать все {stats.files} файлов
            </button>
          </nav>

          {/* просмотрщик */}
          <div key={path} className="reveal min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap mb-2.5">
              <span className="font-mono text-[12.5px] text-ink font-semibold">{activePath}</span>
              <span className="chip text-ink3">{active.lang}</span>
              <span className="chip text-ink3">{activeLines} строк</span>
              <span className="chip text-ink2 hidden sm:inline-flex">{active.note}</span>
              <span className="ml-auto flex gap-2">
                <button className="btn px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5"
                  onClick={async () => { if (await copyText(active.content)) toast("файл скопирован"); }}>
                  <Icon d={I.copy} size={12} /> копировать
                </button>
                <button className="btn btn-amber px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5"
                  onClick={() => { downloadBlob(active.name, active.content); toast(`скачан ${active.name}`); }}>
                  <Icon d={I.down} size={12} /> скачать
                </button>
              </span>
            </div>
            <pre className="bg-[#0a0f0d] border border-line p-4 text-[11px] leading-[1.65] font-mono text-ink2 overflow-auto max-h-[520px] whitespace-pre">{active.content}</pre>
          </div>
        </div>
      </div>

      <div className="panel-flat p-4 flex items-start gap-3">
        <span className="text-mint mt-0.5 flex-none"><Icon d={I.check} size={16} sw={2.2} /></span>
        <p className="text-[11.5px] text-ink3 leading-relaxed">
          Здесь полный комплект проекта: README-витрина, MIT-лицензия, сервер реле с systemd и nginx,
          оба руководства, примеры конфигов и скрипты развёртывания. Скачайте файлы,
          разложите по папкам как в дереве — и репозиторий на GitHub перестанет выглядеть пустым.
        </p>
      </div>
    </div>
  );
}
