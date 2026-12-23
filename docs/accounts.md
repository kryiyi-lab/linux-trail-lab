# 学习账号与进度同步

登录是可选的。访客可以在本机完成所有课程。登录后，基础课、工单记录、作答、收藏、错题和脚本草稿会同步到账号。自由终端文件、独立终端历史和正在运行的模拟现场不上传。请勿在练习中输入真实业务数据、客户信息或密钥。

## 记录如何分开保存

- 游客继续使用浏览器的 localStorage。登录时默认保留这份记录，不上传。只有云端没有记录时，网页才会询问是否复制本机学习记录。取消会从空白账号开始，原有游客记录会保留。
- 点击「GitHub 登录」后，在 GitHub 授权页确认。首次授权会自动创建学习账号。请在同一标签页完成授权，网站通过 Supabase Auth 客户端和 PKCE 处理回调。网站不请求仓库权限，也不保存 GitHub 访问令牌。Supabase 会话和学习副本保存在当前标签页的 sessionStorage。用完共享电脑时请退出登录。
- 登录时加载云端快照。每次编辑先更新当前标签页，再合并短时间内的多次修改并提交。页面顶部显示「同步中」时请等它完成。离线修改可在同一标签页内重试。关闭标签页前请下载未同步的记录。
- 数据库按用户 ID 启用行级安全策略。用户 ID 默认由 auth.uid() 填写，客户端只能写入自己的 payload 字段。每次更新都检查上次读取的版本，数据库触发器负责递增版本号。
- 两台设备同时修改时，先保存成功的版本保留在云端。另一台设备会显示「未同步」。先下载备份，再在主课堂的账号面板载入云端版本。系统不会自动合并。导入 JSON 会替换当前整份进度，登录时也会更新云端。

## 给独立部署者

1. 新建自己的 Supabase 项目，执行 [数据库迁移](../supabase/migrations/202612210001_learning_progress.sql)。不要重复执行已经应用的迁移。保留 RLS 与最小列权限。
2. 打开 [GitHub OAuth App 创建页](https://github.com/settings/applications/new)。填写应用名称，Homepage URL 填网站部署目录的 HTTPS 地址，保留末尾斜杠。Authorization callback URL 填 Supabase 提供的回调地址 `https://<项目 ID>.supabase.co/auth/v1/callback`。
3. 在 Supabase 的 Authentication → Sign In / Providers 中启用 GitHub，填入上一步获得的 Client ID 和新生成的 Client Secret 并保存。关闭 Email，保留 Allow new users to sign up 开启。Client Secret 只填在 Supabase 后台。
4. 在 Authentication → URL Configuration 中，将 Site URL 设为 Homepage URL，并在 Redirect URLs 中添加同一地址。主课堂和基础课共用这个地址。授权完成后会回到发起登录的页面。
5. 修改 [account-config.js](../dist/account-config.js) 的 origin、项目 URL 和 sb_publishable_ 开头的公开密钥。独立部署和本地开发请使用自己的测试项目。不要在网页、仓库或日志中写入数据库密码、secret key 或 service_role。清空 URL 和公开密钥即可仅启用游客模式。
6. 执行 `npm test`。修改客户端依赖后先运行 `npm ci`，再运行 `node scripts/auth-vendor.mjs` 重新打包。前端部署只需要 dist 目录。

## 上线验收

- 在主课堂和基础课分别测试 GitHub 授权、取消和返回。首次登录后完成一道题，在另一个浏览器用同一账号登录，检查进度。
- 使用两个受控测试账号分别作答。退出后应恢复原有游客记录。新账号不应看到其他账号的作答。
- 在两个浏览器载入同一账号，先后修改一份旧记录。后保存的一端应提示冲突。断网编辑后恢复连接，验证自动重试。
- 登录后在「能力复盘」导入备份，再重新登录确认云端内容。导入前保留原记录副本。
