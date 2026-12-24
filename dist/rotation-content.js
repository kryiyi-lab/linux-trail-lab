// Keep the objective visible in exam mode, and reveal the method only on request.
function rotationContent(t){
  const checks=[
    {
      label:t('检查订单日志的轮转策略','Inspect the order log policy'),
      goal:t('找到订单服务的轮转配置，确认按什么周期切分文件、旧日志是否压缩。','Find the rotation interval and compression setting for order logs.'),
      explain:t('cat 读取文件。/etc/logrotate.d/ 存放各服务的规则，orders 是订单服务的配置文件。','cat reads a file. Look for the orders file under /etc/logrotate.d/.'),
      sample:'cat /etc/logrotate.d/orders',
      finding:t('monthly 按月轮转，nocompress 保留原始大小。规则里没有容量阈值。','Monthly rotation, no compression and no size threshold.')
    },{
      label:t('确认定时器状态和下次触发时间','Check the timer state and next run'),
      goal:t('logrotate.timer 是 systemd 管理的定时器名。查它的状态，在 Loaded 行找主文件的绝对路径，再看 Active 和 Trigger。','logrotate.timer is a systemd timer name. Look for the main file path on the Loaded line, then check Active and Trigger.'),
      explain:t('systemctl 按单元名查询，无需先进入文件所在目录。Loaded 表示从哪里加载，Active 表示当前状态，Trigger 是下次触发时间，Triggers 列出到点后启动的服务。','systemctl accepts a unit name from any directory. Loaded shows the file, Active the state, Trigger the next run and Triggers the service to start.'),
      sample:'systemctl status logrotate.timer',
      finding:t('定时器在等待下次触发，到点后会启动 logrotate.service。再查文件里的周期。','The timer is waiting to start logrotate.service. Read the unit file to verify the interval.')
    },{
      label:t('确认最近一次轮转任务的退出状态','Verify the last service exit status'),
      goal:t('在服务日志里找退出状态，判断是执行报错，还是规则没有触发。','Read the service log to distinguish a failed run from an unmet rotation condition.'),
      explain:t('journalctl 的 -u 只显示指定单元的日志。看 logrotate.service 的 status 和退出码。','journalctl -u filters by unit. Look for status and the exit code of logrotate.service.'),
      sample:'journalctl -u logrotate.service',
      finding:t('退出码为 0，说明任务执行成功。接下来要核对轮转条件。','Exit code 0 confirms a successful run. Check the policy next.')
    },{
      label:t('定位定时器文件，核对检查周期','Locate the timer file and verify its schedule'),
      goal:t('用 systemctl cat 读取 logrotate.timer。核对首行的文件路径，在 [Timer] 段找 OnCalendar，判断每天检查几次。','Use systemctl cat to read logrotate.timer. Verify the source path on the first line, then find OnCalendar in [Timer]. How often is the log checked?'),
      explain:t('systemctl cat 用单元名读取磁盘上的主文件和覆盖配置，每段开头的 # 标明来源。也可用 cat 加上 Loaded 行里的完整路径读取主文件。普通 cat 只读指定文件。','systemctl cat shows the main file and any drop-ins on disk, each headed by its # path. Plain cat with the path from Loaded reads only that file.'),
      sample:'systemctl cat logrotate.timer',
      finding:t('本机主文件为 /lib/systemd/system/logrotate.timer。OnCalendar=daily 表示每天检查，订单规则 monthly 才决定何时切分。','The main file here is /lib/systemd/system/logrotate.timer. OnCalendar=daily schedules daily checks, while monthly controls rotation.')
    }
  ]
  const stages=[
    {
      name:t('定位根因','Diagnose'),short:t('查证据','Inspect'),
      headline:t('凌晨两点，磁盘还会再满吗？','Will the disk fill up again?'),
      story:t('移走 35G 旧日志后，根分区从 98% 降到 63%。同事说轮转任务每天都在跑。那份 35G 的日志是怎么留下的？','Moving a 35G archive reduced disk usage from 98% to 63%. Your teammate says logrotate runs daily. How did the archive grow so large?'),
      concept:t('检查周期与轮转条件','Schedule vs. policy'),
      why:t('定时器决定什么时候检查，logrotate 的规则决定检查时是否切分文件。任务可以成功退出，却没有切分任何文件。','The timer decides when to check. The policy decides when to rotate. A successful check can leave every file untouched.')
    },{
      name:t('修改轮转策略','Set policy'),short:t('改策略','Policy'),
      headline:t('明天之前，先管住这份日志','Put a size guard on the active log'),
      story:t('活动日志已达 15G。要求每天轮转，超过 1G 可提前轮转。保留 7 份，延迟一轮压缩，跳过空文件。新文件权限为 0640，属主 ops，属组 adm。轮转后让 orders 服务重新打开日志。','The active log is 15G. Rotate daily or earlier above 1G. Keep seven archives, delay compression one cycle and skip empty files. Use 0640 ops adm for new files, then reopen the log in orders.'),
      concept:t('轮转后的文件描述符','Open file descriptors'),
      why:t('旧文件改名后，进程仍可能向原文件写入。本模拟服务支持 reload 重开日志。生产中先确认服务的重开方式和目录权限，再决定用哪条指令。','Renaming a file does not close a writer’s file descriptor. Here orders supports reload. Verify the real service’s reopen mechanism and permissions before deployment.'),
      label:t('修改配置并执行模拟预检','Edit the policy and run a dry check'),
      goal:t('先改周期和大小限制，再检查保留份数、压缩和新文件权限。最后补上轮转后的服务动作。','Review schedule and size, then retention, compression, file ownership and the post-rotation action.'),
      explain:t('daily 可与 maxsize 共用。size 会覆盖周期条件。rotate 7 保留 7 份，可能不到 7 天。compress 配合 delaycompress 从第二份归档开始压缩。postrotate 与 endscript 之间写重开指令。','Use daily with maxsize. size overrides time criteria. rotate 7 keeps seven files, which may cover less than a week. compress with delaycompress skips the newest archive. Put the reopen command between postrotate and endscript.'),
      sample:RotationModel.example
    },{
      name:t('验证定时器','Test the timer'),short:t('验轮转','Timing'),
      headline:t('设了 1G，为什么还能涨到 29G？','Why can a 1G limit still allow 29G?'),
      story:t('从 15 GiB 积压开始，每小时追加 600 MiB。先运行原来的每日检查，再改为每小时检查并保留补跑。对比 24 小时后的归档和磁盘用量。','Start with 15 GiB and add 600 MiB per hour. Run the daily schedule, then check hourly with catch-up enabled. Compare disk usage and archives after 24 hours.'),
      concept:t('阈值与检查间隔','Threshold and check interval'),
      why:t('maxsize 只在 logrotate 运行时生效。它不能阻止两次检查之间的写入。磁盘预留空间还要覆盖突发增长、压缩延迟和轮转失败。','maxsize is checked only when logrotate runs. Budget for writes between checks, bursts, delayed compression and failed runs.'),
      label:t('调整 systemd 定时器，验证压缩结果','Adjust the systemd timer and verify compression'),
      goal:t('先观察每日检查的峰值。保留 /lib 下的软件包原文件，在下面的 /etc 覆盖文件里调整周期。重跑后核对 access.log.1 和 access.log.2.gz。','Check the daily peak. Keep the vendor file under /lib intact and edit the /etc drop-in below. Rerun and verify access.log.1 and access.log.2.gz.'),
      explain:t('空的 OnCalendar= 清除继承的日程。下一行设置 hourly，Persistent=true 会补跑错过的任务。手动改文件后要让 systemd 重新加载配置，重启定时器并用 list-timers 核对。','Clear inherited times with an empty OnCalendar=. Then set hourly. Persistent=true catches up missed runs. On a host, run daemon-reload, restart the timer and check list-timers.'),
      sample:RotationModel.timer
    },{
      name:t('验证告警','Test alerts'),short:t('测告警','Alerts'),
      headline:t('轮转失效，谁能第一时间知道？','Who gets paged if rotation fails?'),
      story:t('根分区使用率超过 90% 时立即告警。轮转服务连续失败 2 分钟才告警。调整规则，模拟故障，再验证恢复后告警能否解除。','Alert immediately above 90% root usage, but wait for two continuous minutes of rotation failure. Inject a fault, recover the service and check both alerts clear.'),
      concept:t('等待、触发与解除','Pending, firing and resolved'),
      why:t('表达式成立但未达到 for 时长时，告警处于 PENDING。条件持续满足后进入 FIRING。条件消失后恢复。此处假设 Node Exporter 已暴露文件系统和 systemd 指标。','An alert stays pending until its for duration elapses. It fires while the condition holds, then resolves. This lab assumes filesystem and systemd metrics from Node Exporter.'),
      label:t('配置 Prometheus 并验证两条告警','Configure Prometheus and test both alerts'),
      goal:t('关注时间线的两个时刻：刚发生故障和持续两分钟后。磁盘与服务应该在不同时间触发。','Compare the instant of failure with two minutes later. Disk and service alerts should fire at different times.'),
      explain:t('磁盘用量按 1 − 可用空间 ÷ 总容量计算。服务指标等于 1 表示失败。for 只控制服务告警的等待时间。','Disk usage is 1 − available / total. The failed-state metric equals 1 on failure. Only the service rule has a for delay.'),
      sample:'RootDiskHigh    > 90%\nLogrotateFailed  for: 2m'
    },{
      name:t('提交复盘','Write handoff'),short:t('写复盘','Review'),
      headline:t('早班同事能接手这次变更吗？','Can the next shift take over?'),
      story:t('写清积压原因、验证证据和回退动作。交接本会附上本次配置、容量对比和告警规则。','Record the cause, checks and rollback steps. The handoff includes your configuration, capacity comparison and alert rules.'),
      concept:t('可验证的回退','Verifiable rollback'),
      why:t('先保留原始配置，明确什么时候暂停变更。恢复文件并重新加载后，还要检查进程写入目标、磁盘用量和下次调度。','Keep the previous configuration and define a stop condition. After rollback, verify the write target, disk usage and next run.'),
      label:t('用自己的话记录三项交接内容','Write three distinct handoff notes'),
      goal:t('分别回答发生了什么、凭什么确认有效、变更失败如何处理。每项至少 8 个字符。','Explain what happened, how you verified it and how to recover from failure. Write at least eight characters per answer.'),
      explain:t('自检：写入目标已切到新 inode，后续轮转出现 .gz，告警能触发和解除。回退后要再次检查。','Self-check: writes move to a new inode, later archives use .gz and alerts fire and clear. Repeat checks after rollback.'),
      sample:t('示例结构：观察到的指标 → 证据 → 判断 → 动作 → 验收。用这次模拟的具体数据填写。','Example structure: metric → evidence → finding → change → verification. Use measurements from this run.')
    }
  ]
  const lookup=[
    [t('不知道单元名时，先看 UNIT 和 ACTIVATES 两列。','Find the unit and its target under UNIT and ACTIVATES.'),'systemctl list-timers --all | grep logrotate'],
    [t('查看 Loaded 行括号里的路径。Active 是当前状态，Trigger 是下一次触发时间。','Find the path in parentheses on Loaded. Read Active for the state and Trigger for the next run.'),'systemctl status logrotate.timer'],
    [t('只取主文件路径。FragmentPath 是 systemd 加载的主文件，--value 隐藏属性名。','Get the loaded main file. --value omits the property name.'),'systemctl show -p FragmentPath --value logrotate.timer'],
    [t('检查有没有额外配置。本机 DropInPaths 为空，表示没有加载覆盖文件。','Check for loaded overrides. An empty DropInPaths means there are none on this host.'),'systemctl show -p DropInPaths logrotate.timer'],
    [t('对照磁盘上的文件。每个文件开头的 # 后面都是它的路径。','Inspect the files on disk. Each # header gives the path of a source file.'),'systemctl cat logrotate.timer']
  ]
  return {stages,checks,lookup}
}
