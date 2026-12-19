globalThis.challenges=[
{
 name:'灰度发布门禁',tag:'发布自动化',ids:[5,13],
 brief:'流水线需要根据网关日志决定是否继续发布。输入的每行是版本和 HTTP 状态码。只统计 v2。当 v2 的 5xx 占比达到 1% 时输出 HOLD，否则输出 GO。没有 v2 流量时输出 NO_DATA。',
 starter:"# 读标准输入。用单引号保护 awk 的 $1 和 $2。\nawk '\n  $1 == \"v2\" {\n    # 统计总数和服务端错误数\n  }\n  END {\n    # 在这里输出唯一一行判断\n  }\n'",
 tip:'先处理样本数为零的分支。用 bad * 100 >= n 可以避开小数舍入。注意 4xx 不算服务端错误。',
 solution:`awk '$1=="v2" { n++; if($2>=500 && $2<600) bad++ }
END { if(!n) print "NO_DATA"; else print (bad*100>=n ? "HOLD" : "GO") }'`,
 tests:[['出现 5xx','v1 200\nv2 200\nv2 503\n','HOLD'],['排除旧版和 4xx','v1 502\nv2 404\nv2 200\n','GO'],['没有新版','v1 200\n','NO_DATA'],['恰好 1%','v2 200\n'.repeat(99)+'v2 500\n','HOLD'],['刚好低于 1%','v2 502\n'+'v2 200\n'.repeat(100),'GO']],
 transfer:'把固定阈值改成配置时，要校验范围、配置缺失和样本量。实际发布还要结合持续时间和对照组。'
},
{
 name:'积压恢复预估',tag:'容量规划',ids:[12,18],
 brief:'每行三个非负整数，依次是积压条数、每秒新增量、每秒消费量。逐行输出清空需要的整秒数，向上取整。积压为零输出 0，有积压且无法清空时输出 BLOCKED。',
 starter:`awk '{
  lag=$1
  net=$3-$2
  # 每一行独立判断
}'`,
 tip:'先判断是否已经清空，再判断净速度能否追上新增。正整数的向上取整可以用 int((lag+net-1)/net)。',
 solution:`awk '{net=$3-$2; if(!$1) print 0; else if(net<=0) print "BLOCKED"; else print int(($1+net-1)/net)}'`,
 tests:[['常规恢复','6000 100 150\n','120'],['净速度为零','1 100 100\n','BLOCKED'],['持续落后','40 90 60\n','BLOCKED'],['空队列','0 50 30\n','0'],['小数向上取整并逐行输出','11 3 7\n12 3 7\n1 0 4\n','3\n3\n1']],
 transfer:'模型假定流量稳定。真实值班时要用滑动窗口平滑速率，并单独检查热点分区。'
},
{
 name:'审计日志白名单',tag:'安全工程',ids:[14,15,19],
 brief:'日志按空格分隔，每项形如 key=value，字段顺序会变。每行只允许输出 trace_id 和 status 的值，用一个空格分隔，顺序固定。任一字段缺失或为空时跳过整行。不要输出其他内容。',
 starter:`awk '{
  trace=""; status=""
  for(i=1;i<=NF;i++) {
    split($i,p,"=")
    # 精确匹配字段名
  }
  # 两个字段都有值才输出
}'`,
 tip:'每行开始都要清空两个变量。只接受完整的字段名，不能用包含 trace_id 的子串代替。',
 solution:`awk '{t="";s="";for(i=1;i<=NF;i++){split($i,p,"=");if(p[1]=="trace_id")t=p[2];if(p[1]=="status")s=p[2]} if(t!=""&&s!="") print t,s}'`,
 tests:[['过滤多余信息','trace_id=T1 contact=MASKED status=200\n','T1 200'],['字段乱序','status=404 extra=demo trace_id=T2\n','T2 404'],['不能沿用上一行','trace_id=A status=201\ntrace_id=B\nstatus=400\n','A 201'],['排除近似键名','old_trace_id=T3 status=204\n',''],['空值和空行','trace_id= status=200\n\ntrace_id=T4 status=\n','']],
 transfer:'真实系统优先在采集源头使用结构化白名单。这个练习限定简单格式。带空格、引号或嵌套对象的记录需要可靠的解析器。'
},
{
 name:'P95 延迟巡检',tag:'可观测性',ids:[7,10,13],
 brief:'每行是一个整数毫秒值。按从小到大排序，取第 ceil(0.95 × N) 个值（从 1 开始），输出这个值。空输入输出 NO_DATA。注意数值排序与字符串排序的区别。',
 starter:`sort -n | awk '
  { t[NR]=$1 }
  END {
    # NR 是总行数，按最近秩定义取值
  }'`,
 tip:'第 20 个请求很慢时，20 条请求的 P95 对应排序后第 19 条。用 int((95*NR+99)/100) 计算序号。',
 solution:`sort -n | awk '{t[NR]=$1} END{if(NR)print t[int((95*NR+99)/100)];else print "NO_DATA"}'`,
 tests:[['数值排序','10\n3\n92\n1000\n','1000'],['空输入','','NO_DATA'],['单个请求','7\n','7'],['单个极端值','8000\n'+'45\n'.repeat(19),'45'],['恰好 100 条','500\n'.repeat(5)+'99\n'.repeat(95),'99']],
 transfer:'大规模监控中不要直接平均各台机器的 P95。使用能合并的直方图桶，在聚合后估计总体分位数。'
}]
