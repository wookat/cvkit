# ADR-0002: 免登录本地优先（Local-First）与 Z Account 跨子域 SSO

- **状态**：Accepted
- **日期**：2026-12-20
- **决策人**：cvkit 核心团队

## 背景（Context）
简历工具的首次访问转化极易被登录墙打断，同时 Zalize 生态要求统一账户、会员权益与 Staff RBAC，不再在各子产品重复维护密码表与模拟支付。

## 决策（Decision）
采用 **Local-First + Z Account 静默 SSO** 混合架构：
1. 未登录用户全部数据写入 `localStorage['cvkit:guest:v1']`（`local_*` ID 前缀 + 内存快照缓存 + JSON 备份导出/恢复）；
2. `web/src/core/repo.ts` 按 `isLocalId()` 动态路由本地与云端，避免已登录打开本地草稿出现 404；
3. 生产环境通过 `.zalize.com` 跨子域 Cookie 静默换取 15 分钟 Ed25519 JWT，服务端经 `ZACCOUNT` Service Binding 无状态验签；登录后支持全量与单份一键同步上云。

## 后果（Consequences）
### 正向收益
- 零门槛即刻试用 114 套模板、母库管理、双模式编辑与 PDF/PNG/MD 导出；
- 统一账户、会员兑换码（`ZAL-*`）与 Staff RBAC 读写分离一次打通。

### 代价与缓解措施
- 需维护本地与云端两套仓储实现与 `local_* -> cloudId` 重映射；通过统一 `shared/types.ts` 与 `sync.test.ts` 自动化测试保障一致性。
