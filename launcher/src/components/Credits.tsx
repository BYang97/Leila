import { Dialog } from "./Dialog";
import { SocialLinks } from "./SocialLinks";

export function Credits({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="制作人员" onClose={onClose}>
      <div className="dialog-body">
        <div>
          <span className="kicker">原作者</span>
          <h3 style={{ fontSize: 26, fontWeight: 650, letterSpacing: -0.8, marginTop: 8 }}>
            tshado<span className="accent">.</span>
          </h3>
          <p className="muted">Leila 基于多个开源项目开发，由原作者持续更新。</p>
        </div>
        <div className="build-row" style={{ width: "100%" }}>
          <div>
            <strong>V 引擎</strong>
            <small>Leila 使用的运行引擎。</small>
          </div>
        </div>
        <SocialLinks />
        <p className="muted about-fineprint">
          Leila 不提供游戏及其文件。Grand Theft Auto 及相关商标归 Rockstar Games 和 Take-Two Interactive 所有。Leila 与上述公司无关联，也未获得其认可或支持。Leila 是按 GNU 通用公共许可证第 3 版发布的自由软件。
        </p>
      </div>
    </Dialog>
  );
}
