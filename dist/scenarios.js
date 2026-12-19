// Snapshots, expected observations, remediation plans and interview rubrics.
const newLabs=[]
function incident(name,headline,host,metric,series,unit,after,story,evidence,gate,options,correct,verify,lesson,question,response,source){
  newLabs.push({name,headline,host,metric,series,unit,after,story,evidence,gate,options,correct,verify,lesson,question,response,source})
}
const doc={
  probes:'https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/',
  linux:'https://docs.kernel.org/accounting/psi.html',dns:'https://www.rfc-editor.org/rfc/rfc1035',
  tls:'https://www.rfc-editor.org/rfc/rfc5280',sql:'https://www.postgresql.org/docs/current/using-explain.html',
  redis:'https://redis.io/docs/latest/develop/reference/eviction/',kafka:'https://kafka.apache.org/documentation/',
  slo:'https://sre.google/workbook/alerting-on-slos/',retry:'https://sre.google/sre-book/addressing-cascading-failures/',
  auth:'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html',
  log:'https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html',
  session:'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html',
  limit:'https://www.rfc-editor.org/rfc/rfc6585',cache:'https://www.rfc-editor.org/rfc/rfc9111'
}
// Each row names a local evidence file. A solution can use any read/filter pipeline that preserves the signal.
incident('K8s 就绪探针','容器都在跑，为什么没人接单？','kube-ops','就绪副本',[6,6,5,4,3,2],' / 6',6,
'午餐高峰前，订单服务滚动更新。看板上六个 Pod 都是 Running，网关却只剩两个可用后端。新镜像只改了健康检查接口，发布平台已暂停放量。先找出流量为什么进不去。',
[
 ['pods.txt','NAME       READY  STATUS    RESTARTS\norders-a   1/1    Running   0\norders-b   1/1    Running   0\norders-c   0/1    Running   0\norders-d   0/1    Running   0\norders-e   0/1    Running   0\norders-f   0/1    Running   0',
 '比较 Pod 的运行与就绪状态','kubectl get pods','Running 说明容器在运行，0/1 表示唯一的容器还没准备好接流量。','0/1','get pods 列出当前命名空间的副本。留意 READY 和 RESTARTS 两列。'],
 ['events.log','orders-c  Normal Started\norders-c  Warning Unhealthy Readiness probe failed: HTTP 404\norders-d  Warning Unhealthy Readiness probe failed: HTTP 404',
 '查看探针失败的原因','kubectl describe pod orders-c','404 表示应用有响应，但检查的路径没有对应资源。加长等待时间不会让路径出现。','404','describe pod 加副本名，查看事件中的 Readiness 失败原因。'],
 ['release.diff','deployment readinessProbe.path=/health\nimage v42 exposes /ready 200\nimage v42 /health 404\nlivenessProbe.path=/live 200',
 '对照发布契约与探针路径','cat ~/incident/release.diff','新镜像只在 /ready 返回就绪。存活探针仍然正常，解释了为什么重启次数为零。','/ready']
],['有几个副本在运行却不能接流量？',4,'总数减去 READY 为 1/1 的数量。'],
[['直接增加到 12 个副本','新副本沿用错误路径，反而占用更多资源。'],['在单个新副本修正就绪路径，确认流量后再滚动更新',''],['将存活探针和就绪探针都改成永远成功','这样会把未就绪的实例放进负载均衡。']],1,
['ready=6/6 endpoints=6 probe_404=0\ncheckout_ok=100/100 window=5m','6/6','同时确认可用后端数和合成订单成功率。'],
'在金丝雀副本上验证 /ready，等六个后端都恢复再继续发布。若就绪数再次下降，回退到上一组匹配的镜像和探针。','为什么不把数据库连通性直接放进存活探针？','共享依赖短暂失败时，所有实例可能同时重启。存活探针用于发现实例自身无法恢复的故障，就绪检查才决定能否接流量。',doc.probes)
incident('磁盘 I/O 延迟','负载飙到 18，CPU 却在休息','node-io','写入延迟',[4,5,11,34,62,86],' ms',6,
'日志归档开始后，订单提交超时。主机有 8 个核，值班群建议马上扩 CPU。负载包含等待不可中断 I/O 的任务，先区分算力不足和磁盘排队。',
[
 ['vmstat.txt','r  b  us sy id wa\n2  1   9  3 83  5\n2 16  10  4 25 61','比较可运行和阻塞队列','vmstat 1 2','末行只有 2 个可运行任务，16 个阻塞。wa 高表示 CPU 时间有相当一部分记在 I/O 等待。','16','按一秒间隔查看两次采样，首行是历史汇总，重点看后一行。'],
 ['disk.txt','Device r_await w_await aqu-sz %util\nvda    3.2     86      22     98\nvdb    2.1     4       1      20','确定哪块盘的写等待高','iostat -xz 1 2','vda 的写请求平均等待 86ms，队列也长。仅凭单个 util 数字不能确认瓶颈。','86','-x 展示扩展指标，-z 忽略无活动设备。w_await 包括排队时间。'],
 ['writers.log','volume=vda writer=orders rate_mib=20\nvolume=vda writer=archive rate_mib=180\nvolume=vdb writer=metrics rate_mib=10','找出同一设备上的主要写入者','grep vda ~/incident/writers.log','归档和交易日志共用 vda，后台任务把前台写入挤到了队尾。','archive']
],['归档占 vda 写入吞吐的百分之几？填百分数。',90,'用归档速率除以 vda 上两种流量之和，再乘 100。'],
[['限制归档并发，错开业务高峰，保留订单写入',''],['优先扩容 CPU','可运行队列不长，扩 CPU 不能直接缩短磁盘写等待。'],['关掉所有归档和备份，不安排补跑','这会留下恢复数据缺口，先限速并确定补跑窗口。']],0,
['w_await_ms=6 blocked=1 archive_resume=scheduled\norder_p99_ms=88 goal_ms=150','w_await_ms=6','写等待与订单尾延迟一起下降才算好转。'],
'限速后台写入，确认归档仍可追上保留期限。长期将归档与订单日志分盘。','怎样验证两者的因果关系？','先对齐归档启动时间与等待曲线。在受控窗口内逐步下调并发，比较同一块盘的队列、延迟和订单 P99，并排除同期流量变化。',doc.linux)
incident('DNS 缓存切换','机房切换后，部分请求还跑去旧地址','dns-ops','旧址流量',[100,88,57,39,37,36],'%',0,
'14:00 把入口切到新集群，14:02 仍有用户命中旧地址。旧集群尚未下线，两个地址都是实验网段。请判断是发布失败，还是不同层的缓存还在生效。',
[
 ['authority.txt','14:02 authoritative\nshop.example. 60 IN A 192.0.2.20','确认权威记录当前指向','cat ~/incident/authority.txt','权威端已发布新地址。现在的 TTL 只影响以后拿到这份记录的缓存。','192.0.2.20'],
 ['resolver.txt','14:02 edge-a remaining_ttl=180 ip=192.0.2.10\n14:02 edge-b remaining_ttl=42 ip=192.0.2.20','比较两个递归解析器的缓存','grep edge ~/incident/resolver.txt','edge-a 的旧答案还有 180 秒才过期，edge-b 已刷新。','remaining_ttl=180'],
 ['cutover.log','13:59 previous_ttl=300 old=192.0.2.10\n14:00 change A and TTL together\n14:02 old_backend healthy=true','还原 TTL 调整时间','tail -n 3 ~/incident/cutover.log','变更当天才调低 TTL，原来已缓存 300 秒的用户不会马上重新查询。','previous_ttl=300']
],['按 edge-a 的剩余 TTL，至少还要等多少分钟才到缓存过期点？',3,'秒数除以 60。长连接寿命还要另外考虑。'],
[['立即下线旧集群','旧缓存和长连接仍在使用它。'],['反复修改权威记录催促递归服务器刷新','更改权威端不会主动推送到所有已有缓存。'],['双端保持兼容，监测旧址连接排空后再摘除','']],2,
['edge-a=192.0.2.20 edge-b=192.0.2.20\nold_traffic=0% active_old_connections=0 window=10m','old_traffic=0%','对比多地解析结果、旧址流量和存量连接。'],
'下次提前至少一个旧 TTL 窗口降 TTL。切换后保留旧端回退能力，观察真实流量再下线。','为什么 TTL 到期了还会有旧连接？','TTL 约束的是缓存答案的有效期。连接池、客户端内部缓存和已有长连接可能继续复用旧地址。',doc.dns)
incident('TLS 证书轮换','证书已续期，为什么仍有用户告警？','edge-ops','异常节点',[0,0,1,2,2,2],' / 8',0,
'证书平台显示续期成功，移动端仍有握手失败。入口有 8 个等权节点。拿到的是内部巡检快照，先比较证书制品和节点正在提供的版本。',
[
 ['renew.log','order=shop result=issued serial=R42\nnot_after_days=89 bundle=fullchain','确认本次签发结果','grep issued ~/incident/renew.log','签发系统完成了发证，但还不能证明各个入口加载成功。','R42'],
 ['fleet.txt','edge-01 R42 valid\nedge-02 R42 valid\nedge-03 R41 expired\nedge-04 R42 valid\nedge-05 R42 valid\nedge-06 R41 expired\nedge-07 R42 valid\nedge-08 R42 valid','筛选仍提供过期证书的节点','grep expired ~/incident/fleet.txt','03 和 06 两个节点仍使用 R41，造成间歇性失败。','R41'],
 ['deploy.log','edge-03 reload=skipped reason=bundle_missing\nedge-06 reload=skipped reason=bundle_missing\nothers reload=ok','查明为什么没有切换','grep skipped ~/incident/deploy.log','两个节点因缺少证书链文件跳过重载，任务没有把失败汇总到平台状态。','bundle_missing']
],['两个异常节点占节点总数的百分之几？',25,'异常节点数除以 8 再乘 100。这个数并不等于真实失败率。'],
[['只在签发平台重新申请一次','签发已成功，交付步骤仍然缺文件。'],['逐台摘流，补齐证书链并校验后平滑加载，逐台验收',''],['先放宽客户端证书校验','绕过校验会损失服务身份保障。']],1,
['served_serial_R42=8/8 expired=0 chain_ok=8/8\nhandshake_ok=200/200 hostname_ok=8/8','expired=0','从入口确认实际提供的序列号、完整链和主机名。'],
'续期任务要一直追踪到线上握手成功。保留健康节点承接流量，失败节点继续摘流，禁止回退到过期证书。','如何避免续期平台再次报假绿？','分别监控签发、分发和加载。按域名和入口节点做定期握手检查，检测剩余天数、证书链与名称匹配。',doc.tls)
incident('SQL 慢查询','订单列表从 30ms 变成两秒','pg-ops','接口 P95',[30,32,85,480,1370,2100],' ms',38,
'订单页加了按时间倒序展示。数据库没有明显锁等待，但接口 P95 突然升高。P95 是排序后约 95% 请求不超过的耗时。用脱敏的执行计划做判断。',
[
 ['routes.log','GET /orders p95_ms=2100 db_ms=2040\nGET /profile p95_ms=32 db_ms=8','区分接口与数据库耗时','grep orders ~/incident/routes.log','慢请求主要耗在数据库，先调查查询路径。','db_ms=2040'],
 ['plan.txt','Limit rows=20\n  Sort Key: created_at DESC\n    Seq Scan on orders actual_rows=200\n    Filter: account_id = $1\n    Rows Removed by Filter: 999800','查看访问路径和过滤代价','cat ~/incident/plan.txt','顺序扫描读取了大量最终丢弃的行，最后还需要排序。','999800'],
 ['indexes.txt','orders_pkey (id)\norders_time (created_at)\nstaging candidate (account_id, created_at DESC) p95_ms=38 write_cost=+3%','比较现有索引与压测结果','grep candidate ~/incident/indexes.txt','账号等值条件放在前面，时间顺序放在后面，能按需读取前 20 条。索引也有写入成本。','write_cost=+3%']
],['本次顺序扫描检查了多少行？包括返回和过滤掉的行。',1000000,'扫描节点返回 200 行，另外有 999800 行被过滤。'],
[['按评审计划并发建组合索引，监控写压力与复制延迟',''],['把所有请求的超时提高到 10 秒','慢请求继续占用连接，可能拖垮连接池。'],['直接删除时间索引以减少写放大','没有检查其他查询的依赖，且仍缺少账号维度。']],0,
['plan=IndexScan rows_read=20 p95_ms=38\nreplication_lag_s=1 write_cost=+3% result_consistent=true','rows_read=20','同时确认读取行数、返回顺序、写入和副本延迟。'],
'发布前复现真实数据分布，评估建索引期间的空间和锁风险。写压力超预算时暂停推广，按变更预案回退。','为什么不能只看开发库的执行时间？','统计信息、冷热缓存、数据量和账号分布都会影响计划。要对照执行计划、实际行数及高峰期分位数。',doc.sql)
incident('Redis 热点缓存','整点一到，数据库就报警','cache-ops','回源请求',[240,260,280,4150,6200,8000],' /s',300,
'每晚 20 点，热门商品详情页短暂变慢。请求总量稳定。怀疑是缓存容量不足，或热点键在同一时间失效。',
[
 ['cache.log','19:59 hits=9700 misses=300\n20:00 hits=2000 misses=8000\n20:01 hits=8800 misses=1200','找出命中率突变的窗口','grep 20:00 ~/incident/cache.log','20 点这一秒每 10000 个请求中只有 2000 个命中缓存。','misses=8000'],
 ['memory.txt','used_memory=3GiB maxmemory=8GiB\nevicted_keys_delta=0 expired_keys_delta=1630','区分容量淘汰与自然过期','cat ~/incident/memory.txt','有剩余容量，淘汰数没增加，过期数却突然上涨。','expired_keys_delta=1630'],
 ['jobs.log','19:00 preload items=1630 ttl_s=3600 jitter_s=0\n20:00 same_key_parallel_loads=71','检查预热和并发回源','cat ~/incident/jobs.log','统一预热加相同 TTL 让键一起过期。同一键的并发加载又放大了回源。','jitter_s=0']
],['20:00 的缓存命中率是多少？填百分数。',20,'命中数除以命中数和未命中数之和，乘 100。'],
[['扩容 Redis 并保留原过期策略','容量有余量，同步过期仍会出现。'],['所有商品永久缓存','价格变化后旧值可能一直存在。'],['在新鲜度预算内打散过期时间，合并同键回源并限制并发','']],2,
['peak_db_qps=300 hits=9700 misses=300\nprice_stale_over_sla=0 coalesced=true','peak_db_qps=300','跨过下一个整点，确认回源峰值和数据新鲜度。'],
'先保护数据库，再分批预热。TTL 抖动要服从价格时效要求，对同一键的并发加载只发起一次。','如果所有实例都做进程内请求合并，会剩下多少次加载？','最坏仍可能每实例一次。结合实例数评估总回源量，再决定是否需要跨实例协调或统一限流。',doc.redis)
incident('Kafka 消费积压','包裹已出库，短信还没发','stream-ops','积压消息',[200,400,800,2800,4400,6000],' 条',0,
'短信消费者最近上线了更快的批处理逻辑。消费组有 4 个分区和 4 个消费者，积压却还在涨。需要先找瓶颈，再计算清空时间。',
[
 ['lag.txt','partition lag\n0 0\n1 0\n2 6000\n3 0','找出积压集中的分区','sort -k2,2nr ~/incident/lag.txt','只有分区 2 积压，新增第五个同组消费者不会自动拆分这个分区。','6000'],
 ['consumer.log','partition=2 key=campaign send_rate=60/s incoming=100/s\nprovider_timeout=0 duplicates=0','对比目标分区进出速率','grep partition=2 ~/incident/consumer.log','每秒净增加 40 条。下游没有超时，热点键把流量集中到了一个分区。','incoming=100/s'],
 ['replay.txt','batch=50 sustained=150/s incoming=100/s\nordered=true idempotency=pass provider_limit=180/s','查看回放测得的安全吞吐','cat ~/incident/replay.txt','批处理回放达到每秒 150 条，仍在下游限额内，顺序和幂等检查通过。','sustained=150/s']
],['以回放速度持续消费，清空当前 6000 条积压需要几秒？',120,'净消化速度是消费速率减新增速率，不能直接除以总吞吐。'],
[['把消费位点直接推到末尾','未发送的短信会被跳过。'],['灰度启用已验证的批量参数，按分区监控积压和重复率',''],['同组消费者从 4 扩到 20，分区保持不变','单个分区仍只分配给一个同组消费者。']],1,
['partition=2 lag=0 elapsed_s=120\nprovider_rate=150/s duplicate_sends=0 missing=0','lag=0','确认位点推进的同时，核对下游没有漏发或重复。'],
'净处理能力恢复后再评审分区键。要保证同一业务实体内的顺序，不能只追求平均分配。','消费者处理成功后、提交位点前崩溃怎么办？','重启后可能重复消费。采用业务幂等键与可查的发送记录，对不确定结果先查单再补偿。',doc.kafka)
incident('SLO 错误预算','成功率还有 99.6%，要停发版吗？','sre-ops','预算消耗速度',[0.5,0.8,1,1.6,3,4],' 倍',0.5,
'结账服务的 30 天请求成功率目标是 99.9%。规则规定短窗和长窗都达到预算消耗速度 3 倍时暂停非必要发布。业务同事想继续推新功能。',
[
 ['policy.txt','slo=99.9% allowed_bad=0.1%\nfreeze=both_windows_at_least_3x excludes=client_4xx','确认统计口径和发布门槛','cat ~/incident/policy.txt','错误预算是目标允许的失败比例。这里统计服务端失败，排除客户请求错误。','allowed_bad=0.1%'],
 ['windows.txt','5m eligible=10000 failed=40\n1h eligible=120000 failed=420','比较短窗与长窗','cat ~/incident/windows.txt','5 分钟失败率 0.4%，1 小时失败率 0.35%，两个窗口都在超速消耗。','failed=420'],
 ['regions.log','east failed=38 trace=inventory_timeout\nwest failed=2 trace=other','定位短窗内贡献最大的区域','grep east ~/incident/regions.log','短窗 40 个失败中有 38 个在东区，与库存依赖超时相关。','inventory_timeout']
],['5 分钟窗口内，错误预算消耗速度是允许值的几倍？',4,'实际失败率除以允许失败率。两个百分数需使用相同单位。'],
[['暂停非必要发布，按容量预案分流东区并复测两个窗口',''],['继续上线，全球成功率仍高于 99%','目标是 99.9%，两个窗口均已越过团队门槛。'],['只删除短窗告警，等待月底再评估','删除告警不会减少受影响的用户。']],0,
['after_65m burn_5m=0.5x burn_1h=0.8x\neast_timeouts=0 west_capacity_ok=true','burn_1h=0.8x','等较长窗口也回落，并确认接收流量的一侧仍有余量。'],
'使用短窗发现问题，长窗过滤瞬时噪声。恢复后重新计算剩余预算，别把消耗速度当成整月剩余额度。','知道这一个小时的燃烧率，能推算出整月还剩多少预算吗？','不能。需要滚动 30 天实际请求总数和累计失败量，且要沿用同一套有效请求口径。',doc.slo)
incident('授权回归','客服看不到自己负责的工单','authz-ops','策略回归失败',[0,0,0,2,3,3],' 项',0,
'权限策略升级后，部分客服无法查看被分配的工单。系统默认拒绝。请对照已批准的权限矩阵和合成角色回归结果，在恢复功能时守住租户隔离。',
[
 ['policy.txt','assigned_agent own_queue=allow other_queue=deny\ncustomer own_ticket=allow other_ticket=deny\nall cross_tenant=deny','确认授权边界','cat ~/incident/policy.txt','要同时满足角色、资源归属和租户约束。能登录不等于可以访问任意资源。','cross_tenant=deny'],
 ['tests.log','PASS negative=18/18\nFAIL agent-A assigned expected=allow actual=deny\nFAIL agent-B assigned expected=allow actual=deny\nFAIL agent-C assigned expected=allow actual=deny','查看预期与实际不一致的用例','grep FAIL ~/incident/tests.log','错误集中在应该允许的请求。拒绝类用例通过，修复后也要继续检查它们。','expected=allow'],
 ['change.txt','role_alias support_agent -> assigned_agent\npolicy_bundle=v8 missing_alias=true\ntenant_guard=enabled','核对角色映射变更','cat ~/incident/change.txt','新策略包漏掉旧角色别名，造成误拒。修复应限定在身份映射。','missing_alias=true']
],['总共 21 条回归中，目前有多少条通过？',18,'总数减失败数，注意区分测试失败与预期拒绝。'],
[['恢复已审批的角色映射，保留资源检查和默认拒绝',''],['给全体客服长期授予管理员角色','超出了工单处理所需权限。'],['只验证客服能看到工单就全量放开','仅验证允许路径，无法保证其他队列和租户仍然隔离。']],0,
['positive=3/3 negative=18/18 cross_tenant_allowed=0\naudit=complete','negative=18/18','允许与拒绝两组用例都要通过，并留下审计记录。'],
'把角色映射纳入版本管理。上线前跑角色、资源、租户三维回归，异常时回退到上一批已审批的映射。','401 和 403 如何帮助排查这类问题？','通常 401 提示需要有效认证，403 表示服务拒绝操作。仍需对照网关及应用审计，不能只靠一个状态码确定根因。',doc.auth)
incident('日志脱敏','排障日志把隐私带进了报表','log-ops','敏感字段命中',[0,0,0,14,37,60],' 条',0,
'合规监控报告调试日志携带不应入库的字段。演练只提供字段名和汇总数量，禁止复制原始记录。要止住新增、控制已有副本并保持可追踪性。',
[
 ['scan.txt','window=5m total=3000 flagged=60\nsource=profile-v7 field=contact_raw count=60','确认影响范围','cat ~/incident/scan.txt','知道是哪个版本、哪类字段和多少条记录，就可以决定处置范围，无需调取明文。','flagged=60'],
 ['collector.txt','profile-v6 mode=allowlist fields=trace_id,status\nprofile-v7 mode=debug_all\nretention=30d','比较采集策略','grep profile ~/incident/collector.txt','v7 调试模式扩大了采集字段。源端和采集端都应当限制字段。','debug_all'],
 ['sinks.txt','main_log restricted=true\nanalytics_copy restricted=false\narchive restricted=true','清点下游副本','cat ~/incident/sinks.txt','分析副本的访问限制还没落实。仅修复日志生成端不能处理已产生的数据。','analytics_copy']
],['本窗口内异常日志占比是多少？填百分数。',2,'异常数除以总数，再乘 100。'],
[['把原始日志复制到群里让业务确认','不必要的复制会扩大接触范围。'],['直接清空所有审计和历史记录','需要按留存与事件处置要求保全必要证据。'],['关闭全量调试，恢复字段白名单，限制副本访问并启动合规处置','']],2,
['flagged=0 trace_id_present=100%\nsinks_restricted=3/3 review_ticket=OPEN','sinks_restricted=3/3','确认新增被阻断、追踪字段仍可用。历史处置单继续跟进。'],
'新增泄露已经止住。按审批流程处理历史副本、核查访问记录，得到合规确认前不关闭事件。','哪些字段能帮助排障又减少隐私暴露？','优先使用随机请求标识、耗时、版本和状态分类。禁止直接记录会话凭据、完整请求体或个人联系方式。',doc.log)
incident('会话安全','单点登录成功，却一直回到登录页','sso-ops','登录回环',[0,1,2,12,28,40],'%',0,
'外部身份平台改为跨站 POST 回调，部分浏览器在认证成功后仍回到登录页。只看合成浏览器测试和 Cookie 属性，不接触任何真实会话值。',
[
 ['flow.log','authorize result=ok\ncallback method=POST site=cross-site state_cookie=absent\napp_session=not_created','定位登录断点','grep callback ~/incident/flow.log','认证平台返回成功，但浏览器没有在跨站 POST 中带回短期关联 Cookie。','state_cookie=absent'],
 ['cookies.txt','sso_state SameSite=Lax Secure HttpOnly MaxAge=180\napp_session SameSite=Lax Secure HttpOnly','比较关联 Cookie 与业务会话','cat ~/incident/cookies.txt','显式 Lax 通常不会随跨站 POST 发送。业务会话与临时关联标记不必使用相同策略。','sso_state SameSite=Lax'],
 ['browser.txt','same_site_control ok=60 total=60\ncross_site_post ok=0 total=40\nstate_and_nonce_check=required','对照两组浏览器回归','cat ~/incident/browser.txt','仅跨站回调组失败。仍需保留一次性关联、来源约束和重放保护。','cross_site_post']
],['合成测试共 100 次，当前登录成功率是多少？填百分数。',60,'把两组成功数相加，再除以总次数。'],
[['移除回调关联校验','无法再证明回调属于刚才发起的登录流程。'],['仅对短期关联 Cookie 评审使用 None 和 Secure，保留 HttpOnly、校验与业务会话限制',''],['把所有 Cookie 永久改成跨站可用','扩大了业务会话随跨站请求发送的范围。']],1,
['same_site=60/60 cross_site=40/40 invalid_state_rejected=20/20\nbusiness_session=Lax replay_rejected=true','invalid_state_rejected=20/20','确认正常回调恢复，同时错误关联和重放仍被拒绝。'],
'分离登录事务标记与长期会话，结合浏览器兼容性测试。若平台限制跨站 Cookie，评审支持的回调模式并准备回滚。','HttpOnly 能否代替 CSRF 防护？','不能。HttpOnly 限制脚本直接读取 Cookie，浏览器仍可能自动发送它。敏感操作仍需校验请求来源和防伪标记。',doc.session)
incident('网关限流','同一栋办公楼的人都被限流了','quota-ops','误限流请求',[0,0,3,12,24,32],'%',0,
'企业客户共用一个网络出口，升级后正常成员频繁收到 429。核对限流粒度和下游容量，确保修复后异常流量仍受控。',
[
 ['quota.txt','route=export identity=authenticated\nbucket=egress_ip rate=100/min\nbackend_safe=600/min','检查限额和统计维度','cat ~/incident/quota.txt','共享出口将不同成员放进了同一个桶。下游容量仍然是硬约束。','bucket=egress_ip'],
 ['tenant.txt','team=A active_users=50 requests=250 limited=150\nteam=B active_users=10 requests=50 limited=0','计算团队的平均请求量','grep team=A ~/incident/tenant.txt','A 团队成员平均请求不高，总流量却超过了单一出口配额。','requests=250'],
 ['window.log','all_routes=1000 false_429=320\napp_p95_ms=45 cpu=32%\npolicy_test user_quota=10/min tenant_cap=300/min global_cap=550/min','查看误限流和回放配置','cat ~/incident/window.log','多层限额可以兼顾用户公平、租户配额和全局保护，不能只靠平均数。','global_cap=550']
],['A 团队这个窗口每名活跃成员平均发起多少次请求？',5,'团队总请求数除以活跃人数，包括已被限流的请求。'],
[['按可信身份和租户分层限流，保留总量保护与匿名流量约束',''],['把所有出口限额提高到每分钟 10000','超出下游可安全处理的范围。'],['让客户端遇到 429 就立即重试','同步重试会放大拥塞，应遵守 Retry-After 并退避。']],0,
['false_429=0 overload_blocked=50/50\npeak_allowed=540/min retry_after=present','overload_blocked=50/50','检查误伤、过载阻断、全局峰值和等待提示。'],
'先在影子模式对比误伤率，再小范围上线。身份来自服务端认证上下文，持续监控共享出口和极端流量。','为什么限流后仍要监测并发量？','固定速率下请求变慢，在途请求会增加。可以同时设置并发上限、超时和有界队列。',doc.limit)
incident('综合 · 重试风暴','限时开售，支付依赖慢了四倍','war-room','下游请求',[850,920,1030,1740,2260,3000],' /s',1050,
'大促开始，用户流量只增长了一点，支付依赖却被压满。你是现场负责人。需要把入口请求、调用链、超时预算和支付一致性放到一张时间线上。',
[
 ['traffic.tsv','service rps\ngateway 1000\npayment 3000\norders 1000','对比入口与下游调用量','cat ~/incident/traffic.tsv','用户请求只有每秒 1000，下游调用放大了三倍。扩入口实例可能增加下游压力。','payment 3000'],
 ['trace.log','trace=T07 op=pay attempt=1 timeout_ms=400\ntrace=T07 op=pay attempt=2 timeout_ms=400\ntrace=T07 op=pay attempt=3 status=unknown','追踪同一笔逻辑请求','grep T07 ~/incident/trace.log','一次逻辑请求出现三次下游尝试。超时仅代表调用方没有按时收到结果。','attempt=3'],
 ['budget.txt','request_deadline_ms=900 pay_p99_ms=820\nmax_attempts=3 backoff_ms=0 max_inflight=2000\nprovider_safe_rps=1300','核对调用预算和供应商容量','cat ~/incident/budget.txt','三次完整超时就需要 1200ms，超过整条链路预算。无退避的重试进一步放大压力。','provider_safe_rps=1300'],
 ['ledger.log','timeout_orders=80 confirmed_paid=64 confirmed_failed=12\nunknown=4 duplicate_charge=0 reconciliation=enabled','确认超时订单的最终状态','cat ~/incident/ledger.log','已有 64 笔超时订单实际支付成功，必须先查单再处理未知状态。','unknown=4']
],['按入口和支付 RPS 计算，平均每笔入口请求产生几次支付调用？',3,'支付 RPS 除以入口 RPS。独立检查总超时是否超过 900 毫秒。'],
[['每次超时立即补一次扣款','超时可能已经成功，存在重复扣款风险。'],['先扩容网关再提高重试次数','故障在依赖端，不能把额外压力推给下游。'],['限制并发和重试预算，未知订单进入幂等查单与对账，必要时有序降级','']],2,
['gateway=1000/s payment=1050/s within_capacity=true\nunknown=0 duplicate_charge=0 payment_success=99.95%','duplicate_charge=0','同时核对调用放大倍数、未知订单数、重复扣款和用户成功率。'],
'先降低下游负载，分阶段恢复流量。引入退避、抖动和全链路超时预算。让支付与客服团队共同核对未知订单归零。','请用一分钟向业务负责人说明止损动作和恢复标准。','先说影响和不确定范围，再说限流、查单与对账。以支付成功率、未决订单、重复扣款、供应商容量为验收条件，并声明下一次同步时间。',doc.retry)
incident('综合 · 隐私隔离','新版 CDN 提速，隐私回归却亮红灯','incident-lead','隔离检查失败',[0,0,0,1,4,6],' 项',0,
'边缘缓存策略灰度后，自动化隔离检查失败。用户内容为合成标记，演练中只能查看内部回归报告。需要同时处理数据边界、回源容量和审计证据。',
[
 ['classification.txt','catalog public cacheable\naccount private no-store\nreceipt private no-store','区分可共享与私有内容','grep private ~/incident/classification.txt','个人账号与收据不应进入共享缓存。商品公共信息可另行优化。','receipt private'],
 ['regression.txt','release=71 region=east failed_isolation=6 total=120\nrelease=70 region=west failed_isolation=0 total=120\nreal_user_scope=unknown','比较新旧版的隔离回归','cat ~/incident/regression.txt','只确认了合成测试失败，不能据此宣称真实用户泄露数量。需要按事件流程评估范围。','failed_isolation=6'],
 ['distribution.log','release=71 private_rule_skipped=true\nprevious_policy=v70 validated=true\nsnapshot=sealed audit_ref=IR-20','核对策略版本与审计留存','grep -E "private|audit" ~/incident/distribution.log','私有路径策略未生效。已有封存的变更快照，先撤下风险策略，再核查影响。','private_rule_skipped=true'],
 ['capacity.txt','origin_current_rps=600 private_bypass_delta=250\nfull_bypass_delta=1100 safe_limit=1000','计算受控旁路的回源压力','cat ~/incident/capacity.txt','只让私有路径绕过缓存预计达到 850 RPS；全站绕过会到 1700 RPS，超过已知容量。','private_bypass_delta=250']
],['私有路径绕过共享缓存后，距安全上限还剩多少 RPS？',150,'安全上限减去当前流量和私有路径新增回源量。'],
[['仅降低所有内容的缓存时间','即便短暂共享私有内容也不可接受。'],['停灰度，隔离私有路径并清理受影响缓存，保全审计、启动范围核查，监控回源',''],['只回退代码，不处理存量缓存','旧的缓存对象可能继续被提供，必须验证清理和回归。']],1,
['private_cache_hits=0 purge=complete isolation_pass=240/240\norigin_rps=850 audit=sealed privacy_review=OPEN','isolation_pass=240/240','检查私有命中为零、清理完成、隔离回归与容量。对真实影响范围的核查仍在进行。'],
'恢复服务不等于事件结案。联动安全和隐私负责人核实影响，限制证据访问，将隔离回归和容量门槛纳入发布检查。','如果在容量未确认前就发现私有内容风险，先做什么？','优先停止不安全的共享行为。可临时降级或关闭受影响功能，同时扩容或限流。分开报告已证实事实、待核查范围和下一次更新时间。',doc.cache)
globalThis.productionLabs=newLabs
