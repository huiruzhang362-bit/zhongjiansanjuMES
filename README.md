# 中建三局 MES · 本地开发与维护

当前运行入口：**主程序/中建三局主文件.html**（V486，2026-12-21）。主 HTML 为自包含运行文件。本版修复导入页面包屑返回，模型列表空状态改为单行文字，标签区最多三行并支持纵向滚动。

## 启动

```sh
python3 cacheless_server.py 8090
# http://127.0.0.1:8090/
```

也可直接打开主 HTML。开发服务仅绑定本机；响应使用 no-store，避免旧版本资源缓存。已经运行的旧服务可在方便时重启，不必清空浏览器中的 MES 业务数据。

## 目录职责

| 路径 | 用途 |
| --- | --- |
| 主程序/中建三局主文件.html | 当前运行文件、同步目标 |
| index.html | 本地预览入口，链接至正式运行文件 |
| mes-source/patches/ | 24 个独立业务脚本，按原顺序回写 |
| mes-source/styles/ | 67 个独立业务样式块，按原顺序回写 |
| mes-source/manifest.json | 块身份、加载顺序、内容哈希与 HTML 基准 |
| mes-source/data/project.json | 项目数据只读镜像 |
| mes-source/ifc/ | IFC 归类规则、回归测试与专用补丁 |
| mes-source/tools/ | 提取、同步、验证及本地服务 |
| assets/备份/ | 回滚快照、历史源码归档（交付时可排除） |
| assets/临时测试/ | IFC 等回归测试资源 |

## 日常修改

```sh
node mes-source/tools/sync.mjs --check     # 修改前确认无漂移
# 编辑 mes-source/patches/ 或 mes-source/styles/ 中对应文件
node mes-source/tools/sync.mjs --dry-run   # 预览变更，不写文件
node mes-source/tools/sync.mjs             # 原位同步，自动备份
node mes-source/tools/sync.mjs --check     # 回写后一致性检查
node mes-source/tools/test-maintenance.mjs # 隔离副本同步回归
node mes-source/tools/test-business-guards.mjs # 业务引用及删除文案回归
node mes-source/ifc/test-assignment.mjs
```

浏览器刷新后检查对应功能、样式、权限/禁用状态和滚动行为。若其他人直接修改了主 HTML，先运行 `node mes-source/tools/extract.mjs` 刷新镜像；存在未同步的源码修改时工具会拒绝覆盖。详细边界见 [源码维护规范](mes-source/README.md)。

前端交付保留正式运行 HTML、预览入口、维护源码及必要资源。103 个历史 HTML 已归档至 `assets/备份/历史HTML-前端交付前-V419.tar.gz`，逐文件核对 SHA-256 后移除原副本。归档与对应的校验清单可供本地恢复，交付时可排除 `assets/备份/`。

### V455 工单关联修复

- 修复演示模块的失效／缺失产品绑定；运行时不再按项目或产品编号指定兜底产品。
- 工艺优先精确匹配构件名称；同一分类的候选配置完全等价时才归并，存在冲突则阻止生成并提示。
- 无来源关联的演示套料任务按真实 BOM 重新分组、计算数量，配套结果是明确生成的模拟排样分配，不能用于设备生产。旧任务规格与数量不作为恢复依据。
- 重建明细见 `docs/order-demo-repair.json`。保留连接盒空分类规则和 MIC 模块整选限制。
- 回归：`node mes-source/tools/test-order-data-integrity.mjs`、`test-business-guards.mjs`、`test-order-lifecycle.mjs`，以及 `node mes-source/ifc/test-assignment.mjs`。
