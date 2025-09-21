# 权限系统设计（开发阶段梳理）

本文件梳理当前项目在“开发/模拟阶段”的权限系统现状与目标实现，便于团队统一理解与后续落地。

- 适用范围：PowerTrading 仓库（frontend、backend、auth-service）
- 状态：已引入独立认证微服务（auth-service，基于 Better Auth + Hono + MySQL），前端已移除 NextAuth 并接入新认证服务；后端 FastAPI 尚待切换。

## 1. 角色模型（Roles）

为兼容历史“模拟角色”与新认证服务的组织/团队体系，当前角色划分如下：

- 平台/组织层角色（auth-service 内部）
  - `owner`：组织拥有者，拥有组织全量权限
  - `admin`：组织管理员，管理和运维类权限
  - `member`：组织成员（对应历史“trader/交易员”）
  - `viewer`：观察者（对应历史“observer/观察员”）

- 前端 UI 映射（显示/判断用）
  - `owner|admin` → `admin`
  - `member` → `trader`
  - `viewer` → `observer`

备注：后续将引入“基于组织成员关系的角色”，以便同一用户在不同组织/团队拥有不同角色。当前阶段默认注入 `user.role`，`activeOrganizationId` 为空位（见第 3 节）。

## 2. 资源与权限（RBAC）

为覆盖历史“模块访问”与“操作级”权限，当前权限资源体系统一抽象为两类：

- 资源类型
  - `operation`：通用操作权限集合
    - 动作（actions）：`read` | `write` | `admin` | `delete` | `export`
  - `module`：功能模块访问集合
    - 模块：`dashboard` | `trading` | `settlement` | `data` | `admin`

- 角色-权限映射（默认内置，后续可落库管理）
  - `owner`/`admin`
    - `operation`: [read, write, admin, delete, export]
    - `module`: [dashboard, trading, settlement, data, admin]
  - `member`（trader）
    - `operation`: [read, write, export]
    - `module`: [dashboard, trading, settlement, data]
  - `viewer`
    - `operation`: [read]
    - `module`: [dashboard, data]

- 历史限制项（可选增强）
  - 旧后端中按角色提供限制字段（如导出大小、查询时间范围、是否可修改设置）。这些可作为后续扩展字段并入 RBAC 配置或策略服务：
    - `maxExportSize`、`maxQueryRange`、`canModifySettings` 等。

## 3. 会话与 customSession 注入

为减少二次查询，auth-service 通过 Better Auth 的 `customSession` 插件向会话注入关键字段：

- `user.role`：当前阶段默认存在（未从成员关系派生），用于前端与后端快速判断。
- `activeOrganizationId`：当前置为 null，后续实现如下：
  - 在用户加入组织后，持久化“活跃组织 ID”（cookie/localStorage/DB）
  - `customSession` 根据活跃组织查询成员关系，并注入 `activeOrganizationId` 与组织内角色/权限

前端通过 `GET /api/auth/get-session` 取得完整会话（已经过注入处理）。

## 4. 认证与组织（auth-service）

- 技术栈：Hono + Better Auth（插件：`emailAndPassword`, `admin`, `organization(teams)`, `multiSession`, `username`, `customSession`），MySQL（Drizzle 适配器）
- 关键端点
  - `ALL /api/auth/*`：Better Auth 内建（注册、登录、登出、组织、成员、邀请等）
  - `GET /api/auth/get-session`：会话桥接，返回 `{ user, session, ... } | null`
  - `GET /api/rbac/role-permissions?role=`：返回全部或指定角色的权限映射（operation/module）
  - `POST /api/rbac/has-permission`：权限校验（请求体 `{ role, permissions: { [resource]: [actions] } }`）
- CORS/代理：前端通过 Next API 代理 `/api/auth/*` → `AUTH_SERVICE_URL`

## 5. 前端接入（Next.js）

- 替换 NextAuth：已移除，改为自定义 `AuthProvider + useAuth()`
  - 登录：`useAuth().signIn({ username|email, password })` → `/api/auth/sign-in/*`
  - 登出：`useAuth().signOut()` → `/api/auth/sign-out`
  - 会话：`useAuth().session` 来自 `/api/auth/get-session`
  - UI 门控：
    - `ProtectedRoute`、`PermissionGate` 基于 `hasRole/hasPermission` 与会话字段
    - 角色显示：`getRoleDisplayName()` 使用映射后的前端角色
- 代理路由
  - `app/api/auth/[...all]/route.ts` 将 `/api/auth/*` 代理到 `AUTH_SERVICE_URL`

## 6. 后端接入（FastAPI）

- 待办：移除 `backend/app/api/endpoints/auth.py` 中模拟认证与 JWT
- 新的受保护路由依赖：
  - 从请求 Cookies 转发到 `GET {AUTH_SERVICE}/api/auth/get-session` 获取会话
  - 未登录返回 401；登录后进行“组织级资源隔离”（`resource.organization_id == activeOrganizationId`）
  - 若需操作级判断：本地按照第 2 节映射判断，或调用 `/api/rbac/has-permission`

## 7. 数据与迁移

- 存储：MySQL（`MYSQL_URL`），Drizzle 适配器
- Schema：建议在非生产先用 `npx @better-auth/cli generate` 生成；后续结合 Drizzle 迁移
- 初始数据建议：
  - 平台默认组织 + `owner/admin` 用户各 1（演示/测试环境）
  - 新用户默认 `member` 角色（见 auth-service 配置）

## 8. 路线图（与交付清单）

- 已完成
  - 独立认证服务（auth-service）引入与最小化启用
  - 前端接入（移除 NextAuth，完成登录/登出/会话/UI 权限门控）
  - RBAC 默认映射与服务端校验端点
- 待办/增强
  - FastAPI 迁移会话校验与组织级资源隔离
  - `customSession` 注入活跃组织与成员角色
  - SSO/OTP/2FA 等增强插件按需启用
  - RBAC 映射落库 + 管理端 CRUD

---

如需变更或扩展，请同步更新本文件，保持团队对权限模型的一致理解。
