let challengeId=0,runner,stopwatch
function textFile(name,text){
 const a=document.createElement('a')
 a.download=name;a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)
}
function stopGrade(){
 runner?.terminate();runner=null;clearTimeout(stopwatch)
 if($('submitCode')){$('submitCode').disabled=false;$('sampleCode').disabled=false}
}
function workshop(i=0){
 stopGrade();challengeId=i
 let c=challenges[i]
 saved.code??={}
 let entry=saved.code[i]??={}
 $('code').innerHTML=`<div class="grid">
 <aside class="problems"><div class="row"><b>脚本实战</b><small>${challenges.filter((_,j)=>saved.code[j]?.passed).length} / 4</small></div>
 ${challenges.map((p,n)=>`<button onclick="workshop(${n})" class="${n===i?'active':''}"><em>${saved.code[n]?.passed?'✓':n+1}</em>${p.name}</button>`).join('')}
 <div class="python"><b>在 WSL 里再做一遍</b><p>用 Python 实现同样的需求。脚手架附带标准库测试。</p><button onclick="pythonKit()">下载 Python 练习</button><code>python3 practice.py</code></div></aside>
 <section><div class=row><small>BASH　 /　${c.tag}</small><button onclick="downloadScript()">保存 .sh</button></div><h2>${c.name}</h2><p>${c.brief}</p>
 <div class="examples"><div><b>示例输入</b><pre></pre></div><div><b>期望输出</b><pre></pre></div></div>
 <div class="editor"><div class="row"><span>practice.sh</span><span>标准输入 · 浏览器内运行</span></div>
 <textarea id="sourceCode" rows="9" aria-label="编写 Bash 脚本" maxlength="8000" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></div>
 <div class="row gradebar"><button id=sampleCode onclick="runCode(true)">运行样例</button><button id=submitCode class=primary onclick="runCode(false)">提交 5 组测试</button></div>
 <div id=outcome role=status></div><details class=fold><summary>解题提示</summary><p>${c.tip}</p></details>
 <details class=fold id=exampleSolution><summary>查看参考实现</summary><pre></pre><p>展开参考后，这次提交会计入跟练。下次从空白编辑器开始再试。</p></details>
 <div class="row endtools"><button onclick="newDraft()">从头练习</button><button onclick="goCase(${c.ids[0]})">关联工单 · ${cases[c.ids[0]][0]}</button></div>
 </section></div>`
 $('code').querySelectorAll('.examples pre').forEach((p,n)=>p.textContent=c.tests[0][n+1])
 $('sourceCode').value=entry.draft??language.t(c.starter)
 $('sourceCode').oninput=()=>{stopGrade();entry.draft=$('sourceCode').value;$('outcome').textContent='已修改，重新提交后更新测试结果。';persist()}
 $('exampleSolution').querySelector('pre').textContent=c.solution
 $('exampleSolution').ontoggle=e=>{if(e.currentTarget.open){entry.help=true;persist()}}
 if(entry.passed)$('outcome').textContent='此前已通过全部测试。'+c.transfer
}
window.addEventListener('trail-language',()=>{
 const editor=$('sourceCode')
 if(!editor||saved.code?.[challengeId]?.draft!=null)return
 const starter=challenges[challengeId].starter
 if(editor.value===starter||editor.value===language.english(starter))editor.value=language.t(starter)
})
function downloadScript(){textFile('practice-'+(challengeId+1)+'.sh','#!/usr/bin/env bash\n'+$('sourceCode').value+'\n')}
function newDraft(){
 let e=saved.code[challengeId]
 if(e.draft&&e.draft!==challenges[challengeId].starter&&!confirm(language.t('会覆盖当前代码草稿。需要保留时请先点「保存 .sh」。确定从头练习吗？')))return
 delete e.draft;e.help=false;persist();workshop(challengeId)
}
function runCode(sample){
 stopGrade()
 const i=challengeId,c=challenges[i],entry=saved.code[i],src=$('sourceCode').value,area=$('outcome')
 if(!src.trim()){area.textContent='先输入脚本。';return}
 $('submitCode').disabled=$('sampleCode').disabled=true;area.textContent='正在独立运行每组输入…'
 const w=runner=new Worker('./grade.js',{type:'module'})
 function fail(message){if(w!==runner)return;stopGrade();area.textContent=message}
 stopwatch=setTimeout(()=>fail('运行超时。检查是否有无限循环，或缩小输入后重试。'),10000)
 w.onerror=()=>fail('无法加载脚本环境，请刷新后重试。')
 w.onmessage=({data:{results,error}})=>{
  if(w!==runner)return
  if(error)return fail(error)
  stopGrade()
  const count=results.filter(r=>r.ok).length
  area.textContent=(sample?'样例':'自动测试')+'　'+count+' / '+results.length+' 通过'
  results.forEach((r,n)=>{
    let row=document.createElement('details');row.className='testrow '+(r.ok?'yes':'no');row.open=!r.ok
    row.innerHTML='<summary></summary><pre></pre>';row.firstChild.textContent=(r.ok?'✓ ':'× ')+r.label
    let [,input,expected]=c.tests[n]
    const output=document.createElement('span')
    output.translate=false
    output.textContent=r.actual||''
    const error=document.createElement('span')
    error.translate=false;error.textContent=r.stderr||''
    const sample=input.length>160?input.slice(0,130)+'… 共 '+input.trim().split('\n').length+' 行':input||'（空）'
    row.lastChild.append(['输入',sample,'期望',expected||'（空）','实际',''].join('\n'),
      r.actual?output:'（空）','\n退出码 '+r.exit+'\n',error)
    area.append(row)
  })
  if(!sample){
    entry.attempts=(entry.attempts||0)+1
    if(count===results.length){
      entry.passed=true;entry.best=src;entry.independent=entry.independent||!entry.help
      const more=document.createElement('p');more.textContent='已通过。'+c.transfer;area.append(more)
      const nextBtn=document.createElement('button');nextBtn.className='primary';nextBtn.textContent=i===3?'查看复盘':'下一题'
      nextBtn.onclick=()=>{if(i===3)location.hash='stats';else workshop(i+1);scrollTo(0,0)};area.append(nextBtn)
      $('code').querySelector('.active em').textContent='✓'
      $('code').querySelector('aside small').textContent=challenges.filter((_,j)=>saved.code[j]?.passed).length+' / 4'
    }
    persist()
  }
 }
 w.postMessage({id:i,code:src,sample})
}
function pythonKit(){
 const snippets=challenges.map((c,i)=>'# '+(i+1)+' '+c.name+'\n# '+c.brief+'\ndef solve_'+(i+1)+'(data: str) -> str:\n    # 返回不带末尾换行的字符串，多行用 \\n 分隔。\n    raise NotImplementedError\n').join('\n')
 const suite=challenges.map((c,i)=>'    def test_task_'+(i+1)+'(self):\n        for name, data, expected in '+JSON.stringify(c.tests)+':\n            with self.subTest(case=name):\n                self.assertEqual(solve_'+(i+1)+'(data), expected)\n').join('\n')
 textFile('practice.py',language.t('# Linux 小径 · 运维开发编程作业\n# 用 Python 3 实现四个函数，再运行 python3 practice.py。初始未实现，测试会报错。\nimport unittest\n\n'+snippets+'\nclass Practice(unittest.TestCase):\n'+suite+'\nif __name__ == "__main__":\n    unittest.main(verbosity=2)\n'))
}
