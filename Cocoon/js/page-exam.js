// ============================================================
// 考试模块
// ============================================================
function getVisibleExams(user){
  let exams=[];
  if(user.role==='sysadmin') exams=EXAMS.filter(e=>e.createdBy===user.id);
  else if(user.role==='admin') exams=EXAMS.filter(e=>e.institutionIds?e.institutionIds.includes(user.institutionId):e.institutionId===user.institutionId);
  else exams=EXAMS.filter(e=>e.institutionIds?e.institutionIds.includes(user.institutionId):e.institutionId===user.institutionId);
  // 按开始时间倒序排列
  return exams.sort((a,b)=>b.startTime.localeCompare(a.startTime));
}

/* ---------- 按类别/等级比例，从已发布样照池中选取锁定题目 ---------- */
/** 最大余数法：把 100% 的比例配置，按 total 份额分配成整数份，保证合计恰好等于 total */
function allocateByRatio(ratioMap, total) {
  if (!ratioMap) return {};
  const entries = Object.entries(ratioMap).filter(([, v]) => v > 0);
  const sumPct = entries.reduce((s, [, v]) => s + v, 0);
  if (sumPct === 0) return {};
  const raw = entries.map(([k, v]) => [k, (v / sumPct) * total]);
  const floors = raw.map(([k, v]) => [k, Math.floor(v)]);
  let assigned = floors.reduce((s, [, v]) => s + v, 0);
  let remainder = total - assigned;
  const withFrac = raw.map(([k, v]) => [k, v - Math.floor(v)]).sort((a, b) => b[1] - a[1]);
  const result = {};
  floors.forEach(([k, v]) => { result[k] = v; });
  for (let i = 0; i < remainder && i < withFrac.length; i++) result[withFrac[i][0]]++;
  return result;
}

/**
 * 从已发布样照池中，按类别比例（硬约束）+ 等级比例（尽力匹配）选出 totalQuestions 道题。
 * 类别数量必须精确满足；等级只做尽力匹配，样照不足时会退化为该类别下任意等级。
 * 返回 sampleId 数组；若可用样照数不足以满足类别数量要求，返回 null。
 */
function selectExamSampleIds(pool, totalQuestions, typeRatio, gradeRatio) {
  if (pool.length < totalQuestions) return null;
  const typeTargets = allocateByRatio(typeRatio, totalQuestions);
  const gradeTargets = allocateByRatio(gradeRatio, totalQuestions);
  const remainingGradeNeed = {}; Object.entries(gradeTargets).forEach(([g, c]) => remainingGradeNeed[g] = c);
  const usedIds = new Set();
  const selected = [];
  for (const [typeIdStr, count] of Object.entries(typeTargets)) {
    const typeId = parseInt(typeIdStr);
    let need = count;
    let candidates = pool.filter(s => s.typeId === typeId && !usedIds.has(s.id));
    candidates.sort((a, b) => ((remainingGradeNeed[b.grade] > 0) ? 1 : 0) - ((remainingGradeNeed[a.grade] > 0) ? 1 : 0));
    for (const c of candidates) {
      if (need <= 0) break;
      selected.push(c); usedIds.add(c.id); need--;
      if (remainingGradeNeed[c.grade] !== undefined) remainingGradeNeed[c.grade]--;
    }
    if (need > 0) return null; // 该类别可用样照数不足
  }
  return selected.map(s => s.id);
}

function renderExamList(){
  const user=getUser();const records=getExamRecords();
  let visibleExams=getVisibleExams(user);
  const canFilter=user.role!=='inspector';
  const canCreate=user.role==='admin'||user.role==='sysadmin';

  let filterHtml='';
  if(canFilter){
    if(user.role==='sysadmin'){
      filterHtml=`<div class="filter-bar" style="margin-bottom:1.25rem">
        <div class="form-group" style="margin:0;min-width:140px"><select class="form-select" id="exam-filter-inst"><option value="">全部机构</option>${INSTITUTIONS.map(i=>`<option value="${i.id}">${i.name}</option>`).join('')}</select></div>
        <div class="form-group" style="margin:0;min-width:140px"><select class="form-select" id="exam-filter-status"><option value="">全部状态</option><option value="ongoing">进行中</option><option value="upcoming">未开始</option><option value="finished">已结束</option></select></div>
      </div>`;
    }else{
      filterHtml=`<div class="filter-bar" style="margin-bottom:1.25rem">
        <div class="form-group" style="margin:0;min-width:140px"><select class="form-select" id="exam-filter-status"><option value="">全部状态</option><option value="ongoing">进行中</option><option value="upcoming">未开始</option><option value="finished">已结束</option></select></div>
      </div>`;
    }
  }

  function renderCards(exams){
    return exams.map(exam=>{
      const status=getExamStatus(exam);
      const statusLabel={ongoing:'进行中',upcoming:'未开始',finished:'已结束'};
      const hasParticipated=records.some(r=>r.examId===exam.id&&r.userId===user.id);
      const hasAnyRecord=records.some(r=>r.examId===exam.id);
      // 检查检验员所属机构是否被停用
      const instDisabled=user.role==='inspector'&&user.institutionId&&(()=>{const inst=INSTITUTIONS.find(i=>i.id===user.institutionId);return inst&&inst.status==='disabled'})();
      let actionHtml='';
      if(user.role==='inspector'){
        if(status==='ongoing'&&!hasParticipated){
          if(instDisabled){
            actionHtml=`<button class="btn btn-outline btn-sm" style="width:100%;opacity:.5;cursor:not-allowed" disabled title="所属机构已停用，无法参加考核"><i data-lucide="lock" style="width:14px;height:14px;"></i>所属机构已停用</button>`;
          }else{
            actionHtml=`<button class="btn btn-primary btn-sm" style="width:100%" data-start="${exam.id}"><i data-lucide="play" style="width:14px;height:14px;"></i>开始考核</button>`;
          }
        }
        else if(status==='ongoing'&&hasParticipated) actionHtml=`<button class="btn btn-outline btn-sm" style="width:100%" data-result="${exam.id}"><i data-lucide="bar-chart-2" style="width:14px;height:14px;"></i>查看成绩</button>`;
        else if(status==='upcoming') actionHtml=`<div class="text-center text-gray text-sm" style="padding:.5rem 0;"><i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i> 即将开始</div>`;
        else if(status==='finished'&&hasParticipated) actionHtml=`<button class="btn btn-outline btn-sm" style="width:100%" data-result="${exam.id}"><i data-lucide="bar-chart-2" style="width:14px;height:14px;"></i>查看成绩</button>`;
        else if(status==='finished'&&!hasParticipated) actionHtml=`<div class="text-center text-gray text-sm" style="padding:.5rem 0;"><i data-lucide="x-circle" style="width:16px;height:16px;vertical-align:middle;"></i> 未参加</div>`;
      }else{
        actionHtml=`<div style="display:flex;gap:.5rem;flex-wrap:wrap">
          <button class="btn btn-outline btn-sm" style="flex:1" data-result="${exam.id}"><i data-lucide="bar-chart-2" style="width:14px;height:14px;"></i>查看成绩</button>
          ${status==='upcoming'&&exam.createdBy===user.id?`<button class="btn btn-outline btn-sm" data-edit="${exam.id}" title="仅未开始的考核可编辑"><i data-lucide="pencil" style="width:14px;height:14px;"></i>编辑</button>`:''}
          ${status==='upcoming'&&!hasAnyRecord&&exam.createdBy===user.id?`<button class="btn btn-outline btn-sm" data-delete="${exam.id}" title="仅未开始且无人作答的考核可删除" style="color:var(--error-500)"><i data-lucide="trash-2" style="width:14px;height:14px;"></i>删除</button>`:''}
        </div>`;
      }
      // 计算考核范围
      let scopeLabel='全国';
      let scopeIcon='globe';
      if(exam.institutionIds && exam.institutionIds.length===1){
        const inst=INSTITUTIONS.find(i=>i.id===exam.institutionIds[0]);
        scopeLabel=inst?.name||'本单位';
        scopeIcon='building-2';
      }
      return `<div class="exam-card ${status}">
        <div style="display:flex;align-items:center;gap:.375rem;margin-bottom:.5rem">
          <span class="status-dot ${status}"></span>
          <span class="text-sm font-bold">${statusLabel[status]}</span>
          <span style="margin-left:auto;font-size:.75rem;padding:.125rem .5rem;border-radius:999px;background:var(--primary-50);color:var(--primary-600);display:flex;align-items:center;gap:4px;">
            <i data-lucide="${scopeIcon}" style="width:12px;height:12px;"></i>${scopeLabel}
          </span>
        </div>
        <div style="font-size:1.0625rem;font-weight:600;margin-bottom:.75rem;color:var(--gray-900)">${exam.name}</div>
        <div class="meta">
          <span><i data-lucide="clock" style="width:14px;height:14px;vertical-align:middle;"></i> ${exam.timeLimitMinutes} 分钟</span>
          <span><i data-lucide="file-text" style="width:14px;height:14px;vertical-align:middle;"></i> ${exam.totalQuestions} 题</span>
          <span><i data-lucide="calendar" style="width:14px;height:14px;vertical-align:middle;"></i> ${exam.startTime}</span>
        </div>
        <div style="border-top:1px solid var(--gray-100);padding-top:.75rem">${actionHtml}</div>
      </div>`;
    }).join('');
  }

  wrapLayout('考核管理','首页 / 考核管理',`
    <div class="page-header">
      <div class="flex-between">
        <div>
          <h1>考核管理</h1>
          <p class="page-desc">${user.role==='inspector'?'参加考核、查看个人成绩':'管理考核、查看成绩统计'}</p>
        </div>
        ${canCreate?`<button class="btn btn-primary" id="create-exam-btn"><i data-lucide="plus" style="width:16px;height:16px;"></i>发布考核</button>`:''}
      </div>
    </div>
    ${filterHtml}
    <div class="exam-cards" id="exam-cards">${renderCards(visibleExams)}</div>
  `);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  // 筛选函数
  function applyExamFilter(){
    let f=getVisibleExams(user);
    const instId=document.getElementById('exam-filter-inst')?.value;
    const status=document.getElementById('exam-filter-status')?.value;
    if(instId) f=f.filter(e=>e.institutionIds&&e.institutionIds.includes(parseInt(instId)));
    if(status) f=f.filter(e=>getExamStatus(e)===status);
    document.getElementById('exam-cards').innerHTML=renderCards(f);
    if(typeof lucide!=='undefined') lucide.createIcons();
    bindExamActions();
  }

  // 绑定筛选事件（实时响应）
  const examFilterInst=document.getElementById('exam-filter-inst');
  const examFilterStatus=document.getElementById('exam-filter-status');
  if(examFilterInst) examFilterInst.addEventListener('change',applyExamFilter);
  if(examFilterStatus) examFilterStatus.addEventListener('change',applyExamFilter);

  function bindExamActions(){
    document.querySelectorAll('[data-start]').forEach(el=>el.addEventListener('click',()=>startExam(parseInt(el.dataset.start))));
    document.querySelectorAll('[data-result]').forEach(el=>el.addEventListener('click',()=>{
      const examId=parseInt(el.dataset.result);
      if(user.role==='inspector'){
        const rec=records.find(r=>r.examId===examId&&r.userId===user.id);
        if(rec) navigate('exam-result',{recordId:rec.id});
        else showToast('暂无考核记录','info');
      }else{
        showExamScoreModal(examId);
      }
    }));
    document.querySelectorAll('[data-edit]').forEach(el=>el.addEventListener('click',()=>{
      const exam=EXAMS.find(e=>e.id===parseInt(el.dataset.edit));
      if(exam) showCreateExamModal(exam);
    }));
    document.querySelectorAll('[data-delete]').forEach(el=>el.addEventListener('click',()=>deleteExam(parseInt(el.dataset.delete))));
  }
  bindExamActions();
  const createBtn=document.getElementById('create-exam-btn');
  if(createBtn) createBtn.addEventListener('click',()=>showCreateExamModal());
}

/* ---------- DELETE EXAM（仅未开始且无人作答可删） ---------- */
function deleteExam(examId){
  const exam=EXAMS.find(e=>e.id===examId);if(!exam)return;
  if(getExamStatus(exam)!=='upcoming'){showToast('仅"未开始"状态的考核可以删除','error');return}
  const hasAnyRecord=getExamRecords().some(r=>r.examId===examId);
  if(hasAnyRecord){showToast('该考核已有作答记录，无法删除','error');return}
  if(!confirm(`确定删除考核「${exam.name}」吗？此操作不可恢复。`))return;
  EXAMS=EXAMS.filter(e=>e.id!==examId);
  persistExams();
  showToast('考核已删除','success');
  navigate('exam-list');
}

/* ---------- EXAM SCORE MODAL ---------- */
function showExamScoreModal(examId){
  const exam=EXAMS.find(e=>e.id===examId);if(!exam)return;
  const user=getUser();
  let records=getExamRecords().filter(r=>r.examId===examId);
  if(user.role==='admin'){const instUsers=USERS.filter(u=>u.institutionId===user.institutionId).map(u=>u.id);records=records.filter(r=>instUsers.includes(r.userId))}
  const overlay=document.createElement('div');overlay.className='modal-overlay';

  function renderScoreTable(recordsToShow){
    if(recordsToShow.length===0) return '<div class="text-center text-gray" style="padding:2rem"><i data-lucide="inbox" style="width:48px;height:48px;display:block;margin:0 auto 1rem;color:var(--gray-300);"></i>暂无考核记录</div>';
    return `<table class="data-table"><thead><tr><th>姓名</th><th>单位</th><th>得分</th><th>答对</th><th>用时</th><th>提交时间</th></tr></thead><tbody>
    ${recordsToShow.map(r=>{const u=USERS.find(x=>x.id===r.userId);const inst=u?INSTITUTIONS.find(i=>i.id===u.institutionId):null;
    const mins=Math.floor(r.usedSeconds/60),secs=r.usedSeconds%60;
    return`<tr><td><strong>${u?.realName||'未知'}</strong></td><td class="text-gray">${inst?.name||'-'}</td><td class="font-bold" style="color:${r.score>=60?'var(--success-500)':'var(--error-500)'}">${r.score}</td><td>${r.correctCount}/${r.totalQuestions}</td><td>${mins}分${secs}秒</td><td class="text-gray text-sm">${new Date(r.submittedAt).toLocaleString('zh-CN')}</td></tr>`}).join('')}
    </tbody></table>`;
  }

  const instFilterHtml=user.role==='sysadmin'?`<div class="form-group" style="margin:0"><select class="form-select" id="score-filter-inst"><option value="">全部单位</option>${INSTITUTIONS.map(i=>`<option value="${i.id}">${i.name}</option>`).join('')}</select></div>`:'';

  overlay.innerHTML=`<div class="modal-container" style="max-width:780px;max-height:80vh;display:flex;flex-direction:column">
    <div class="modal-header" style="flex-shrink:0">
      <h3><i data-lucide="bar-chart-2" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>${exam.name} · 成绩</h3>
      <button class="modal-close" id="close-score-modal"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body" style="flex:1;overflow-y:auto">
      ${instFilterHtml?`<div class="filter-bar" style="margin-bottom:1rem">${instFilterHtml}</div>`:''}
      <div id="score-table-body">${renderScoreTable(records)}</div>
    </div></div>`;
  document.body.appendChild(overlay);

  if(typeof lucide!=='undefined') lucide.createIcons();

  document.getElementById('close-score-modal').addEventListener('click',()=>overlay.remove());
  overlay.addEventListener('click',(e)=>{if(e.target===overlay)overlay.remove()});
  const instSelect=document.getElementById('score-filter-inst');
  if(instSelect) instSelect.addEventListener('change',(e)=>{
    const instId=e.target.value;
    let filtered=records;
    if(instId){const instUsers=USERS.filter(u=>u.institutionId===parseInt(instId)).map(u=>u.id);filtered=records.filter(r=>instUsers.includes(r.userId))}
    document.getElementById('score-table-body').innerHTML=renderScoreTable(filtered);
    if(typeof lucide!=='undefined') lucide.createIcons();
  });
}

/* ---------- CREATE / EDIT EXAM MODAL ---------- */
function showCreateExamModal(editingExam){
  const isEdit=!!editingExam;
  const user=getUser();
  const overlay=document.createElement('div');overlay.className='modal-overlay';
  const visibleInsts=user.role==='sysadmin'?INSTITUTIONS:INSTITUTIONS.filter(i=>i.id===user.institutionId);

  // 类别比例输入行
  const activeTypes=getActiveTypes();
  const presetTypeRatio=isEdit&&editingExam.typeRatio?editingExam.typeRatio:null;
  const typeRows=activeTypes.map(t=>`<div class="ratio-row"><span class="type-name">${t.name}</span><input type="number" min="0" max="100" value="${presetTypeRatio&&presetTypeRatio[t.id]!==undefined?presetTypeRatio[t.id]:0}" data-type-ratio="${t.id}">%</div>`).join('');

  // 等级比例输入行
  const presetGradeRatio=isEdit&&editingExam.gradeRatio?editingExam.gradeRatio:null;
  const gradeRows=GRADES.map(g=>`<div class="ratio-row"><span class="type-name">${GRADE_NAMES[g]}</span><input type="number" min="0" max="100" value="${presetGradeRatio&&presetGradeRatio[g]!==undefined?presetGradeRatio[g]:0}" data-grade-ratio="${g}">%</div>`).join('');

  // 机构复选框（含全选）
  const preSelectedInsts=isEdit?editingExam.institutionIds:visibleInsts.map(i=>i.id);
  const instCheckboxes=visibleInsts.map(i=>`<label style="display:flex;align-items:center;gap:.375rem;font-size:.8125rem;padding:2px 0"><input type="checkbox" data-inst-check="${i.id}" ${preSelectedInsts.includes(i.id)?'checked':''} ${user.role==='admin'?'disabled':''}>${i.name}</label>`).join('');

  // 计算均分比例值（用于随机模式自动填充）
  function calcEvenRatios(count){
    if(count===0) return [];
    const base=Math.floor(100/count);
    const remainder=100-base*count;
    const arr=[];
    for(let i=0;i<count;i++) arr.push(base+(i<remainder?1:0));
    return arr;
  }

  // datetime-local 需要 'YYYY-MM-DDTHH:mm' 格式
  function toDatetimeLocal(str){ return str? str.replace(' ','T').slice(0,16) : ''; }
  const defaultStart=isEdit?toDatetimeLocal(editingExam.startTime):toDatetimeLocal(relTime(DAY_MS));
  const defaultEnd=isEdit?toDatetimeLocal(editingExam.endTime):toDatetimeLocal(relTime(8*DAY_MS));

  overlay.innerHTML=`<div class="modal-container" style="max-width:720px;max-height:90vh;display:flex;flex-direction:column">
    <div class="modal-header" style="flex-shrink:0">
      <h3><i data-lucide="edit-3" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>${isEdit?'编辑考核':'发布考核'}</h3>
      <button class="modal-close" id="close-create-exam"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body" style="flex:1;overflow-y:auto">

      <!-- 上半部分：左右对称 -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem">
        <!-- 左侧：考核基本设置 -->
        <div>
          <div class="form-label" style="font-weight:600;margin-bottom:.75rem;display:flex;align-items:center;gap:.375rem">
            <i data-lucide="settings" style="width:16px;height:16px;color:var(--primary-500);"></i>考核设置
          </div>
          <div class="form-group"><label class="form-label">考核名称 *</label><input class="form-input" id="exam-name" placeholder="如：2024年Q1考核" value="${isEdit?editingExam.name.replace(/"/g,'&quot;'):''}"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:.75rem">
            <div class="form-group"><label class="form-label">总题数 *</label><input class="form-input" id="exam-qty" type="number" min="1" max="50" value="${isEdit?editingExam.totalQuestions:10}"></div>
            <div class="form-group"><label class="form-label">作答时限（分）*</label><input class="form-input" id="exam-time" type="number" min="5" max="180" value="${isEdit?editingExam.timeLimitMinutes:30}"></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:.75rem">
            <div class="form-group"><label class="form-label">开考时间 *</label><input class="form-input" id="exam-start" type="datetime-local" value="${defaultStart}"></div>
            <div class="form-group"><label class="form-label">结束时间 *</label><input class="form-input" id="exam-end" type="datetime-local" value="${defaultEnd}"></div>
          </div>
          <p class="text-gray text-sm" style="margin-top:-.5rem">开考时间前考核为"未开始"，期间可编辑/删除；开考后进入"进行中"，题目已锁定，不可再改。</p>
        </div>

        <!-- 右侧：参与范围 -->
        <div>
          <div class="form-label" style="font-weight:600;margin-bottom:.75rem;display:flex;align-items:center;gap:.375rem">
            <i data-lucide="users" style="width:16px;height:16px;color:var(--primary-500);"></i>参与范围${user.role==='admin'?'（本机构）':''}
          </div>
          ${user.role==='sysadmin'?`<label style="display:flex;align-items:center;gap:.5rem;font-size:.8125rem;font-weight:600;padding:4px 0;margin-bottom:4px;border-bottom:1px solid var(--gray-100);cursor:pointer">
            <input type="checkbox" id="inst-select-all" ${preSelectedInsts.length===visibleInsts.length?'checked':''}> 全选 / 取消全选
          </label>`:''}
          <div id="inst-check-list" style="display:flex;flex-direction:column;max-height:180px;overflow-y:auto">
            ${instCheckboxes}
          </div>
        </div>
      </div>

      <!-- 分隔线 -->
      <div style="border-top:1px solid var(--gray-200);padding-top:1.25rem;margin-bottom:1rem">
        <label class="form-label" style="display:flex;align-items:center;gap:.5rem;margin-bottom:1rem">
          <input type="checkbox" id="exam-random" ${(!isEdit||editingExam.random)?'checked':''}> 全部随机（系统自动按类别和等级均匀分配题目）
        </label>
      </div>

      <!-- 下半部分：类别比例 & 等级比例（始终可见） -->
      <div id="ratio-sections">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem">
          <!-- 左侧：类别比例 -->
          <div>
            <div class="form-label" style="font-weight:600;margin-bottom:.75rem;display:flex;align-items:center;gap:.375rem">
              <i data-lucide="tag" style="width:16px;height:16px;color:var(--primary-500);"></i>类别比例
            </div>
            ${typeRows}
            <div class="ratio-total" id="type-total">合计：0%</div>
          </div>
          <!-- 右侧：等级比例 -->
          <div>
            <div class="form-label" style="font-weight:600;margin-bottom:.75rem;display:flex;align-items:center;gap:.375rem">
              <i data-lucide="award" style="width:16px;height:16px;color:var(--primary-500);"></i>等级比例
            </div>
            ${gradeRows}
            <div class="ratio-total" id="grade-total">合计：0%</div>
          </div>
        </div>
      </div>

    </div>
    <div class="modal-actions" style="flex-shrink:0">
      <button class="btn btn-outline" id="cancel-create-exam">取消</button>
      <button class="btn btn-primary" id="confirm-create-exam"><i data-lucide="check" style="width:14px;height:14px;"></i>${isEdit?'保存修改':'创建考核'}</button>
    </div></div>`;
  document.body.appendChild(overlay);

  if(typeof lucide!=='undefined') lucide.createIcons();

  const randomCb=document.getElementById('exam-random');
  const ratioInputs=overlay.querySelectorAll('[data-type-ratio], [data-grade-ratio]');

  // 根据随机模式更新比例输入框
  function updateRatioMode(){
    const isRandom=randomCb.checked;
    ratioInputs.forEach(el=>{
      el.disabled=isRandom;
      el.style.background=isRandom?'var(--gray-100)':'';
      el.style.color=isRandom?'var(--gray-500)':'';
    });
    if(isRandom){
      // 自动计算均分比例
      const typeEven=calcEvenRatios(activeTypes.length);
      overlay.querySelectorAll('[data-type-ratio]').forEach((el,i)=>{el.value=typeEven[i]||0});
      const gradeEven=calcEvenRatios(GRADES.length);
      overlay.querySelectorAll('[data-grade-ratio]').forEach((el,i)=>{el.value=gradeEven[i]||0});
    }
    validateForm();
  }

  randomCb.addEventListener('change',updateRatioMode);

  // 全选/取消全选
  const selectAllCb=document.getElementById('inst-select-all');
  if(selectAllCb){
    selectAllCb.addEventListener('change',()=>{
      overlay.querySelectorAll('[data-inst-check]:not([disabled])').forEach(cb=>{cb.checked=selectAllCb.checked});
    });
    // 单个 checkbox 变化时同步全选状态
    overlay.querySelectorAll('[data-inst-check]').forEach(cb=>{
      cb.addEventListener('change',()=>{
        const all=overlay.querySelectorAll('[data-inst-check]:not([disabled])');
        const checked=overlay.querySelectorAll('[data-inst-check]:not([disabled]):checked');
        selectAllCb.checked=checked.length===all.length;
        selectAllCb.indeterminate=checked.length>0&&checked.length<all.length;
      });
    });
  }

  function validateForm(){
    const nameOk=document.getElementById('exam-name').value.trim().length>0;
    let tSum=0;overlay.querySelectorAll('[data-type-ratio]').forEach(el=>tSum+=parseInt(el.value)||0);
    let gSum=0;overlay.querySelectorAll('[data-grade-ratio]').forEach(el=>gSum+=parseInt(el.value)||0);
    const tEl=document.getElementById('type-total'),gEl=document.getElementById('grade-total');
    tEl.textContent='合计：'+tSum+'%';tEl.className='ratio-total '+(tSum===100?'ok':'err');
    gEl.textContent='合计：'+gSum+'%';gEl.className='ratio-total '+(gSum===100?'ok':'err');
    document.getElementById('confirm-create-exam').disabled=!(nameOk&&tSum===100&&gSum===100);
  }

  overlay.querySelectorAll('input').forEach(el=>el.addEventListener('input',validateForm));
  // 初始化：编辑时按已保存比例校验；创建时随机模式自动填充均分比例
  if(isEdit&&!editingExam.random) validateForm(); else updateRatioMode();

  document.getElementById('close-create-exam').addEventListener('click',()=>overlay.remove());
  document.getElementById('cancel-create-exam').addEventListener('click',()=>overlay.remove());
  overlay.addEventListener('click',(e)=>{if(e.target===overlay)overlay.remove()});
  document.getElementById('confirm-create-exam').addEventListener('click',()=>{
    const name=document.getElementById('exam-name').value.trim();
    const qty=parseInt(document.getElementById('exam-qty').value)||10;
    const time=parseInt(document.getElementById('exam-time').value)||30;
    const startVal=document.getElementById('exam-start').value;
    const endVal=document.getElementById('exam-end').value;
    if(!startVal||!endVal){showToast('请填写开考时间和结束时间','error');return}
    const startTime=startVal.replace('T',' ');
    const endTime=endVal.replace('T',' ');
    if(new Date(endTime)<=new Date(startTime)){showToast('结束时间必须晚于开考时间','error');return}
    if(!isEdit && new Date(startTime)<Date.now()){showToast('开考时间不能早于当前时间','error');return}
    const isRandom=randomCb.checked;
    const selectedInsts=[];overlay.querySelectorAll('[data-inst-check]:checked').forEach(el=>selectedInsts.push(parseInt(el.dataset.instCheck)));
    if(selectedInsts.length===0){showToast('请至少选择一个参与机构','error');return}
    if(user.role==='sysadmin'&&selectedInsts.length<2){showToast('系统管理员只能创建跨机构联考，请至少选择2个参与机构','error');return}
    const typeRatio={};overlay.querySelectorAll('[data-type-ratio]').forEach(el=>typeRatio[parseInt(el.dataset.typeRatio)]=parseInt(el.value)||0);
    const gradeRatio={};overlay.querySelectorAll('[data-grade-ratio]').forEach(el=>gradeRatio[parseInt(el.dataset.gradeRatio)]=parseInt(el.value)||0);

    // 校验已发布样照总量是否满足题目数量与比例要求，题目在创建/保存时即锁定
    const pool=SAMPLES.filter(s=>s.status==='published');
    const sampleIds=selectExamSampleIds(pool,qty,typeRatio,gradeRatio);
    if(!sampleIds){showToast('已发布样照数量不足以满足当前题数与类别比例要求，请减少题数或调整比例','error');return}
    const questions=buildQuestionsFromSampleIds(sampleIds);

    if(isEdit){
      Object.assign(editingExam,{name,institutionIds:selectedInsts,totalQuestions:qty,timeLimitMinutes:time,startTime,endTime,typeRatio,gradeRatio,random:isRandom,questions});
      persistExams();
      overlay.remove();
      showToast('考核已更新：'+name,'success');navigate('exam-list');
    }else{
      const newExam={id:Date.now(),name,institutionIds:selectedInsts,totalQuestions:qty,timeLimitMinutes:time,startTime,endTime,typeRatio,gradeRatio,createdBy:getUser().id,random:isRandom,questions};
      EXAMS.unshift(newExam);
      persistExams();
      overlay.remove();
      showToast('考核已发布：'+name,'success');navigate('exam-list');
    }
  });
}

/* ---------- START EXAM ---------- */
function startExam(examId){
  const exam=EXAMS.find(e=>e.id===examId);if(!exam)return;
  // 题目已在考核创建/编辑时锁定，所有参与者共用同一套题（架构决策：考试题目创建时锁定）
  const questions=(exam.questions||[]).map((q,i)=>({id:i+1,examId:exam.id,sampleId:q.sampleId,seqNo:q.seqNo,score:q.scoreWeight,correctTypeId:q.correctTypeId,correctGrade:q.correctGrade}));
  state.currentExam=exam;state.examQuestions=questions;state.examAnswers={};state.examSkipped=[];state.examCurrentIdx=0;state.examTimeLeft=exam.timeLimitMinutes*60;
  navigate('exam-taking');
}

/* ---------- EXAM TAKING ---------- */
function renderExamTaking(){
  const exam=state.currentExam,questions=state.examQuestions,q=questions[state.examCurrentIdx];
  if(!exam||!q){navigate('exam-list');return}
  const mins=Math.floor(state.examTimeLeft/60),secs=state.examTimeLeft%60;
  const timeStr=`${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
  const answeredCount=Object.keys(state.examAnswers).length;
  const currentAnswer=state.examAnswers[q.id]||{};

  const progressHtml=questions.map((qq,i)=>{
    let cls='unanswered';
    if(i===state.examCurrentIdx) cls='current';
    else if(state.examAnswers[qq.id]) cls='answered';
    else if(state.examSkipped.includes(qq.id)) cls='skipped';
    return`<div class="progress-cell ${cls}" data-qidx="${i}">${i+1}</div>`;
  }).join('');

  app.innerHTML=`
  <div class="navbar">
    <div class="logo-area">
      <div class="logo-icon">茧</div>
      <span class="logo-text">${exam.name}</span>
      <span class="exam-badge formal" style="margin-left:.5rem">正式考核</span>
    </div>
    <div class="user-area">
      <div class="exam-timer ${state.examTimeLeft<300?'warning':''}" id="exam-timer">
        <i data-lucide="clock" style="width:20px;height:20px;vertical-align:middle;"></i> <span id="exam-timer-text">${timeStr}</span>
      </div>
      <button class="btn btn-danger" id="submit-exam-btn"><i data-lucide="send" style="width:16px;height:16px;"></i>交卷</button>
    </div>
  </div>
  <div class="exam-layout">
    <!-- 左侧：3D查看器 -->
    <div class="exam-viewer-section">
      <div class="card">
        <div class="card-body" style="padding:1rem">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem">
            <span style="font-weight:600;font-size:1rem;">第 ${q.seqNo} 题 / 共 ${questions.length} 题</span>
            <div class="viewer-controls">
              <button class="btn btn-sm" data-view="front"><i data-lucide="eye" style="width:14px;height:14px;"></i>正面</button>
              <button class="btn btn-sm" data-view="side"><i data-lucide="rotate-cw" style="width:14px;height:14px;"></i>侧面</button>
              <button class="btn btn-sm" data-view="top"><i data-lucide="arrow-up" style="width:14px;height:14px;"></i>顶面</button>
              <button class="btn btn-sm" data-view="bottom"><i data-lucide="arrow-down" style="width:14px;height:14px;"></i>底面</button>
            </div>
          </div>
          <div class="viewer-container" id="exam-viewer" style="height:100%;min-height:400px"></div>
        </div>
      </div>
    </div>

    <!-- 右侧：答题面板 -->
    <div class="exam-answer-panel">
      <!-- 答题选项 -->
      <div class="card">
        <div class="card-body">
          <div class="form-label mb-1" style="display:flex;align-items:center;gap:0.5rem;">
            <i data-lucide="tag" style="width:16px;height:16px;color:var(--primary-500);"></i>蚕茧类别
          </div>
          <div class="radio-group mb-2" id="type-group">
            ${getActiveTypes().map(t=>`<div class="radio-btn ${currentAnswer.typeId===t.id?'selected':''}" data-type="${t.id}">${t.name}</div>`).join('')}
          </div>
          <div class="form-label mb-1" style="display:flex;align-items:center;gap:0.5rem;">
            <i data-lucide="award" style="width:16px;height:16px;color:var(--primary-500);"></i>质量等级
          </div>
          <div class="radio-group mb-2" id="grade-group">
            ${GRADES.map(g=>`<div class="radio-btn ${currentAnswer.grade===g?'selected':''}" data-grade="${g}">${GRADE_NAMES[g]}</div>`).join('')}
          </div>
          <div style="display:flex;gap:.75rem;margin-top:1.25rem">
            <button class="btn btn-outline" id="skip-btn"><i data-lucide="skip-forward" style="width:14px;height:14px;"></i>跳过</button>
            <button class="btn btn-primary" style="flex:1" id="save-next-btn"><i data-lucide="save" style="width:14px;height:14px;"></i>保存并下一题</button>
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
            <div style="display:flex;align-items:center;gap:.375rem;margin-bottom:.25rem"><span class="dot dot-orange"></span>跳过 ${state.examSkipped.length}</div>
            <div style="display:flex;align-items:center;gap:.375rem"><span class="dot dot-gray"></span>未答 ${questions.length-answeredCount-state.examSkipped.length}</div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  const viewerObj=initViewer(document.getElementById('exam-viewer'));
  document.querySelectorAll('[data-view]').forEach(btn=>btn.addEventListener('click',()=>setPresetView(viewerObj,btn.dataset.view)));

  let selectedType=currentAnswer.typeId||null,selectedGrade=currentAnswer.grade||null;
  document.querySelectorAll('#type-group .radio-btn').forEach(el=>el.addEventListener('click',()=>{selectedType=parseInt(el.dataset.type);document.querySelectorAll('#type-group .radio-btn').forEach(b=>b.classList.remove('selected'));el.classList.add('selected')}));
  document.querySelectorAll('#grade-group .radio-btn').forEach(el=>el.addEventListener('click',()=>{selectedGrade=parseInt(el.dataset.grade);document.querySelectorAll('#grade-group .radio-btn').forEach(b=>b.classList.remove('selected'));el.classList.add('selected')}));
  document.getElementById('save-next-btn').addEventListener('click',()=>{if(selectedType&&selectedGrade){state.examAnswers[q.id]={typeId:selectedType,grade:selectedGrade};state.examSkipped=state.examSkipped.filter(id=>id!==q.id)}if(state.examCurrentIdx<questions.length-1)state.examCurrentIdx++;navigate('exam-taking')});
  document.getElementById('skip-btn').addEventListener('click',()=>{if(!state.examSkipped.includes(q.id))state.examSkipped.push(q.id);if(state.examCurrentIdx<questions.length-1)state.examCurrentIdx++;navigate('exam-taking')});
  document.querySelectorAll('.progress-cell').forEach(el=>el.addEventListener('click',()=>{state.examCurrentIdx=parseInt(el.dataset.qidx);navigate('exam-taking')}));
  document.getElementById('submit-exam-btn').addEventListener('click',()=>doSubmit(false));

  if(state.examTimer)clearInterval(state.examTimer);
  state.examTimer=setInterval(()=>{
    state.examTimeLeft--;
    const el=document.getElementById('exam-timer-text');
    if(el){
      const m=Math.floor(state.examTimeLeft/60),s=state.examTimeLeft%60;
      el.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
      if(state.examTimeLeft<300) el.parentElement.className='exam-timer warning';
    }
    if(state.examTimeLeft<=0){
      clearInterval(state.examTimer);
      state.examTimer=null;
      showToast('时间到，自动交卷','warning');
      doSubmit(true);
    }
  },1000);

  function doSubmit(isAuto){
    if(state.examTimer){clearInterval(state.examTimer);state.examTimer=null}
    const unanswered=questions.length-Object.keys(state.examAnswers).length;
    if(!isAuto&&unanswered>0&&!confirm(`还有 ${unanswered} 题未作答，确认交卷？`))return;
    let correctCount=0;
    const details=questions.map(qq=>{
      const a=state.examAnswers[qq.id];
      const isCorrect=a&&a.typeId===qq.correctTypeId&&a.grade===qq.correctGrade;
      if(isCorrect) correctCount++;
      return{questionId:qq.id,sampleId:qq.sampleId,correctType:qq.correctTypeId,correctGrade:qq.correctGrade,answeredType:a?.typeId||null,answeredGrade:a?.grade||null,isCorrect,scoreEarned:isCorrect?qq.score:0}
    });
    const totalScore=details.reduce((s,d)=>s+d.scoreEarned,0);
    const usedSeconds=exam.timeLimitMinutes*60-state.examTimeLeft;
    const record={id:Date.now(),examId:exam.id,userId:getUser().id,score:totalScore,correctCount,totalQuestions:questions.length,usedSeconds,submittedAt:new Date().toISOString(),isAutoSubmit:isAuto};
    saveExamRecord(record);saveExamAnswers(details.map(a=>({...a,recordId:record.id})));
    state.currentExam=null;state.examQuestions=[];state.examAnswers={};state.examSkipped=[];
    navigate('exam-result',{recordId:record.id});
  }
}

/* ---------- EXAM RESULT ---------- */
function renderExamResult(){
  const records=getExamRecords();const record=records.find(r=>r.id===state.pageParams.recordId);
  if(!record){navigate('exam-list');return}
  const answers=getExamAnswers().filter(a=>a.recordId===record.id);const passed=record.score>=60;
  const usedMins=Math.floor(record.usedSeconds/60),usedSecs=record.usedSeconds%60;

  const typeAccMap={};answers.forEach(a=>{const n=COCOON_TYPES.find(t=>t.id===a.correctType)?.name||'未知';if(!typeAccMap[n])typeAccMap[n]={total:0,correct:0};typeAccMap[n].total++;if(a.isCorrect)typeAccMap[n].correct++});
  const typeAccHtml=Object.entries(typeAccMap).map(([n,d])=>{const pct=d.total?Math.round(d.correct/d.total*100):0;return`<div style="margin-bottom:.75rem"><div class="flex-between text-sm mb-1"><span>${n}</span><span class="font-bold">${pct}%</span></div><div class="result-bar"><div class="result-bar-fill" style="width:${pct}%;background:${pct>=80?'var(--success-500)':pct>=60?'var(--primary-500)':'var(--error-500)'}"></div></div></div>`}).join('');
  const gradeAccMap={};answers.forEach(a=>{const n=GRADE_NAMES[a.correctGrade]||'未知';if(!gradeAccMap[n])gradeAccMap[n]={total:0,correct:0};gradeAccMap[n].total++;if(a.isCorrect)gradeAccMap[n].correct++});
  const gradeAccHtml=Object.entries(gradeAccMap).map(([n,d])=>{const pct=d.total?Math.round(d.correct/d.total*100):0;return`<div style="margin-bottom:.75rem"><div class="flex-between text-sm mb-1"><span>${n}</span><span class="font-bold">${pct}%</span></div><div class="result-bar"><div class="result-bar-fill" style="width:${pct}%;background:${pct>=80?'var(--success-500)':pct>=60?'var(--primary-500)':'var(--error-500)'}"></div></div></div>`}).join('');
  const answersHtml=answers.map((a,i)=>{const ct=COCOON_TYPES.find(t=>t.id===a.correctType)?.name||'',cg=GRADE_NAMES[a.correctGrade]||'';const at=a.answeredType?(COCOON_TYPES.find(t=>t.id===a.answeredType)?.name||''):'未作答';const ag=a.answeredGrade?GRADE_NAMES[a.answeredGrade]:'未作答';return`<div class="answer-row ${a.isCorrect?'correct':'wrong'}"><span style="font-size:1.25rem">${a.isCorrect?'✅':'❌'}</span><div style="flex:1"><div class="font-bold">第${i+1}题 ${a.isCorrect?'+'+a.scoreEarned+'分':'+0分'}</div><div class="text-sm text-gray">正确：${ct} · ${cg} ｜ 我的：${at} · ${ag}</div></div><button class="btn btn-outline btn-sm view-sample-btn" data-sample-id="${a.sampleId||''}" data-qnum="${i+1}" data-correct="${ct} · ${cg}" data-answer="${at} · ${ag}" style="flex-shrink:0;margin-left:.5rem"><i data-lucide="eye" style="width:14px;height:14px;"></i> 查看样照</button></div>`}).join('');

  wrapLayout('考核成绩','首页 / 考核管理 / 成绩',`
    <div class="page-header">
      <h1>考核成绩</h1>
      <p class="page-desc">${passed?'恭喜通过考核！':'继续努力，下次一定能通过！'}</p>
    </div>

    <div class="card mb-2">
      <div class="card-body result-card">
        <div class="result-score ${passed?'pass':'fail'}">${record.score}</div>
        <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:.5rem">${passed?'🎉 恭喜通过':'💪 未通过'}</h2>
        <p class="text-gray">
          <i data-lucide="check-circle" style="width:16px;height:16px;vertical-align:middle;"></i> 答对 ${record.correctCount} / ${record.totalQuestions} 题
          <span style="margin:0 0.5rem">·</span>
          <i data-lucide="clock" style="width:16px;height:16px;vertical-align:middle;"></i> 用时 ${usedMins}分${usedSecs}秒
        </p>
      </div>
    </div>

    <div class="charts-grid mb-2">
      <div class="card">
        <div class="card-body">
          <h3 style="font-size:1rem;font-weight:600;margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
            <i data-lucide="tag" style="width:18px;height:18px;color:var(--primary-500);"></i>按类别正确率
          </h3>
          ${typeAccHtml}
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <h3 style="font-size:1rem;font-weight:600;margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
            <i data-lucide="award" style="width:18px;height:18px;color:var(--primary-500);"></i>按等级正确率
          </h3>
          ${gradeAccHtml}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span style="display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="list" style="width:18px;height:18px;color:var(--primary-500);"></i>逐题解析
        </span>
      </div>
      <div class="card-body">${answersHtml}</div>
    </div>
  `);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  // 查看样照按钮
  document.querySelectorAll('.view-sample-btn').forEach(btn=>{
    btn.addEventListener('click',(e)=>{
      e.stopPropagation();
      const sampleId=btn.dataset.sampleId;
      const qNum=parseInt(btn.dataset.qnum);
      const correctLabel=btn.dataset.correct||'';
      const answerLabel=btn.dataset.answer||'';
      showSampleViewerModal({sampleId,qNum,correctLabel,answerLabel});
    });
  });
}

/* ---------- 样照查看模态框（考核/练习结果复用） ---------- */
function showSampleViewerModal(opts){
  const {sampleId,qNum,correctLabel,answerLabel}=opts;
  const overlay=document.createElement('div');overlay.className='modal-overlay';

  overlay.innerHTML=`<div class="modal-container" style="max-width:960px;max-height:90vh;display:flex;flex-direction:column">
    <div class="modal-header" style="flex-shrink:0">
      <h3><i data-lucide="eye" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>第 ${qNum} 题 · 样照详情</h3>
      <button class="modal-close" id="close-sample-modal"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body" style="flex:1;overflow-y:auto;padding:1.25rem">
      <div style="display:grid;grid-template-columns:1fr 320px;gap:1.25rem">
        <!-- 左侧：3D查看器 -->
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem">
            <span style="font-weight:600;font-size:.9375rem;">样照编号：${sampleId||'—'}</span>
            <div class="viewer-controls">
              <button class="btn btn-sm sample-view-btn" data-view="front"><i data-lucide="eye" style="width:14px;height:14px;"></i>正面</button>
              <button class="btn btn-sm sample-view-btn" data-view="side"><i data-lucide="rotate-cw" style="width:14px;height:14px;"></i>侧面</button>
              <button class="btn btn-sm sample-view-btn" data-view="top"><i data-lucide="arrow-up" style="width:14px;height:14px;"></i>顶面</button>
              <button class="btn btn-sm sample-view-btn" data-view="bottom"><i data-lucide="arrow-down" style="width:14px;height:14px;"></i>底面</button>
            </div>
          </div>
          <div class="viewer-container" id="sample-modal-viewer" style="height:420px;border-radius:8px;overflow:hidden"></div>
        </div>
        <!-- 右侧：答题信息 -->
        <div>
          <div class="card" style="margin-bottom:1rem">
            <div class="card-body">
              <h4 style="font-size:.875rem;font-weight:600;margin-bottom:.75rem;display:flex;align-items:center;gap:.5rem">
                <i data-lucide="target" style="width:16px;height:16px;color:var(--success-500);"></i>正确答案
              </h4>
              <div class="text-sm" style="padding:.625rem;background:var(--success-50);border-radius:6px;color:var(--success-700);font-weight:600">${correctLabel}</div>
            </div>
          </div>
          <div class="card">
            <div class="card-body">
              <h4 style="font-size:.875rem;font-weight:600;margin-bottom:.75rem;display:flex;align-items:center;gap:.5rem">
                <i data-lucide="user" style="width:16px;height:16px;color:var(--primary-500);"></i>你的答案
              </h4>
              <div class="text-sm" style="padding:.625rem;background:var(--primary-50);border-radius:6px;color:var(--primary-700);font-weight:600">${answerLabel}</div>
            </div>
          </div>
          <p class="text-gray text-sm" style="margin-top:.75rem;text-align:center"><i data-lucide="mouse-pointer-2" style="width:14px;height:14px;vertical-align:middle"></i> 拖拽旋转 · 滚轮缩放</p>
        </div>
      </div>
    </div>
  </div>`;
  document.body.appendChild(overlay);

  if(typeof lucide!=='undefined') lucide.createIcons();

  // 初始化 3D 查看器
  const viewerObj=initViewer(document.getElementById('sample-modal-viewer'));
  document.querySelectorAll('.sample-view-btn').forEach(btn=>{
    btn.addEventListener('click',()=>setPresetView(viewerObj,btn.dataset.view));
  });

  // 关闭
  document.getElementById('close-sample-modal').addEventListener('click',()=>overlay.remove());
  overlay.addEventListener('click',(e)=>{if(e.target===overlay)overlay.remove()});
}

/* ---------- USER MANAGE ---------- */
