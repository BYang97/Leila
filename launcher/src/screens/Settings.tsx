import { AnimatePresence, motion } from "motion/react";
import { ArrowLeftRight, Cpu, FolderOpen, Gauge, Info, MemoryStick, Monitor, Mountain, RefreshCw, Sparkles, SunMedium, Wand2, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import logo from "../assets/logo.png";
import { SharePanel } from "../components/SharePanel";
import { api, Graphics, Options, Report, View } from "../lib/api";

const TABS = [
  { id: "pc", name: "我的电脑", icon: Cpu },
  { id: "display", name: "显示", icon: Monitor },
  { id: "world", name: "场景细节", icon: Mountain },
  { id: "light", name: "光照与阴影", icon: SunMedium },
  { id: "effects", name: "特效", icon: Wand2 },
  { id: "engine", name: "引擎", icon: Wrench },
  { id: "share", name: "分享与备份", icon: ArrowLeftRight },
  { id: "about", name: "关于 Leila", icon: Info },
];

const PRESETS = [
  { id: "max", title: "极低", detail: "所有选项调至最低，优先提高帧率。实验性预设，部分画面可能较粗糙。" },
  { id: "low", title: "低", detail: "缩短绘制距离并减少特效，适合配置较低的电脑。" },
  { id: "medium", title: "中等", detail: "Leila 推荐，在保留主机版画面风格的同时兼顾帧率。" },
  { id: "high", title: "高", detail: "完整细节距离，植被更密、纹理更清晰、阴影更远。" },
];

const QUALITY = [
  { value: "dlaa", label: "原生", scale: 1 },
  { value: "quality", label: "质量", scale: 0.667 },
  { value: "balanced", label: "均衡", scale: 0.58 },
  { value: "performance", label: "性能", scale: 0.5 },
  { value: "ultraperformance", label: "极致性能", scale: 0.333 },
];

const OUTPUT: Record<string, [number, number]> = { "1080": [1920, 1080], "1080to1440": [2560, 1440], "1440": [2560, 1440], "4k": [3840, 2160] };

function renderSize(resolution: string, quality: string): string {
  const [w, h] = OUTPUT[resolution] ?? OUTPUT["1080"];
  const s = QUALITY.find((q) => q.value === quality)?.scale ?? 0.667;
  return s >= 1 ? `以原生分辨率 ${w} × ${h} 渲染。` : `以 ${Math.round(w * s)} × ${Math.round(h * s)} 渲染，输出至 ${w} × ${h}。`;
}

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="settings-card glass-card">
      <h3>{title}</h3>
      {description && <p className="card-description">{description}</p>}
      {children}
    </section>
  );
}

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="setting-row">
      <div>
        <strong>{title}</strong>
        {hint && <p>{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function GameOptions() {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    api.gameOptions().then((list) => setValues(Object.fromEntries(list.map(([k, v]) => [k, v ?? ""]))), () => {});
  }, []);
  const put = (key: string, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    api.setGameOption(key, value).catch(() => {});
  };
  return (
    <>
      <Row title="NVIDIA Reflex" hint="降低 NVIDIA 显卡的输入延迟。增强模式会让显卡维持高频运行。也可在游戏内按 F1 设置。">
        <Choice value={values.reflex || "on"} onChange={(v) => put("reflex", v)} options={[{ value: "off", label: "关" }, { value: "on", label: "开" }, { value: "boost", label: "增强" }]} />
      </Row>
      <Toggle
        title="第一人称视角"
        hint="步行和驾驶时使用角色视角，也可在游戏内按 F7 切换。"
        checked={values.first_person === "on"}
        onChange={(v) => put("first_person", v ? "on" : "off")}
      />
    </>
  );
}

function Toggle({ title, hint, checked, onChange, disabled }: { title: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Row title={title} hint={hint}>
      <button className="toggle" role="switch" aria-label={title} aria-checked={checked} onClick={() => onChange(!checked)} disabled={disabled}>
        <span />
      </button>
    </Row>
  );
}

function Choice<T extends string | number>({ value, options, onChange, disabled }: { value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div className="segment-control">
      {options.map((o) => (
        <button key={String(o.value)} aria-pressed={o.value === value} disabled={disabled || o.disabled} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Range({ value, min, max, step, onChange, format }: { value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="range">
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span>{format ? format(value) : value}</span>
    </label>
  );
}

export function Settings({
  view,
  report,
  onChange,
  onPreset,
  onRecommended,
  onPreloadAgain,
  onOpen,
  onCredits,
}: {
  view: View;
  report: Report | null;
  onChange: (o: Options) => void;
  onPreset: (name: string) => void;
  onRecommended: () => void;
  onPreloadAgain: () => void;
  onOpen: (which: string) => void;
  onCredits: () => void;
}) {
  const [tab, setTab] = useState("pc");
  const o = view.config.options;
  const g = o.graphics;
  const gpu = report?.specs.gpu;
  const rtx = Boolean(gpu && gpu.vendor === "NVIDIA" && gpu.name.toUpperCase().includes("RTX"));
  const rtx40 = Boolean(gpu && /RTX\s*(40|50)\d\d/i.test(gpu.name));
  const rtx30 = Boolean(gpu && /RTX\s*30\d\d/i.test(gpu.name));
  const rtx50 = Boolean(gpu && /RTX\s*50\d\d/i.test(gpu.name));
  const set = (patch: Partial<Options>) => onChange({ ...o, ...patch });
  const up = ["auto", "dlss", "fsr", "off"].includes(o.upscaler) ? (o.upscaler === "dlss" && !rtx ? "fsr" : o.upscaler) : "auto";
  const usesDlss = rtx && (up === "auto" || up === "dlss");
  const quality = QUALITY.some((q) => q.value === o.dlss) ? o.dlss : "quality";
  const setG = (patch: Partial<Graphics>) => onChange({ ...o, preset: "custom", graphics: { ...g, ...patch } });
  const e = report?.estimate;
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <div className="page settings-page">
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="设置分类">
          {TABS.map((t) => (
            <button key={t.id} aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>
              <t.icon size={16} />
              {t.name}
              {tab === t.id && <motion.i layoutId="setting-marker" />}
            </button>
          ))}
        </nav>
        <section className="settings-content">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }}>

              {!view.settingsFound && tab !== "pc" && tab !== "about" && (
                <p className="inline-notice">首次启动游戏后，设置将生效。</p>
              )}

              {tab === "pc" && (
                <>
                  <div className="spec-grid" style={{ marginBottom: 15 }}>
                    <Spec icon={<Cpu size={17} />} label="处理器" value={report ? `${report.specs.cpu}` : "读取中…"} sub={report ? `${report.specs.threads} 个线程` : ""} />
                    <Spec icon={<Monitor size={17} />} label="显卡" value={gpu ? gpu.name : report ? "未检测到" : "读取中…"} sub={gpu ? `${Math.round(gpu.vramMb / 1024)} GB 显存` : ""} />
                    <Spec icon={<MemoryStick size={17} />} label="内存" value={report ? `${Math.round(report.specs.ramMb / 1024)} GB` : "读取中…"} sub="系统内存" />
                    <Spec icon={<Gauge size={17} />} label="操作系统" value={report ? report.specs.os : "读取中…"} sub="Windows" />
                  </div>
                  {e && (
                    <>
                      <Card title="性能" description={e.basis}>
                        <div className="perf">
                          <div className="perf-head">
                            <strong>{e.fps}</strong>
                            <span className={`perf-label s${e.score}`}>{e.label}</span>
                          </div>
                          <div className="perf-meter">
                            {e.measured && (
                              <>
                                <span className="perf-span" style={{ left: `${(Math.min(e.measured.low, 30) / 30) * 100}%`, width: `${((Math.min(e.measured.high, 30) - Math.min(e.measured.low, 30)) / 30) * 100}%` }} />
                                <span className="perf-mark" style={{ left: `${(Math.min(e.measured.median, 30) / 30) * 100}%` }} />
                              </>
                            )}
                            {[0, 10, 20, 30].map((n) => (
                              <i key={n} style={{ left: `${(n / 30) * 100}%` }}>
                                {n}
                              </i>
                            ))}
                          </div>
                          {e.measured ? (
                            <p className="perf-sub">
                              上次运行通常为 {e.measured.low.toFixed(0)} 至 {e.measured.high.toFixed(0)} 帧/秒。
                            </p>
                          ) : (
                            <p className="perf-sub">运行一次游戏后，这里会显示实测帧率。</p>
                          )}
                        </div>
                        <button className="primary-button" onClick={onRecommended}>
                          <Sparkles size={15} /> 应用推荐设置
                        </button>
                        <span className="perf-suggest">
                          {PRESETS.find((p) => p.id === e.preset)?.title ?? "自定义"}画质，{e.console === "series-x" ? "Series X" : "Series S"} 配置，{`${rtx ? "DLSS" : "FSR"} ${QUALITY.find((q) => q.value === e.dlss)?.label ?? "质量"}`}
                        </span>
                      </Card>
                      <Card title="注意事项">
                        <ul className="perf-notes">
                          {e.notes.map((n) => (
                            <li key={n}>{n}</li>
                          ))}
                        </ul>
                      </Card>
                    </>
                  )}
                </>
              )}

              {tab === "display" && (
                <>
                  <Card title="画质预设">
                    <div className="quality-grid">
                      {PRESETS.map((p) => (
                        <button key={p.id} aria-pressed={o.preset === p.id} onClick={() => onPreset(p.id)}>
                          <Gauge size={18} />
                          <strong>{p.title}</strong>
                          <small>{p.detail}</small>
                        </button>
                      ))}
                    </div>
                  </Card>
                  <Card title="分辨率与超分辨率">
                    <Row title="主机配置" hint="Series S 帧率更高，Series X 画面更清晰。">
                      <Choice value={o.console} onChange={(v) => set({ console: v })} options={[{ value: "series-s", label: "Series S" }, { value: "series-x", label: "Series X" }]} />
                    </Row>
                    <Row title="输出分辨率">
                      <Choice
                        value={o.resolution}
                        onChange={(v) => set({ resolution: v })}
                        options={[
                          { value: "1080", label: "1080p" },
                          { value: "1080to1440", label: "1080p 转 1440p" },
                          { value: "1440", label: "1440p" },
                          { value: "4k", label: "4K" },
                        ]}
                      />
                    </Row>
                    <Row
                      title="超分辨率技术"
                      hint={
                        rtx
                          ? "先以较低分辨率渲染，再放大并锐化，兼顾帧率与画质。此显卡在自动模式下使用 DLSS。"
                          : "先以较低分辨率渲染，再放大并锐化，兼顾帧率与画质。DLSS 需要 NVIDIA RTX 显卡，此处自动使用 AMD FSR。"
                      }
                    >
                      <Choice
                        value={up}
                        onChange={(v) => set({ upscaler: v, frameGen: v === "off" ? "off" : o.frameGen })}
                        options={[
                          { value: "auto", label: "自动" },
                          { value: "dlss", label: "DLSS", disabled: !rtx },
                          { value: "fsr", label: "FSR" },
                          { value: "off", label: "游戏内置" },
                        ]}
                      />
                    </Row>
                    {up !== "off" && (
                      <Row title="超分辨率质量" hint={`${renderSize(o.resolution, quality)}质量越低，帧率越高，画面也越柔和。`}>
                        <Choice value={quality} onChange={(v) => set({ dlss: v })} options={QUALITY.map((q) => ({ value: q.value, label: q.label }))} />
                      </Row>
                    )}
                    {usesDlss && (
                      <Row title="DLSS 模型" hint="新版模型更清晰。经典模型的画面稍柔和，在 RTX 20 和 30 系列显卡上负载更低。">
                        <Choice value={o.dlssModel === "classic" ? "classic" : "newest"} onChange={(v) => set({ dlssModel: v })} options={[{ value: "newest", label: "新版" }, { value: "classic", label: "经典" }]} />
                      </Row>
                    )}
                    {!usesDlss && up !== "off" && (
                      <Row title="FSR 锐度" hint="数值越高，画面越锐利。过高可能导致物体边缘出现光晕。">
                        <Range value={g.fsrSharpness} min={0} max={1} step={0.05} onChange={(v) => setG({ fsrSharpness: v })} format={(v) => v.toFixed(2)} />
                      </Row>
                    )}
                  </Card>
                  <Card title="帧率与流畅度">
                    <Row
                      title="帧生成"
                      hint={
                        "在真实帧之间插入生成帧，让画面更流畅。操作响应仍取决于真实帧率。需要先开启超分辨率。 " +
                        (!rtx
                          ? "此显卡使用 AMD FSR 2 倍帧生成。"
                          : rtx30
                          ? "RTX 30 系列使用 DLSS 帧生成时，Leila 会自动配置实验性社区模组。"
                          : rtx40
                          ? "支持 DLSS 或 FSR 2 倍帧生成。"
                          : "DLSS 帧生成需要 RTX 30 系列或更新的显卡。当前可使用 FSR。")
                      }
                    >
                      <Choice
                        value={o.frameGen}
                        disabled={up === "off"}
                        onChange={(v) => set({ frameGen: v })}
                        options={[
                          { value: "off", label: "关" },
                          { value: "dlss", label: "DLSS", disabled: !rtx || !(rtx40 || rtx30) },
                          { value: "fsr", label: "FSR" },
                        ]}
                      />
                    </Row>
                    {o.frameGen === "dlss" && (
                      <Row title="帧生成倍数" hint="3 倍和 4 倍需要 RTX 50 系列显卡。">
                        <Choice value={o.frameGenX} onChange={(v) => set({ frameGenX: v })} options={[{ value: 2, label: "2x" }, { value: 3, label: "3x", disabled: !rtx50 }, { value: 4, label: "4x", disabled: !rtx50 }]} />
                      </Row>
                    )}
                    {o.frameGen === "dlss" && (rtx40 || rtx50) && (
                      <Row
                        title="帧间隔控制"
                        hint="推荐 NVIDIA Streamline，可均匀显示生成帧。Leila 内置方案仅供测试，显示 50 帧时可能只有 25 帧的流畅度。"
                      >
                        <Choice
                          value={o.framePacing === "leila" ? "leila" : "streamline"}
                          onChange={(v) => set({ framePacing: v })}
                          options={[
                            { value: "streamline", label: "NVIDIA Streamline（推荐）" },
                            { value: "leila", label: "Leila 内置" },
                          ]}
                        />
                      </Row>
                    )}
                    <Row title="帧率限制" hint="不限制时尽可能提高帧率。如果帧率常在 30 上下波动，锁定 30 帧可让画面更平稳。">
                      <Choice value={o.fpsCap === 30 ? 30 : 0} onChange={(v) => set({ fpsCap: v })} options={[{ value: 30, label: "锁定 30 帧" }, { value: 0, label: "不限制" }]} />
                    </Row>
                  </Card>
                  <Card title="画面">
                    <Row title="亮度" hint="调整游戏伽马值，默认为 15。">
                      <Range value={g.gamma} min={0} max={30} step={1} onChange={(v) => setG({ gamma: v })} />
                    </Row>
                  </Card>
                  <Card title="窗口与操作">
                    <Toggle title="全屏" hint="使用无边框全屏模式。" checked={o.fullscreen} onChange={(v) => set({ fullscreen: v })} />
                    <Toggle
                      title="HDR"
                      hint="适用于 HDR 屏幕。先按 Win + Alt + B 开启 Windows HDR，再到游戏显示设置中调整 HDR。"
                      checked={o.hdr}
                      onChange={(v) => set({ hdr: v })}
                    />
                    <Toggle
                      title="鼠标和键盘"
                      hint="无需手柄即可游玩，鼠标会限制在窗口内。按 F1 在按键绑定中修改键位。"
                      checked={o.mouseKeyboard}
                      onChange={(v) => set({ mouseKeyboard: v })}
                    />
                    <Toggle
                      title="美式键盘布局"
                      hint="如系统已安装美式英语键盘，游戏运行时会自动切换到该布局。"
                      checked={o.englishKeyboard}
                      onChange={(v) => set({ englishKeyboard: v })}
                    />
                    <GameOptions />
                  </Card>
                </>
              )}

              {tab === "world" && (
                <Card title="场景细节">
                  <Row title="细节距离" hint="决定建筑、车辆和场景物件保留完整细节的距离。此项对帧率影响最大。">
                    <Range value={g.detailDistance} min={0.3} max={1.2} step={0.05} onChange={(v) => setG({ detailDistance: v })} format={pct} />
                  </Row>
                  <Row title="草地密度" hint="决定草和地表植被的绘制数量，主要影响郊外场景。">
                    <Range value={g.grass} min={0} max={1} step={0.05} onChange={(v) => setG({ grass: v })} format={pct} />
                  </Row>
                  <Row title="小物件剔除" hint="隐藏远处的小物件。数值越高，隐藏越多，帧率越高。">
                    <Range value={g.smallObjects} min={0.5} max={3} step={0.1} onChange={(v) => setG({ smallObjects: v })} format={(v) => v.toFixed(1)} />
                  </Row>
                  <Row title="表面装饰" hint="调整贴花和表面装饰的分辨率。全分辨率最清晰。">
                    <Choice value={g.decorations} onChange={(v) => setG({ decorations: v })} options={[{ value: 0, label: "完整" }, { value: 1, label: "1/2" }, { value: 2, label: "1/4" }, { value: 3, label: "1/8" }]} />
                  </Row>
                  <Row title="纹理锐度" hint="影响远处或斜视时的表面清晰度。提高锐度会略微增加显存占用。">
                    <Choice
                      value={g.textureSharpness}
                      onChange={(v) => setG({ textureSharpness: v })}
                      options={[
                        { value: 0, label: "标准" },
                        { value: -0.5, label: "清晰" },
                        { value: -1, label: "更清晰" },
                        { value: -1.5, label: "最高" },
                      ]}
                    />
                  </Row>
                  <Row title="纹理细节" hint="完整分辨率与主机版一致。仅在显存不足导致卡顿或局部持续模糊时调低。">
                    <Choice value={o.textureDetail} onChange={(v) => set({ textureDetail: v })} options={[{ value: 0, label: "完整" }, { value: 1, label: "高" }, { value: 2, label: "中等" }]} />
                  </Row>
                  <Toggle title="树木曲面细分" hint="让近处的树木更圆润，细节更丰富。" checked={g.treeTessellation} onChange={(v) => setG({ treeTessellation: v })} />
                  <Toggle title="破损模型" hint="显示车辆和物体的凹痕、碎玻璃及破损部件。" checked={g.damageModels} onChange={(v) => setG({ damageModels: v })} />
                </Card>
              )}

              {tab === "light" && (
                <>
                  <Card title="光照">
                    <Toggle
                      title="光线追踪阴影"
                      hint="使用主机版的动态物体光追阴影。关闭可提升帧率，但阴影精度会降低。"
                      checked={o.rtShadows}
                      onChange={(v) => set({ rtShadows: v })}
                    />
                    <Row title="环境光遮蔽采样数" hint="为角落和物体下方添加柔和的接触阴影。采样越多，过渡越平滑，性能开销越大。">
                      <Choice value={g.ambientOcclusion} onChange={(v) => setG({ ambientOcclusion: v })} options={[1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))} />
                    </Row>
                  </Card>
                  <Card title="阴影">
                    <Toggle title="远距离阴影" hint="让阴影延伸得更远，日出和日落时尤其明显。" checked={g.longShadows} onChange={(v) => setG({ longShadows: v })} />
                    <Toggle title="粒子阴影" hint="让烟雾、灰尘和火焰投射阴影。" checked={g.particleShadows} onChange={(v) => setG({ particleShadows: v })} />
                    <Toggle title="彩色阴影" hint="让彩色玻璃等半透明物体的阴影带有相应颜色。" checked={g.tintedShadows} onChange={(v) => setG({ tintedShadows: v })} />
                  </Card>
                  <Card title="反射">
                    <Row title="水面反射" hint="控制水中可见的场景细节。高画质最清晰，在海边的性能开销也最大。">
                      <Choice value={g.waterReflections} onChange={(v) => setG({ waterReflections: v })} options={[{ value: "lowest", label: "极低" }, { value: "low", label: "低" }, { value: "medium", label: "中等" }, { value: "high", label: "高" }]} />
                    </Row>
                    <Toggle title="水面屏幕空间反射" hint="让水面同时反射屏幕内的车辆、人物和灯光。" checked={g.screenReflections} onChange={(v) => setG({ screenReflections: v })} />
                  </Card>
                </>
              )}

              {tab === "effects" && (
                <Card title="后期处理">
                  <Toggle title="动态模糊" hint="为高速运动添加模糊效果。低帧率时可缓和跳动感，关闭后画面更清晰。" checked={g.motionBlur} onChange={(v) => setG({ motionBlur: v })} />
                  {g.motionBlur && (
                    <Row title="动态模糊强度">
                      <Range value={g.motionBlurStrength} min={0.2} max={1.5} step={0.1} onChange={(v) => setG({ motionBlurStrength: v })} format={(v) => v.toFixed(1)} />
                    </Row>
                  )}
                  <Toggle title="锐化" hint="对最终画面应用游戏内置锐化。" checked={g.sharpen} onChange={(v) => setG({ sharpen: v })} />
                  {g.sharpen && (
                    <Row title="锐化强度">
                      <Range value={g.sharpenStrength} min={0.1} max={2} step={0.1} onChange={(v) => setG({ sharpenStrength: v })} format={(v) => v.toFixed(1)} />
                    </Row>
                  )}
                </Card>
              )}

              {tab === "engine" && (
                <>
                  <Card title="稳定性">
                    <Toggle title="加载缓慢时保持游戏运行" hint="建议配置较低的电脑开启。" checked={o.watchdogOff} onChange={(v) => set({ watchdogOff: v })} />
                  </Card>
                  <Card title="模组菜单">
                    <Toggle title="Leila 模组菜单" hint="在游戏内按 F4 打开。关闭此选项后不会加载模组菜单。" checked={o.modMenu} onChange={(v) => set({ modMenu: v })} />
                  </Card>
                  <Card title="着色器与文件">
                    <button className="settings-link" onClick={onPreloadAgain}>
                      重新编译着色器 <RefreshCw size={15} />
                    </button>
                    <button className="settings-link" onClick={() => onOpen("install")}>
                      打开安装目录 <FolderOpen size={15} />
                    </button>
                    <button className="settings-link" onClick={() => onOpen("logs")}>
                      打开日志目录 <FolderOpen size={15} />
                    </button>
                  </Card>
                  <Card title="版本">
                    <Row title="引擎">
                      <strong>{view.engineVersion ?? "无"}</strong>
                    </Row>
                  </Card>
                </>
              )}

              {tab === "share" && <SharePanel />}

              {tab === "about" && (
                <>
                  <div className="about-brand panel">
                    <img src={logo} alt="Leila" className="brand-icon" />
                    <h3>
                      你的游戏。
                      <br />
                      <span className="sunset">你的电脑。</span>
                    </h3>
                    <p>原作者 tshado。</p>
                    <span className="pill">Leila {view.appVersion} · 简体中文版</span>
                  </div>
                  <Card title="制作人员">
                    <button className="settings-link" onClick={onCredits}>
                      查看制作人员 <Info size={15} />
                    </button>
                  </Card>
                  <p className="muted about-fineprint">
                    Leila 不提供游戏及其文件。Grand Theft Auto 及相关商标归 Rockstar Games 和 Take-Two Interactive 所有。Leila 与上述公司无关联，也未获得其认可或支持。
                  </p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}

function Spec({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="spec panel">
      <span className="spec-icon">{icon}</span>
      <div>
        <strong>{value}</strong>
        <small>
          {label}
          {sub ? ` / ${sub}` : ""}
        </small>
      </div>
    </div>
  );
}
