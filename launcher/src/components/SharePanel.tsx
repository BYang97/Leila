import { open, save } from "@tauri-apps/plugin-dialog";
import { Download, FolderOpen, Upload } from "lucide-react";
import { useState } from "react";
import { api } from "../lib/api";

type Kind = "settings" | "saves";

const KINDS: Record<Kind, { title: string; about: string; name: string; ext: string; filter: string }> = {
  settings: {
    title: "游戏内设置",
    about: "将 F1 菜单中的设置导出为小文件，方便分享。文件中不包含目录路径和本机专属信息。",
    name: "leila-settings.ini",
    ext: "ini",
    filter: "Leila 设置",
  },
  saves: {
    title: "游戏存档",
    about: "将游戏进度打包，方便备份或迁移到其他电脑。导入前会检查文件并备份当前存档。",
    name: "leila-saves.zip",
    ext: "zip",
    filter: "Leila 存档",
  },
};

function Block({ kind }: { kind: Kind }) {
  const k = KINDS[kind];
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [working, setWorking] = useState(false);

  const run = async (isImport: boolean) => {
    let path: string | string[] | null;
    try {
      path = isImport
        ? await open({ multiple: false, directory: false, title: `导入${k.title}`, filters: [{ name: k.filter, extensions: [k.ext] }] })
        : await save({ title: `导出${k.title}`, defaultPath: k.name, filters: [{ name: k.filter, extensions: [k.ext] }] });
    } catch (e) {
      setNote({ ok: false, text: `无法打开文件选择窗口，${String(e)}` });
      return;
    }
    if (!path || Array.isArray(path)) return;
    setWorking(true);
    setNote(null);
    try {
      const r = await api.share(kind, isImport, path);
      const what = kind === "settings" ? "项设置" : "个存档文件";
      if (!isImport) {
        setNote({ ok: true, text: `已导出 ${r.count} ${what}。` });
      } else if (kind === "settings") {
        setNote({ ok: true, text: `已导入 ${r.count} 项设置，下次启动游戏时生效。${r.backup ? "此前的设置已备份。" : ""}` });
      } else {
        setNote({ ok: true, text: `已导入 ${r.count} 个存档文件。${r.backup ? "此前的存档已备份。" : ""}` });
      }
    } catch (e) {
      setNote({ ok: false, text: String(e) });
    } finally {
      setWorking(false);
    }
  };

  return (
    <section className="settings-card glass-card share-block">
      <h3>{k.title}</h3>
      <p className="card-description">{k.about}</p>
      <div className="share-actions">
        <button className="settings-link" disabled={working} onClick={() => run(false)}>
          导出 <Upload size={15} />
        </button>
        <button className="settings-link" disabled={working} onClick={() => run(true)}>
          导入 <Download size={15} />
        </button>
      </div>
      {note && <p className={note.ok ? "share-note" : "share-note share-error"}>{note.text}</p>}
    </section>
  );
}

export function SharePanel() {
  return (
    <>
      <Block kind="settings" />
      <Block kind="saves" />
      <section className="settings-card glass-card share-block">
        <h3>备份</h3>
        <p className="card-description">每次导入都会先备份被替换的内容。游戏数据目录的备份文件夹保留最近 10 份副本。</p>
        <div className="share-actions">
          <button className="settings-link" onClick={() => api.openFolder("backups")}>
            打开备份目录 <FolderOpen size={15} />
          </button>
        </div>
      </section>
    </>
  );
}
