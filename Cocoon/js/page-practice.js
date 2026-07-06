// ============================================================
// 模拟练习模块 — 仅 inspector 可用，与正式考核完全独立
// ============================================================

// 时间格式化辅助
function fmtTime(seconds){
  const m=Math.floor(seconds/60),s=seconds%60;
  return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}

/* ---------- 练习列表 ---------- */
function renderPracticeList(){
  const user=getUser();
  if(user.role!=='inspector'){navigate('dashboard');return}

  const sessions=getPracticeSessions();
  const hasActive=state.currentPractice&&state.currentPractice.status==='in_progress';

  function renderHistory(sessions){
    if(sessions.length===0) return '<div class="text-center text-gray" style="padding:2rem"><i data-lucide="inbox" style="width:48px;height:48px;display:block;margin:0 auto 1rem;color:var(--gray-300);"></i>暂无练习记录</div>';
    return `<div class="exam-cards">${sessions.map(s=>{
      const mins=Math.floor(s.usedSeconds/60),secs=s.usedSeconds%60;
      const pct=s.totalQuestions>0?Math.round(s.correctCount/s.totalQuestions*100):0;
      return `<div class="exam-card finished">
        <div style="display:flex;align-items:center;gap:.375rem;margin-bottom:.5rem">
          <span class="status-dot finished"></span>
          <span class="text-sm font-bold">已完成</span>
          <span style="margin-left:auto;font-size:.75rem;padding:.125rem .5rem;border-radius:999px;background:var(--gray-100);color:var(--gray-500);">模拟练习</span>
        </div>
        <div style="font-size:1.0625rem;font-weight:600;margin-bottom:.75rem;color:var(--gray-900)">
          练习 #${s.id} · ${s.totalQuestions}题/${s.timeLimitMinutes}分钟
        </div>
        <div class="meta">
          <span style="color:${pct>=60?'var(--success-500)':'var(--error-500)'};font-weight:700;">${s.score||pct} 分</span>
          <span>答对 ${s.correctCount}/${s.totalQuestions}</span>
          <span>用时 ${mins}分${secs}秒</span>
          <span>${new Date(s.submittedAt).toLocaleString('zh-CN')}</span>
        </div>
        <div style="border-top:1px solid var(--gray-100);padding-top:.75rem">
          <button class="btn btn-outline btn-sm" style="width:100%" data-practice-result="${s.id}">
            <i data-lucide="bar-chart-2" style="width:14px;height:14px;"></i>查看详情
          </button>
        </div>
      </div>`}).join('')}</div>`;
  }

  wrapLayout('模拟练习','首页 / 模拟练习',`
    <div class="page-header">
      <div class="flex-between">
        <div>
          <h1>模拟练习</h1>
          <p class="page-desc">随时自测，反复练习，成绩仅自己可见</p>
        </div>
        <button class="btn btn-primary" id="start-practice-btn">
          <i data-lucide="play" style="width:16px;height:16px;"></i>开始模拟练习
        </button>
      </div>
    </div>
    ${hasActive?`<div class="note" style="background:var(--warning-50);border-left-color:var(--warning-500);color:var(--warning-700);margin-bottom:1.25rem">
      <strong>⚠️ 您有一个进行中的练习</strong> — <a href="javascript:navigate('practice-taking')" style="color:var(--warning-700);text-decoration:underline;font-weight:600;">继续练习</a>
    </div>`:''}
    <div style="margin-top:1rem">${renderHistory(sessions)}</div>
  `);

  if(typeof lucide!=='undefined') lucide.createIcons();
  document.getElementById('start-practice-btn').addEventListener('click',showStartPracticeModal);
  document.querySelectorAll('[data-practice-result]').forEach(el=>{
    el.addEventListener('click',()=>navigate('practice-result',{sessionId:parseInt(el.dataset.practiceResult)}));
  });
}

/* ---------- 开始练习弹窗 ---------- */
function showStartPracticeModal(){
  const overlay=document.createElement('div');overlay.className='modal-overlay';
  overlay.innerHTML=`<div class="modal-container" style="max-width:440px">
    <div class="modal-header">
      <h3><i data-lucide="play" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>开始模拟练习</h3>
      <button class="modal-close" id="close-practice-modal"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body">
      <p class="text-gray text-sm" style="margin-bottom:1.25rem">系统将从题库中随机抽题，练习结果仅自己可见，不计入任何排名。</p>
      <div class="form-group"><label class="form-label">题目数量</label>
        <select class="form-select" id="practice-qty">${[5,10,15,20,30].map(n=>`<option value="${n}" ${n===10?'selected':''}>${n} 题</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">时间限制</label>
        <select class="form-select" id="practice-time">${[10,15,20,30,45,60].map(n=>`<option value="${n}" ${n===15?'selected':''}>${n} 分钟</option>`).join('')}</select></div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-outline" id="cancel-practice">取消</button>
      <button class="btn btn-primary" id="confirm-practice"><i data-lucide="play" style="width:14px;height:14px;"></i>开始练习</button>
    </div></div>`;
  document.body.appendChild(overlay);
  if(typeof lucide!=='undefined') lucide.createIcons();

  document.getElementById('close-practice-modal').addEventListener('click',()=>overlay.remove());
  document.getElementById('cancel-practice').addEventListener('click',()=>overlay.remove());
  overlay.addEventListener('click',(e)=>{if(e.target===overlay)overlay.remove()});
  document.getElementById('confirm-practice').addEventListener('click',()=>{
    const qty=parseInt(document.getElementById('practice-qty').value);
    const time=parseInt(document.getElementById('practice-time').value);
    overlay.remove();
    startPractice(qty,time);
  });
}

/* ---------- 开始练习 ---------- */
function startPractice(totalQuestions,timeLimitMinutes){
  const user=getUser();
  // 从已发布样照中随机抽题（模拟练习不做机构过滤）
  const pool=SAMPLES.filter(s=>s.status==='published');
  if(pool.length<totalQuestions){showToast('题库样照不足，当前可选 '+pool.length+' 张，需要 '+totalQuestions+' 张','error');return}

  const shuffled=[...pool].sort(()=>Math.random()-0.5);
  const selected=shuffled.slice(0,totalQuestions);

  const questions=selected.map((s,i)=>({
    id:i+1,sampleId:s.id,typeId:s.typeId,grade:s.grade,
    typeName:s.typeName||(COCOON_TYPES.find(t=>t.id===s.typeId)||{}).name||'',
    institution:s.institution,defectFile:s.defectFile
  }));

  const sessionId=Date.now();
  state.currentPractice={id:sessionId,totalQuestions,timeLimitMinutes,status:'in_progress',startedAt:new Date().toISOString()};
  state.practiceQuestions=questions;
  state.practiceAnswers={};
  state.practiceSkipped=[];
  state.practiceCurrentIdx=0;
  state.practiceTimeLeft=timeLimitMinutes*60;

  navigate('practice-taking');
}

/* ---------- 练习作答页（与正式考核布局一致） ---------- */
function renderPracticeTaking(){
  const qs=state.practiceQuestions;
  const idx=state.practiceCurrentIdx;
  const q=qs[idx];
  const ans=state.practiceAnswers[idx]||{};

  if(!q){navigate('practice-list');return}
  const mins=Math.floor(state.practiceTimeLeft/60),secs=state.practiceTimeLeft%60;
  const timeStr=String(mins).padStart(2,'0')+':'+String(secs).padStart(2,'0');
  const answeredCount=Object.keys(state.practiceAnswers).length;

  const progressHtml=qs.map((_,i)=>{
    let cls='unanswered';
    if(i===idx) cls='current';
    else if(state.practiceAnswers[i]) cls='answered';
    else if(state.practiceSkipped.includes(i)) cls='skipped';
    return`<div class="progress-cell ${cls}" data-practice-idx="${i}">${i+1}</div>`;
  }).join('');

  app.innerHTML=`
  <div class="navbar">
    <div class="logo-area">
      <div class="logo-icon">茧</div>
      <span class="logo-text">练习 #${state.currentPractice.id}</span>
      <span class="exam-badge practice" style="margin-left:.5rem">模拟练习</span>
    </div>
    <div class="user-area">
      <div class="exam-timer ${state.practiceTimeLeft<300?'warning':''}" id="practice-timer">
        <i data-lucide="clock" style="width:20px;height:20px;vertical-align:middle;"></i> <span id="practice-timer-text">${timeStr}</span>
      </div>
      <button class="btn btn-danger" id="submit-practice-btn"><i data-lucide="send" style="width:16px;height:16px;"></i>交卷</button>
    </div>
  </div>
  <div class="exam-layout">
    <!-- 左侧：3D查看器 -->
    <div class="exam-viewer-section">
      <div class="card">
        <div class="card-body" style="padding:1rem">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem">
            <span style="font-weight:600;font-size:1rem;">第 ${idx+1} 题 / 共 ${qs.length} 题</span>
            <div class="viewer-controls">
              <button class="btn btn-sm" data-view="front"><i data-lucide="eye" style="width:14px;height:14px;"></i>正面</button>
              <button class="btn btn-sm" data-view="side"><i data-lucide="rotate-cw" style="width:14px;height:14px;"></i>侧面</button>
              <button class="btn btn-sm" data-view="top"><i data-lucide="arrow-up" style="width:14px;height:14px;"></i>顶面</button>
              <button class="btn btn-sm" data-view="bottom"><i data-lucide="arrow-down" style="width:14px;height:14px;"></i>底面</button>
            </div>
          </div>
          <div class="viewer-container" id="practice-viewer" style="height:100%;min-height:400px"></div>
        </div>
      </div>
    </div>

    <!-- 右侧：答题面板 -->
    <div class="exam-answer-panel">
      <div class="card">
        <div class="card-body">
          <div class="form-label mb-1" style="display:flex;align-items:center;gap:0.5rem;">
            <i data-lucide="tag" style="width:16px;height:16px;color:var(--primary-500);"></i>蚕茧类别
          </div>
          <div class="radio-group mb-2" id="practice-type-group">
            ${getActiveTypes().map(t=>`<div class="radio-btn ${ans.typeId===t.id?'selected':''}" data-type="${t.id}">${t.name}</div>`).join('')}
          </div>
          <div class="form-label mb-1" style="display:flex;align-items:center;gap:0.5rem;">
            <i data-lucide="award" style="width:16px;height:16px;color:var(--primary-500);"></i>质量等级
          </div>
          <div class="radio-group mb-2" id="practice-grade-group">
            ${GRADES.map(g=>`<div class="radio-btn ${ans.grade===g?'selected':''}" data-grade="${g}">${GRADE_NAMES[g]}</div>`).join('')}
          </div>
          <div style="display:flex;gap:.75rem;margin-top:1.25rem">
            <button class="btn btn-outline" id="practice-skip-btn"><i data-lucide="skip-forward" style="width:14px;height:14px;"></i>跳过</button>
            <button class="btn btn-primary" style="flex:1" id="practice-save-next-btn"><i data-lucide="save" style="width:14px;height:14px;"></i>保存并下一题</button>
          </div>
        </div>
      </div>

      <!-- 答题进度 -->
      <div class="card" style="margin-top:1rem;">
        <div class="card-body">
          <h4 style="font-size:.875rem;font-weight:600;margin-bottom:.75rem;display:flex;align-items:center;gap:0.5rem;">
            <i data-lucide="list-checks" style="width:16px;height:16px;color:var(--primary-500);"></i>答题进度
          </h4>
          <div class="progress-grid">${progressHtml}</div>
          <div class="text-sm" style="margin-top:.75rem">
            <div style="display:flex;align-items:center;gap:.375rem;margin-bottom:.25rem"><span class="dot dot-green"></span>已答 ${answeredCount}</div>
            <div style="display:flex;align-items:center;gap:.375rem;margin-bottom:.25rem"><span class="dot dot-orange"></span>跳过 ${state.practiceSkipped.length}</div>
            <div style="display:flex;align-items:center;gap:.375rem"><span class="dot dot-gray"></span>未答 ${qs.length-answeredCount-state.practiceSkipped.length}</div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  if(typeof lucide!=='undefined') lucide.createIcons();

  // 初始化 3D 查看器
  const viewerObj=initViewer(document.getElementById('practice-viewer'));
  document.querySelectorAll('[data-view]').forEach(btn=>btn.addEventListener('click',()=>setPresetView(viewerObj,btn.dataset.view)));

  // 类别/等级选择
  let selectedType=ans.typeId||null,selectedGrade=ans.grade||null;
  document.querySelectorAll('#practice-type-group .radio-btn').forEach(el=>el.addEventListener('click',()=>{selectedType=parseInt(el.dataset.type);document.querySelectorAll('#practice-type-group .radio-btn').forEach(b=>b.classList.remove('selected'));el.classList.add('selected')}));
  document.querySelectorAll('#practice-grade-group .radio-btn').forEach(el=>el.addEventListener('click',()=>{selectedGrade=parseInt(el.dataset.grade);document.querySelectorAll('#practice-grade-group .radio-btn').forEach(b=>b.classList.remove('selected'));el.classList.add('selected')}));

  // 保存并下一题
  document.getElementById('practice-save-next-btn').addEventListener('click',()=>{
    if(selectedType&&selectedGrade){state.practiceAnswers[idx]={typeId:selectedType,grade:selectedGrade};state.practiceSkipped=state.practiceSkipped.filter(i=>i!==idx)}
    state.practiceCurrentIdx++;
    if(state.practiceCurrentIdx>=qs.length) state.practiceCurrentIdx=qs.length-1;
    navigate('practice-taking');
  });
  // 跳过
  document.getElementById('practice-skip-btn').addEventListener('click',()=>{
    if(!state.practiceSkipped.includes(idx)) state.practiceSkipped.push(idx);
    state.practiceCurrentIdx++;
    if(state.practiceCurrentIdx>=qs.length) state.practiceCurrentIdx=qs.length-1;
    navigate('practice-taking');
  });
  // 进度格点击跳转
  document.querySelectorAll('.progress-cell').forEach(el=>el.addEventListener('click',()=>{state.practiceCurrentIdx=parseInt(el.dataset.practiceIdx);navigate('practice-taking')}));
  // 交卷
  document.getElementById('submit-practice-btn').addEventListener('click',()=>doPracticeSubmit(false));

  // 倒计时
  clearInterval(state.practiceTimer);
  state.practiceTimer=setInterval(()=>{
    state.practiceTimeLeft--;
    const el=document.getElementById('practice-timer-text');
    if(el){
      const m=Math.floor(state.practiceTimeLeft/60),s=state.practiceTimeLeft%60;
      el.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
      if(state.practiceTimeLeft<300) el.parentElement.className='exam-timer warning';
    }
    if(state.practiceTimeLeft<=0){
      clearInterval(state.practiceTimer);state.practiceTimer=null;
      showToast('时间到，自动交卷','warning');
      doPracticeSubmit(true);
    }
  },1000);
}

/* ---------- 交卷（与正式考核 doSubmit 一致） ---------- */
function doPracticeSubmit(isAuto){
  if(!isAuto){
    const unanswered=state.practiceQuestions.length-Object.keys(state.practiceAnswers).length;
    if(unanswered>0&&!confirm('还有 '+unanswered+' 题未作答，确认交卷？'))return;
  }

  if(state.practiceTimer){clearInterval(state.practiceTimer);state.practiceTimer=null}

  const qs=state.practiceQuestions;
  const answers=state.practiceAnswers;
  let correctCount=0;

  const details=qs.map((q,i)=>{
    const a=answers[i];
    const isCorrect=a&&a.typeId===q.typeId&&a.grade===q.grade;
    if(isCorrect) correctCount++;
    return {
      questionId:q.id,sampleId:q.sampleId,
      correctType:q.typeId,correctGrade:q.grade,
      answeredType:a?.typeId||null,answeredGrade:a?.grade||null,
      isCorrect
    };
  });

  const totalScore=Math.round((correctCount/qs.length)*100);
  const usedSeconds=state.currentPractice.timeLimitMinutes*60-state.practiceTimeLeft;

  const session={
    id:state.currentPractice.id,
    userId:getUser().id,
    totalQuestions:qs.length,
    timeLimitMinutes:state.currentPractice.timeLimitMinutes,
    score:totalScore,correctCount,usedSeconds,
    submittedAt:new Date().toISOString(),
    isAutoSubmit:!!isAuto
  };
  savePracticeSession(session);
  savePracticeSessionQuestions(session.id,details);

  state.currentPractice=null;
  state.practiceQuestions=[];
  state.practiceAnswers={};
  state.practiceSkipped=[];

  navigate('practice-result',{sessionId:session.id});
}

/* ---------- 练习结果 ---------- */
function renderPracticeResult(){
  const user=getUser();
  const sessionId=state.pageParams.sessionId;
  const sessions=getPracticeSessions();
  const session=sessions.find(s=>s.id===sessionId);
  if(!session){navigate('practice-list');return}

  const details=getPracticeSessionQuestions(sessionId);
  const pct=session.totalQuestions>0?Math.round(session.correctCount/session.totalQuestions*100):0;
  const mins=Math.floor(session.usedSeconds/60),secs=session.usedSeconds%60;

  wrapLayout('练习结果','首页 / 模拟练习 / 结果',`
    <div class="page-header">
      <div class="flex-between">
        <div><h1>练习结果</h1><p class="page-desc">练习 #${session.id} · ${new Date(session.submittedAt).toLocaleString('zh-CN')}</p></div>
        <button class="btn btn-primary" id="back-to-practice-btn"><i data-lucide="rotate-ccw" style="width:16px;height:16px;"></i>再来一次</button>
      </div>
    </div>
    <div class="score-card" style="background:#fff;border:1px solid var(--gray-200);border-radius:12px;padding:2rem;text-align:center;margin:1.5rem 0">
      <div style="font-size:4rem;font-weight:700;color:${session.score>=60?'var(--success-500)':'var(--error-500)'};line-height:1">${session.score}</div>
      <div style="font-size:1.125rem;color:var(--gray-600);margin:.5rem 0">${session.score>=60?'🎉 表现不错':'💪 继续加油'}</div>
      <div style="display:flex;justify-content:center;gap:2rem;margin-top:1rem;font-size:.875rem;color:var(--gray-500)">
        <span>答对 <strong>${session.correctCount}/${session.totalQuestions}</strong></span>
        <span>用时 <strong>${mins}分${secs}秒</strong></span>
      </div>
      <div class="text-sm text-gray" style="margin-top:.75rem;padding:.375rem .75rem;background:var(--gray-50);border-radius:6px;display:inline-block">
        <i data-lucide="info" style="width:14px;height:14px;vertical-align:middle"></i> 练习成绩仅自己可见，不计入任何排名统计
      </div>
    </div>
    ${details.length>0?`<div class="exam-cards">${details.map((d,i)=>{
      const type=getActiveTypes().find(t=>t.id===d.correctType);
      const ansType=getActiveTypes().find(t=>t.id===d.answeredType);
      const ctName=type?.name||'?',cgName=GRADE_NAMES[d.correctGrade]||'?';
      const atName=ansType?.name||'未作答',agName=d.answeredGrade?GRADE_NAMES[d.answeredGrade]:'-';
      return `<div class="exam-card finished">
        <div style="display:flex;align-items:center;gap:.5rem;margin-bottom:.75rem">
          <span class="status-dot ${d.isCorrect?'finished':'rejected'}"></span>
          <span style="font-weight:600">第 ${i+1} 题</span>
          <span style="margin-left:auto;font-size:.8125rem;padding:.125rem .5rem;border-radius:4px;background:${d.isCorrect?'var(--success-50)':'var(--error-50)'};color:${d.isCorrect?'var(--success-600)':'var(--error-600)'}">${d.isCorrect?'正确':'错误'}</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:.75rem;font-size:.8125rem;margin-bottom:.75rem">
          <div><span class="text-gray">正确答案：</span><strong>${ctName} · ${cgName}</strong></div>
          <div><span class="text-gray">你的答案：</span><strong style="color:${d.isCorrect?'var(--success-600)':'var(--error-600)'}">${atName} · ${agName}</strong></div>
        </div>
        <div style="border-top:1px solid var(--gray-100);padding-top:.75rem">
          <button class="btn btn-outline btn-sm view-sample-btn" data-sample-id="${d.sampleId||''}" data-qnum="${i+1}" data-correct="${ctName} · ${cgName}" data-answer="${atName} · ${agName}">
            <i data-lucide="eye" style="width:14px;height:14px;"></i> 查看样照
          </button>
        </div>
      </div>`}).join('')}</div>`:'<div class="text-center text-gray" style="padding:2rem">暂无答题详情</div>'}
  `);

  if(typeof lucide!=='undefined') lucide.createIcons();
  document.getElementById('back-to-practice-btn').addEventListener('click',()=>navigate('practice-list'));
  // 查看样照按钮
  document.querySelectorAll('.view-sample-btn').forEach(btn=>{
    btn.addEventListener('click',(e)=>{
      e.stopPropagation();
      showSampleViewerModal({
        sampleId:btn.dataset.sampleId,
        qNum:parseInt(btn.dataset.qnum),
        correctLabel:btn.dataset.correct,
        answerLabel:btn.dataset.answer
      });
    });
  });
}
