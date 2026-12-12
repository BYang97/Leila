import { ArrowUpRight, Check, Cpu, Gauge, Gamepad2, ListChecks, Square } from "lucide-react";
import { motion } from "motion/react";
import { GlowCard } from "../components/GlowCard";
import { LaunchCard } from "../components/LaunchCard";
import { PRESET, QuickSettings } from "../components/QuickSettings";
import { Options, Progress, Report, Status, View } from "../lib/api";

const heroArt = Object.values(import.meta.glob<string>("../assets/local/hero.*", { eager: true, query: "?url", import: "default" }))[0];

const QUALITY: Record<string, string> = { dlaa: "原生", quality: "质量", balanced: "均衡", performance: "性能", ultraperformance: "极致性能" };

const rise = (delay: number) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay, type: "spring" as const } });

export function Play({
  view,
  report,
  status,
  progress,
  onLibrary,
  onSettings,
  onPrerequisites,
  onLaunch,
  onBuildShaders,
  onStop,
  onOptions,
  onPreset,
}: {
  view: View;
  report: Report | null;
  status: Status;
  progress: Progress | null;
  onLibrary: () => void;
  onSettings: () => void;
  onPrerequisites: () => void;
  onLaunch: () => void;
  onBuildShaders: () => void;
  onStop: () => void;
  onOptions: (o: Options) => void;
  onPreset: (name: string) => void;
}) {
  const o = view.config.options;
  const hasBuild = Boolean(view.config.gameDir);
  const running = status.state === "running";
  const preparing = status.state === "preparing";
  const pct = progress && progress.total > 0 ? Math.min(100, (progress.current / progress.total) * 100) : null;
  const preset = PRESET[o.preset] ?? PRESET.custom;

  const rtx = report?.specs.gpu?.name.toUpperCase().includes("RTX");
  const method = o.upscaler === "fsr" || !rtx ? "FSR" : "DLSS";
  const upscaling = o.upscaler === "off" ? "游戏内置" : `${method} ${QUALITY[o.dlss] ?? "质量"}`;
  const hint = !view.engineBundled
    ? "此版本未包含游戏引擎。"
    : running
      ? status.message
      : preparing
        ? progress?.detail || progress?.label || status.message
        : status.state === "error"
          ? status.message
          : !hasBuild
            ? "请先在游戏库添加游戏。"
            : !view.shadersReady
              ? "可以先编译着色器，也可以点击启动，系统会在进入游戏前自动编译。"
              : "就绪";

  const label = running ? "运行中" : preparing ? (pct != null ? `${pct.toFixed(0)}%` : progress?.label ?? "准备中") : hasBuild ? "启动游戏" : "添加游戏";

  return (
    <div className="page home-page">

      <motion.div className="home-banner-wrap" {...rise(0.1)}>
        <div className="home-banner-glow" />
        <GlowCard className="home-banner" beam>
          <div className="home-banner-wrapper">
            <div className="home-brand-line">
              <span>
                欢迎使用 <b>Leila</b>
              </span>
            </div>
            <h1 className="home-banner-title">{running ? "游戏运行中" : preparing ? progress?.label ?? "准备中" : hasBuild ? "准备就绪" : "添加游戏"}</h1>
            {(running || preparing) && (
              <div className="home-banner-actions">
                <button className="home-stop" onClick={onStop}>
                  <Square size={12} fill="currentColor" /> {preparing ? "取消" : "停止游戏"}
                </button>
              </div>
            )}
            {!running && !preparing && hasBuild && view.engineBundled && (
              <div className="home-banner-actions">
                <button className={`home-stop home-build ${view.shadersReady ? "" : "needed"}`} onClick={onBuildShaders} disabled={view.shadersReady}>
                  {view.shadersReady ? <Check size={14} /> : <Cpu size={14} />} {view.shadersReady ? "着色器已就绪" : "编译着色器"}
                </button>
              </div>
            )}
            <span className={`home-banner-hint ${status.state === "error" ? "error" : ""}`}>{hint}</span>
          </div>
        </GlowCard>
        {heroArt && <img className="home-banner-art" src={heroArt} alt="" />}
        <QuickSettings options={o} report={report} locked={running || preparing} onChange={onOptions} onPreset={onPreset} onMore={onSettings} />
        <div className="home-launch-card">
          <LaunchCard
            mode={running ? "running" : preparing ? "busy" : hasBuild ? "launch" : "add"}
            percent={pct}
            label={label}
            disabled={!view.engineBundled || running || preparing}
            onClick={hasBuild ? onLaunch : onLibrary}
          />
        </div>
      </motion.div>

      <motion.div className="home-strip" {...rise(0.2)}>
        <Stat icon={<Gamepad2 size={16} />} value={hasBuild ? "已添加" : "未添加"} label="游戏目录" sub={hasBuild ? "前往游戏库更改" : "前往游戏库添加"} tone={hasBuild ? "good" : "warn"} onClick={onLibrary} />
        <Stat icon={<Gauge size={16} />} value={preset} label="画质" sub={`${o.console === "series-x" ? "Series X" : "Series S"} / ${upscaling}`} onClick={onSettings} />
        <Stat icon={<ListChecks size={16} />} value="检查" label="运行环境检查" sub="驱动、运行库、内存和磁盘空间" onClick={onPrerequisites} />
      </motion.div>
    </div>
  );
}

function Stat({ icon, value, label, sub, tone, onClick }: { icon: React.ReactNode; value: string; label: string; sub: string; tone?: string; onClick: () => void }) {
  return (
    <button className={`home-stat ${tone ? `tone-${tone}` : ""}`} onClick={onClick}>
      <span className="home-stat-icon">{icon}</span>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
        <small>{sub}</small>
      </div>
      <ArrowUpRight size={14} className="home-stat-go" />
    </button>
  );
}
