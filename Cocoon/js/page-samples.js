// ============================================================
// 样本管理（网格 + 详情 + CRUD）
// ============================================================
function renderSampleGrid(){
  const user=getUser();
  const published=SAMPLES.filter(s=>s.status==='published');
  const grid={};
  COCOON_TYPES.forEach(t=>{grid[t.id]={};GRADES.forEach(g=>{grid[t.id][g]=[]})});
  published.forEach(s=>{if(grid[s.typeId]&&grid[s.typeId][s.grade])grid[s.typeId][s.grade].push(s)});

  const activeTypes=getActiveTypes();
  let gridHtml=`<div class="sample-grid">
    <table>
      <thead><tr><th></th>`;
  GRADES.forEach(g=>{gridHtml+=`<th>${GRADE_NAMES[g]}</th>`});
  gridHtml+=`</tr></thead><tbody>`;
  activeTypes.forEach(type=>{
    gridHtml+=`<tr><td style="font-weight:600;font-size:.875rem;white-space:nowrap;padding-right:1rem;color:var(--gray-800)">${type.name}</td>`;
    GRADES.forEach(g=>{
      const samples=grid[type.id][g];
      if(samples.length>0){
        gridHtml+=`<td><div class="grid-cell has-data" data-type="${type.id}" data-grade="${g}"><canvas class="thumb-canvas" width="160" height="130"></canvas><div class="cell-count">${samples.length}</div></div></td>`;
      }else{
        gridHtml+=`<td><div class="grid-cell empty">暂无</div></td>`;
      }
    });
    gridHtml+=`</tr>`;
  });
  gridHtml+=`</tbody></table></div>`;

  // 类别管理按钮（仅sysadmin可见）
  const addTypeBtnHtml = user.role==='sysadmin' ?
    `<button class="btn btn-primary" id="add-type-btn"><i data-lucide="folder-cog" style="width:16px;height:16px;"></i>类别管理</button>` : '';

  wrapLayout('样照总览','首页 / 样照总览',`
    <div class="page-header">
      <div class="flex-between">
        <div>
          <h1>样照总览</h1>
          <p class="page-desc">点击查看三维详情，支持旋转、缩放查看</p>
        </div>
        ${addTypeBtnHtml}
      </div>
    </div>
    ${gridHtml}
  `);

  // 渲染缩略图
  generateThumbnail().then(url=>{
    document.querySelectorAll('.thumb-canvas').forEach(canvas=>{
      const ctx=canvas.getContext('2d');
      const img=new Image();
      img.onload=()=>ctx.drawImage(img,0,0,160,130);
      img.src=url;
    });
  });

  // 点击事件
  document.querySelectorAll('.grid-cell.has-data').forEach(el=>{
    el.addEventListener('click',()=>{
      const typeId=parseInt(el.dataset.type);
      const grade=parseInt(el.dataset.grade);
      const samples=published.filter(s=>s.typeId===typeId&&s.grade===grade);
      if(samples.length>0) navigate('sample-detail',{typeId,grade,currentIndex:0,samples});
    });
  });

  // 类别管理按钮事件
  const addTypeBtnEl=document.getElementById('add-type-btn');
  if(addTypeBtnEl) addTypeBtnEl.addEventListener('click',showCategoryManageModal);
}

/* ---------- CATEGORY MANAGE MODAL ---------- */
function showCategoryManageModal(){
  const overlay=document.createElement('div');
  overlay.className='modal-overlay';

  // 打开管理弹窗时重新尝试一次到期清理（可能有引用已解除的样照现在可以清掉了）
  cleanupExpiredTypes();
  function getBlockedInfo(typeId){
    try{
      const list=JSON.parse(localStorage.getItem('cleanup_blocked_types')||'[]');
      return list.find(b=>b.typeId===typeId);
    }catch(e){return null}
  }

  function formatGraceTime(deletedAt){
    const now=Date.now();
    const elapsed=now-deletedAt;
    const remaining=PERMANENT_DELETE_GRACE_PERIOD-elapsed;
    if(remaining<=0) return '即将彻底删除';
    const days=Math.floor(remaining/(24*60*60*1000));
    const hours=Math.floor((remaining%(24*60*60*1000))/(60*60*1000));
    return `${days}天${hours}小时后彻底删除`;
  }

  function renderTypeList(){
    const allTypes=getAllTypes();
    if(allTypes.length===0) return '<div class="text-center text-gray" style="padding:2rem;">暂无类别</div>';
    return allTypes.map(t=>{
      const isDeleted=!!t.deletedAt;
      const sampleCount=SAMPLES.filter(s=>s.typeId===t.id).length;
      const rowClass=isDeleted?'type-row deleted':'type-row';
      const statusBadge=isDeleted
        ? `<span class="type-status-badge deleted"><i data-lucide="clock" style="width:12px;height:12px;"></i>已删除 · ${formatGraceTime(t.deletedAt)}</span>`
        : `<span class="type-status-badge active"><i data-lucide="check-circle" style="width:12px;height:12px;"></i>正常</span>`;
      const blocked=isDeleted?getBlockedInfo(t.id):null;
      const blockedBadge=blocked?`<span class="type-status-badge" style="background:var(--warning-50);color:var(--warning-700)" title="宽限期已到，但仍有样照被考核/练习引用，暂无法彻底清除，待引用解除后下次自动重试"><i data-lucide="alert-triangle" style="width:12px;height:12px;"></i>${blocked.blockedCount} 张样照因被引用暂无法清除</span>`:'';
      const actions=isDeleted
        ? `<button class="btn btn-sm btn-outline restore-type-btn" data-typeid="${t.id}" style="color:var(--success-500);border-color:var(--success-500);"><i data-lucide="rotate-ccw" style="width:14px;height:14px;"></i>恢复</button>`
        : `<button class="btn btn-sm btn-outline delete-type-btn" data-typeid="${t.id}" style="color:var(--error-500);border-color:var(--error-500);"><i data-lucide="trash-2" style="width:14px;height:14px;"></i>删除</button>`;
      return `<div class="${rowClass}">
        <div class="type-row-left">
          <div class="type-row-info">
            <div class="type-row-name ${isDeleted?'text-gray':''}">${t.name} <span class="type-row-abbr">${t.abbr}</span></div>
            <div class="type-row-meta">
              ${statusBadge}${blockedBadge}
              <span style="font-size:11px;color:var(--gray-400);">关联样照：${sampleCount} 张</span>
            </div>
          </div>
        </div>
        <div class="type-row-actions">${actions}</div>
      </div>`;
    }).join('');
  }

  // 计算新ID
  const maxId=COCOON_TYPES.reduce((max,t)=>Math.max(max,t.id),0);
  const newId=maxId+1;

  overlay.innerHTML=`<div class="modal-container" style="max-width:640px;max-height:85vh;display:flex;flex-direction:column">
    <div class="modal-header" style="flex-shrink:0">
      <h3><i data-lucide="folder-cog" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>类别管理</h3>
      <button class="modal-close" id="close-cat-mgr"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body" style="flex:1;overflow-y:auto">
      <!-- 新增类别 -->
      <div style="margin-bottom:1.25rem;">
        <span style="font-weight:600;font-size:.875rem;color:var(--gray-700);display:block;margin-bottom:.75rem;">新增类别</span>
        <div class="form-group">
          <label class="form-label">类别名称 *</label>
          <input class="form-input" id="cat-name" placeholder="如：霉变茧" maxlength="10">
          <div class="error-text hidden" id="cat-name-err">类别名称已存在</div>
        </div>
        <div class="form-group">
          <label class="form-label">类别缩写 *</label>
          <input class="form-input" id="cat-abbr" placeholder="如：MBJ" maxlength="6" style="text-transform:uppercase;">
          <div style="font-size:11px;color:var(--gray-400);margin-top:4px;">2-6个大写字母，用于生成样照编号</div>
          <div class="error-text hidden" id="cat-abbr-err">缩写已存在</div>
        </div>
        <div class="form-group">
          <label class="form-label">预览</label>
          <div id="cat-preview" style="display:flex;align-items:center;gap:12px;padding:12px;background:var(--gray-50);border-radius:var(--radius-sm);">
            <div style="width:40px;height:40px;border-radius:8px;background:var(--primary-100);display:flex;align-items:center;justify-content:center;color:var(--primary-600);font-weight:700;" id="cat-preview-icon">?</div>
            <div>
              <div style="font-weight:600;color:var(--gray-800);" id="cat-preview-name">未命名类别</div>
              <div style="font-size:12px;color:var(--gray-500);" id="cat-preview-abbr">---</div>
            </div>
          </div>
        </div>
        <button class="btn btn-primary" id="confirm-add-cat" disabled style="margin-top:.5rem;"><i data-lucide="plus" style="width:14px;height:14px;"></i>添加类别</button>
      </div>

      <!-- 分隔线 -->
      <div style="border-top:1px solid var(--gray-200);padding-top:1.25rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem;">
          <span style="font-weight:600;font-size:.875rem;color:var(--gray-700);">现有类别</span>
          <span style="font-size:11px;color:var(--gray-400);">删除后3天内可恢复，超期彻底删除</span>
        </div>
        <div id="type-list-container">${renderTypeList()}</div>
      </div>
    </div>
    <div class="modal-actions" style="flex-shrink:0">
      <button class="btn btn-outline" id="cancel-cat-mgr">关闭</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  // --- 实时预览和验证 ---
  const nameInput=document.getElementById('cat-name');
  const abbrInput=document.getElementById('cat-abbr');
  const confirmAddBtn=document.getElementById('confirm-add-cat');

  function validateAddForm(){
    const name=nameInput.value.trim();
    const abbr=abbrInput.value.trim().toUpperCase();
    let valid=true;

    if(!name){ valid=false; }
    else if(COCOON_TYPES.some(t=>t.name===name)){
      document.getElementById('cat-name-err').classList.remove('hidden');
      valid=false;
    } else {
      document.getElementById('cat-name-err').classList.add('hidden');
    }

    if(!abbr){ valid=false; }
    else if(COCOON_TYPES.some(t=>t.abbr===abbr)){
      document.getElementById('cat-abbr-err').classList.remove('hidden');
      valid=false;
    } else {
      document.getElementById('cat-abbr-err').classList.add('hidden');
    }

    document.getElementById('cat-preview-name').textContent=name||'未命名类别';
    document.getElementById('cat-preview-abbr').textContent=abbr||'---';
    document.getElementById('cat-preview-icon').textContent=name?name[0]:'?';

    confirmAddBtn.disabled=!valid;
  }

  nameInput.addEventListener('input',validateAddForm);
  abbrInput.addEventListener('input',()=>{
    abbrInput.value=abbrInput.value.toUpperCase();
    validateAddForm();
  });

  // 统一操作后关闭弹窗并刷新
  function doneAndClose(msg,type){
    overlay.remove();
    showToast(msg,type||'success');
    navigate('sample-grid');
  }

  // --- 刷新类别列表 ---
  function refreshTypeList(){
    document.getElementById('type-list-container').innerHTML=renderTypeList();
    if(typeof lucide!=='undefined') lucide.createIcons();
    bindTypeRowActions();
  }

  function bindTypeRowActions(){
    // 删除按钮
    document.querySelectorAll('.delete-type-btn').forEach(el=>{
      el.addEventListener('click',()=>{
        const typeId=parseInt(el.dataset.typeid);
        const type=COCOON_TYPES.find(t=>t.id===typeId);
        if(!type) return;
        const sampleCount=SAMPLES.filter(s=>s.typeId===typeId).length;
        if(!confirm(`确定删除类别「${type.name}」吗？\n\n删除后：\n· 该类别及其 ${sampleCount} 张样照将被隐藏\n· 3天内可在类别管理中恢复\n· 3天后将彻底删除，不可恢复\n\n确认删除？`)) return;
        softDeleteType(typeId);
        doneAndClose(`已删除类别「${type.name}」，3天内可恢复`,'warning');
      });
    });

    // 恢复按钮
    document.querySelectorAll('.restore-type-btn').forEach(el=>{
      el.addEventListener('click',()=>{
        const typeId=parseInt(el.dataset.typeid);
        const type=COCOON_TYPES.find(t=>t.id===typeId);
        if(!type) return;
        restoreType(typeId);
        doneAndClose(`已恢复类别「${type.name}」`,'success');
      });
    });
  }

  bindTypeRowActions();

  // --- 关闭事件 ---
  document.getElementById('close-cat-mgr').addEventListener('click',()=>overlay.remove());
  document.getElementById('cancel-cat-mgr').addEventListener('click',()=>overlay.remove());
  overlay.addEventListener('click',(e)=>{if(e.target===overlay)overlay.remove()});

  // --- 确认添加 ---
  document.getElementById('confirm-add-cat').addEventListener('click',()=>{
    const name=nameInput.value.trim();
    const abbr=abbrInput.value.trim().toUpperCase();

    if(COCOON_TYPES.some(t=>t.name===name||t.abbr===abbr)){
      showToast('类别名称或缩写已存在','error');
      return;
    }

    const colors=['#3b82f6','#f59e0b','#8b5cf6','#ec4899','#10b981','#ef4444','#06b6d4','#6366f1','#14b8a6','#f97316'];
    const colorIdx=(newId-1)%colors.length;

    COCOON_TYPES.push({id:newId, name, color:colors[colorIdx], abbr, deletedAt:null});
    persistTypes();
    doneAndClose(`已添加新类别：${name}`,'success');
  });
}

/* ---------- SAMPLE DETAIL ---------- */
function renderSampleDetail(){
  const p=state.pageParams;
  const samples=p.samples||SAMPLES.filter(s=>s.typeId===p.typeId&&s.grade===p.grade&&s.status==='published');
  const sample=samples[p.currentIndex||0];
  if(!sample){navigate('sample-grid');return}
  const type=COCOON_TYPES.find(t=>t.id===sample.typeId);
  const dotsHtml=samples.map((_,i)=>`<div class="carousel-dot ${i===(p.currentIndex||0)?'active':''}" data-idx="${i}"></div>`).join('');

  const user=getUser();
  const visible=MENU_ITEMS.filter(m=>m.roles.includes('all')||m.roles.includes(user.role));

  app.innerHTML=`
  <div class="navbar">
    <div class="logo-area">
      <div class="logo-icon">茧</div>
      <span class="logo-text">蚕茧样照系统</span>
      <button class="btn btn-ghost btn-sm" id="page-back-btn" style="margin-left:1rem;"><i data-lucide="chevron-left" style="width:16px;height:16px;"></i>返回</button>
    </div>
    <div class="nav-links">
      ${visible.map(m=>`<a class="${state.currentPage===m.key?'active':''}" data-page="${m.key}"><i data-lucide="${m.icon}" style="width:16px;height:16px;"></i>${m.label}</a>`).join('')}
    </div>
    <div class="user-area">
      <span class="badge badge-published">${ROLE_NAMES[user.role]}</span>
      <span style="font-size:.875rem;color:var(--gray-700)">${user.realName}</span>
      <button class="icon-btn" id="logout-btn" title="退出登录"><i data-lucide="log-out" style="width:18px;height:18px;"></i></button>
    </div>
  </div>
  <div class="page active">
    <div class="main-content">
      <div class="detail-layout">
        <div class="detail-left">
          <div class="card">
            <div class="card-body" style="padding:1rem">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem">
                <span style="font-size:1.125rem;font-weight:700;color:var(--gray-900)">${sample.id}</span>
                <div class="viewer-controls">
                  <button class="btn btn-sm" data-view="front"><i data-lucide="eye" style="width:14px;height:14px;"></i>正面</button>
                  <button class="btn btn-sm" data-view="side"><i data-lucide="rotate-cw" style="width:14px;height:14px;"></i>侧面</button>
                  <button class="btn btn-sm" data-view="top"><i data-lucide="arrow-up" style="width:14px;height:14px;"></i>顶面</button>
                  <button class="btn btn-sm" data-view="bottom"><i data-lucide="arrow-down" style="width:14px;height:14px;"></i>底面</button>
                </div>
              </div>
              <div class="viewer-wrapper" style="position:relative;display:flex;align-items:center;">
                <button class="btn btn-outline btn-sm sample-nav-btn" id="prev-sample" title="上一个" ${(p.currentIndex||0)===0?'disabled':''}><i data-lucide="chevron-left" style="width:20px;height:20px;"></i></button>
                <div class="viewer-container detail-viewer" id="detail-viewer" style="height:500px;flex:1;"></div>
                <button class="btn btn-outline btn-sm sample-nav-btn" id="next-sample" title="下一个" ${(p.currentIndex||0)>=samples.length-1?'disabled':''}><i data-lucide="chevron-right" style="width:20px;height:20px;"></i></button>
              </div>
              <div class="carousel-dots">${dotsHtml}</div>
            </div>
          </div>
        </div>
        <div class="detail-right">
          <div class="card">
            <div class="card-header"><i data-lucide="info" style="width:18px;height:18px;color:var(--primary-500);"></i>基本信息</div>
            <div class="card-body" style="padding:.75rem 1.25rem">
              <div class="info-row"><span class="label">样照编号</span><span class="value">${sample.id}</span></div>
              <div class="info-row"><span class="label">制作机构</span><span class="value">${sample.institution}</span></div>
              <div class="info-row"><span class="label">制作日期</span><span class="value">${sample.collectionDate}</span></div>
              <div class="info-row"><span class="label">样照类型</span><span class="value">${type?.name||''}</span></div>
              <div class="info-row"><span class="label">质量等级</span><span class="value">${GRADE_NAMES[sample.grade]}</span></div>
              <div class="info-row"><span class="label">备注</span><span class="value">${sample.remark||'-'}</span></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><i data-lucide="alert-triangle" style="width:18px;height:18px;color:var(--warning-500);"></i>缺陷标注</div>
            <div class="card-body" style="padding:.75rem">
              ${sample.defectFile ? `
                <div class="viewer-container" id="defect-viewer" style="height:250px;border-radius:var(--radius-sm);"></div>
              ` : '<div class="text-gray text-sm" style="padding:1rem;text-align:center;">暂无缺陷文件</div>'}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  // 绑定事件
  document.querySelectorAll('.nav-links a').forEach(el=>el.addEventListener('click',()=>navigate(el.dataset.page)));
  document.getElementById('logout-btn').addEventListener('click',()=>{if(state.examTimer)clearInterval(state.examTimer);state.currentUser=null;navigate('login')});
  document.getElementById('page-back-btn').addEventListener('click',()=>navigate('sample-grid'));

  const viewerObj=initViewer(document.getElementById('detail-viewer'));
  document.querySelectorAll('[data-view]').forEach(btn=>btn.addEventListener('click',()=>setPresetView(viewerObj,btn.dataset.view)));
  document.querySelectorAll('.carousel-dot').forEach(dot=>dot.addEventListener('click',()=>navigate('sample-detail',{...p,currentIndex:parseInt(dot.dataset.idx)})));

  const prevBtn=document.getElementById('prev-sample');
  const nextBtn=document.getElementById('next-sample');
  if(prevBtn)prevBtn.addEventListener('click',()=>{if((p.currentIndex||0)>0)navigate('sample-detail',{...p,currentIndex:(p.currentIndex||0)-1})});
  if(nextBtn)nextBtn.addEventListener('click',()=>{if((p.currentIndex||0)<samples.length-1)navigate('sample-detail',{...p,currentIndex:(p.currentIndex||0)+1})});

  // 初始化缺陷文件查看器
  const defectViewerEl = document.getElementById('defect-viewer');
  if (defectViewerEl && sample.defectFile) {
    state.defectViewer = initDefectViewer(defectViewerEl, viewerObj.camera, viewerObj.controls);
    state.defectViewer.loadDefect(sample.defectFile);
  }
}

/* ---------- SAMPLE MANAGE ---------- */
function renderSampleManage(){
  const user=getUser();
  let filtered=[...SAMPLES];
  if(user.role==='admin') filtered=filtered.filter(s=>s.institutionId===user.institutionId);

  // 统计数据
  const draftCount=filtered.filter(s=>s.status==='draft').length;
  const pendingCount=filtered.filter(s=>s.status==='pending').length;
  const publishedCount=filtered.filter(s=>s.status==='published').length;

  // Sort: draft/pending first, then by date desc
  const statusOrder={draft:0,pending:1,rejected:2,published:3,offline:4};
  filtered.sort((a,b)=>{
    const sa=statusOrder[a.status]??5,sb=statusOrder[b.status]??5;
    if(sa!==sb) return sa-sb;
    return b.collectionDate.localeCompare(a.collectionDate);
  });

  const content=`
  <div class="page-header">
    <div class="flex-between">
      <div>
        <h1>样照管理</h1>
        <p class="page-desc">管理样照上传、审核和发布</p>
      </div>
      ${(user.role==='admin'||user.role==='sysadmin')?`<button class="btn btn-primary" id="btn-upload"><i data-lucide="upload" style="width:16px;height:16px;"></i>上传样照</button>`:''}
    </div>
  </div>

  <div class="stats-grid" style="margin-bottom:1.5rem">
    <div class="stat-card">
      <div class="stat-icon orange"><i data-lucide="clock" style="width:24px;height:24px;"></i></div>
      <div class="stat-info">
        <div class="stat-label">待审核</div>
        <div class="stat-value">${pendingCount}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon green"><i data-lucide="check-circle" style="width:24px;height:24px;"></i></div>
      <div class="stat-info">
        <div class="stat-label">已发布</div>
        <div class="stat-value">${publishedCount}</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon blue"><i data-lucide="file-text" style="width:24px;height:24px;"></i></div>
      <div class="stat-info">
        <div class="stat-label">草稿</div>
        <div class="stat-value">${draftCount}</div>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="card-body">
      <div class="toolbar">
        ${user.role==='sysadmin'?`<div class="form-group" style="margin:0;min-width:140px"><select class="form-select" id="filter-inst"><option value="">全部机构</option>${INSTITUTIONS.map(i=>`<option value="${i.id}">${i.name}</option>`).join('')}</select></div>`:''}
        <div class="form-group" style="margin:0;min-width:120px"><select class="form-select" id="filter-type"><option value="">全部类别</option>${getActiveTypes().map(t=>`<option value="${t.id}">${t.name}</option>`).join('')}</select></div>
        <div class="form-group" style="margin:0;min-width:100px"><select class="form-select" id="filter-grade"><option value="">全部等级</option>${GRADES.map(g=>`<option value="${g}">${GRADE_NAMES[g]}</option>`).join('')}</select></div>
        <div class="form-group" style="margin:0;min-width:120px"><select class="form-select" id="filter-status"><option value="">全部状态</option><option value="draft">草稿</option><option value="pending">待审核</option><option value="published">已发布</option><option value="rejected">审核拒绝</option><option value="offline">已下架</option></select></div>
      </div>
      <table class="data-table">
        <thead><tr><th>样照编号</th><th>类别</th><th>等级</th><th>采集日期</th><th>机构</th><th>状态</th><th>操作</th></tr></thead>
        <tbody id="sample-tbody">${renderSampleRows(filtered)}</tbody>
      </table>
    </div>
  </div>`;

  wrapLayout('样照管理','首页 / 样照管理',content);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  // 筛选函数
  function applyFilter(){
    let f=[...SAMPLES];
    if(user.role==='admin') f=f.filter(s=>s.institutionId===user.institutionId);
    const instId=document.getElementById('filter-inst')?.value;
    const typeId=document.getElementById('filter-type').value;
    const grade=document.getElementById('filter-grade').value;
    const status=document.getElementById('filter-status').value;
    if(instId) f=f.filter(s=>s.institutionId===parseInt(instId));
    if(typeId) f=f.filter(s=>s.typeId===parseInt(typeId));
    if(grade) f=f.filter(s=>s.grade===parseInt(grade));
    if(status) f=f.filter(s=>s.status===status);
    const so={draft:0,pending:1,rejected:2,published:3,offline:4};
    f.sort((a,b)=>{const sa=so[a.status]??5,sb=so[b.status]??5;if(sa!==sb)return sa-sb;return b.collectionDate.localeCompare(a.collectionDate)});
    document.getElementById('sample-tbody').innerHTML=renderSampleRows(f);
    if(typeof lucide!=='undefined') lucide.createIcons();
    bindSampleActions();
  }

  // 绑定筛选事件（实时响应）
  const filterInst=document.getElementById('filter-inst');
  const filterType=document.getElementById('filter-type');
  const filterGrade=document.getElementById('filter-grade');
  const filterStatus=document.getElementById('filter-status');

  if(filterInst) filterInst.addEventListener('change',applyFilter);
  if(filterType) filterType.addEventListener('change',applyFilter);
  if(filterGrade) filterGrade.addEventListener('change',applyFilter);
  if(filterStatus) filterStatus.addEventListener('change',applyFilter);

  const uploadBtn=document.getElementById('btn-upload');
  if(uploadBtn) uploadBtn.addEventListener('click',showUploadModal);
  bindSampleActions();
}

function renderSampleRows(samples){
  const btnStyle='display:inline-flex;align-items:center;gap:3px';
  return samples.map(s=>{
    const type=COCOON_TYPES.find(t=>t.id===s.typeId);
    const statusLabel={draft:'草稿',pending:'待审核',published:'已发布',rejected:'审核拒绝',offline:'已下架'};
    const user=getUser();
    let actions=`<button class="btn btn-ghost btn-sm act-view" data-id="${s.id}" title="查看详情" style="${btnStyle}"><i data-lucide="eye" style="width:14px;height:14px;"></i>查看</button>`;
    if(s.status==='draft'&&user.role==='admin') actions+=`<button class="btn btn-ghost btn-sm act-submit" data-id="${s.id}" title="提交审核" style="${btnStyle};color:var(--primary-500)"><i data-lucide="send" style="width:14px;height:14px;"></i>提交</button>`;
    if(s.status==='draft'||s.status==='offline') actions+=`<button class="btn btn-ghost btn-sm act-delete" data-id="${s.id}" title="删除" style="${btnStyle};color:var(--error-500)"><i data-lucide="trash-2" style="width:14px;height:14px;"></i>删除</button>`;
    if(s.status==='published') actions+=`<button class="btn btn-ghost btn-sm act-edit-sample" data-id="${s.id}" title="编辑" style="${btnStyle};color:var(--primary-500)"><i data-lucide="pencil" style="width:14px;height:14px;"></i>编辑</button>`;
    if(s.status==='pending'&&user.role==='sysadmin') actions+=`<button class="btn btn-ghost btn-sm act-approve" data-id="${s.id}" title="审核通过" style="${btnStyle};color:var(--success-500)"><i data-lucide="check" style="width:14px;height:14px;"></i>通过</button><button class="btn btn-ghost btn-sm act-reject" data-id="${s.id}" title="审核拒绝" style="${btnStyle};color:var(--error-500)"><i data-lucide="x" style="width:14px;height:14px;"></i>拒绝</button>`;
    if(s.status==='published'&&user.role==='sysadmin') actions+=`<button class="btn btn-ghost btn-sm act-offline" data-id="${s.id}" title="下架" style="${btnStyle};color:var(--warning-500)"><i data-lucide="arrow-down-circle" style="width:14px;height:14px;"></i>下架</button>`;
    return `<tr>
      <td><strong>${s.id}</strong></td>
      <td>${type?.name||''}</td>
      <td>${GRADE_NAMES[s.grade]}</td>
      <td class="text-gray">${s.collectionDate}</td>
      <td class="text-gray">${s.institution}</td>
      <td><span class="badge badge-${s.status}">${statusLabel[s.status]||s.status}</span></td>
      <td style="white-space:nowrap">${actions}</td>
    </tr>`;
  }).join('');
}

function bindSampleActions(){
  document.querySelectorAll('.act-view').forEach(el=>el.addEventListener('click',()=>{
    const s=SAMPLES.find(x=>x.id===el.dataset.id);if(s) showSamplePreviewModal(s);
  }));
  document.querySelectorAll('.act-submit').forEach(el=>el.addEventListener('click',()=>{
    const s=SAMPLES.find(x=>x.id===el.dataset.id);if(s){s.status='pending';persistSamples();showToast('已提交审核','success');navigate('sample-manage')}
  }));
  document.querySelectorAll('.act-delete').forEach(el=>el.addEventListener('click',()=>{
    const id=el.dataset.id;
    if(isSampleReferenced(id)){showToast('该样照已被考核或练习引用，无法删除','error');return}
    if(!confirm('确定删除？不可恢复。'))return;
    const idx=SAMPLES.findIndex(x=>x.id===id);if(idx>=0){SAMPLES.splice(idx,1);persistSamples();showToast('已删除','success');navigate('sample-manage')}
  }));
  document.querySelectorAll('.act-edit-sample').forEach(el=>el.addEventListener('click',()=>{
    const s=SAMPLES.find(x=>x.id===el.dataset.id);if(s) showEditSampleModal(s);
  }));
  document.querySelectorAll('.act-approve').forEach(el=>el.addEventListener('click',()=>{
    const s=SAMPLES.find(x=>x.id===el.dataset.id);if(s){s.status='published';s.rejectReason=null;persistSamples();showToast('审核通过','success');navigate('sample-manage')}
  }));
  document.querySelectorAll('.act-reject').forEach(el=>el.addEventListener('click',()=>{
    showRejectReasonModal(el.dataset.id);
  }));
  document.querySelectorAll('.act-offline').forEach(el=>el.addEventListener('click',()=>{
    if(!confirm('确定下架？下架后该样照不再对外展示，如需彻底删除请到"已下架"状态下单独删除。'))return;
    const s=SAMPLES.find(x=>x.id===el.dataset.id);if(s){s.status='offline';persistSamples();showToast('已下架','success');navigate('sample-manage')}
  }));
}

/* ---------- 审核拒绝理由弹窗 ---------- */
function showRejectReasonModal(sampleId){
  const overlay=document.createElement('div');overlay.className='modal-overlay';
  overlay.innerHTML=`<div class="modal-container" style="max-width:480px">
    <div class="modal-header">
      <h3><i data-lucide="x-circle" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--error-500);"></i>审核拒绝</h3>
      <button class="modal-close" id="close-reject-modal"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">拒绝理由 *（不超过200字）</label>
        <textarea class="form-input" id="reject-reason-input" rows="4" maxlength="200" placeholder="请说明拒绝原因，以便提交方修改后重新提交"></textarea>
        <div class="text-gray text-sm" style="text-align:right" id="reject-reason-count">0/200</div>
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-outline" id="cancel-reject">取消</button>
      <button class="btn btn-primary" id="confirm-reject" disabled style="background:var(--error-500);border-color:var(--error-500)">确认拒绝</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);
  if(typeof lucide!=='undefined') lucide.createIcons();
  const input=document.getElementById('reject-reason-input');
  const countEl=document.getElementById('reject-reason-count');
  const confirmBtn=document.getElementById('confirm-reject');
  input.addEventListener('input',()=>{
    const len=input.value.trim().length;
    countEl.textContent=len+'/200';
    confirmBtn.disabled=len===0;
  });
  document.getElementById('close-reject-modal').addEventListener('click',()=>overlay.remove());
  document.getElementById('cancel-reject').addEventListener('click',()=>overlay.remove());
  overlay.addEventListener('click',(e)=>{if(e.target===overlay)overlay.remove()});
  confirmBtn.addEventListener('click',()=>{
    const reason=input.value.trim();
    if(!reason)return;
    const s=SAMPLES.find(x=>x.id===sampleId);
    if(s){s.status='rejected';s.rejectReason=reason;persistSamples();overlay.remove();showToast('已拒绝','warning');navigate('sample-manage')}
  });
}

function showUploadModal(){
  const user=getUser();
  const instName=INSTITUTIONS.find(i=>i.id===user.institutionId)?.name||'未知';
  const overlay=document.createElement('div');overlay.className='modal-overlay';
  const today=new Date().toISOString().slice(0,10);

  function getAutoId(){
    const typeId=parseInt(document.getElementById('upload-type')?.value||'1');
    const grade=parseInt(document.getElementById('upload-grade')?.value||'1');
    const type=COCOON_TYPES.find(t=>t.id===typeId);
    const inst=INSTITUTIONS.find(i=>i.id===user.institutionId);
    const count=SAMPLES.filter(s=>s.typeId===typeId&&s.grade===grade&&s.institutionId===user.institutionId).length+1;
    return `${inst?.abbr||'XX'}-${type?.abbr||'XX'}-${grade}-${String(count).padStart(3,'0')}`;
  }

  overlay.innerHTML=`<div class="modal-container" style="max-width:560px;max-height:90vh;display:flex;flex-direction:column">
    <div class="modal-header" style="flex-shrink:0">
      <h3><i data-lucide="upload" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>上传样照</h3>
      <button class="modal-close" id="close-upload"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body" style="flex:1;overflow-y:auto">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1.25rem">
        <div class="form-group" style="margin:0"><label class="form-label">蚕茧类别 *</label>
          <select class="form-select" id="upload-type">${getActiveTypes().map(t=>`<option value="${t.id}">${t.name}</option>`).join('')}</select></div>
        <div class="form-group" style="margin:0"><label class="form-label">质量等级 *</label>
          <select class="form-select" id="upload-grade">${GRADES.map(g=>`<option value="${g}">${GRADE_NAMES[g]}</option>`).join('')}</select></div>
      </div>
      <div id="auto-id-box" style="margin-bottom:1.25rem;padding:.75rem 1rem;background:var(--gray-50);border-radius:var(--radius-sm);font-size:.8125rem">
        <span class="text-gray">自动生成编号：</span><strong id="auto-id-val">${getAutoId()}</strong>
      </div>

      <!-- 样照文件上传 -->
      <div style="margin-bottom:1.25rem">
        <label class="form-label" style="margin-bottom:0.5rem;display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="cube" style="width:16px;height:16px;color:var(--primary-500);"></i>样照文件 *
        </label>
        <div class="drop-zone" id="drop-zone" style="padding:1.5rem">
          <div style="margin-bottom:.5rem"><i data-lucide="package" style="width:36px;height:36px;color:var(--gray-400);"></i></div>
          <div style="font-weight:500;color:var(--gray-700)">点击选择 PLY 文件</div>
          <div class="text-sm text-gray">支持 .ply 格式文件</div>
        </div>
        <div id="upload-file-info" class="hidden" style="margin-top:0.5rem;padding:.5rem .75rem;background:var(--success-50);border-radius:var(--radius-sm);font-size:.8125rem;display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="check-circle" style="width:14px;height:14px;color:var(--success-500);"></i>
          <span id="upload-filename"></span>
        </div>
      </div>

      <!-- 缺陷文件上传 -->
      <div style="margin-bottom:1.25rem">
        <label class="form-label" style="margin-bottom:0.5rem;display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="alert-triangle" style="width:16px;height:16px;color:var(--warning-500);"></i>缺陷文件（可选）
        </label>
        <div class="drop-zone" id="defect-drop-zone" style="padding:1.5rem;border-style:dashed;">
          <div style="margin-bottom:.5rem"><i data-lucide="scan" style="width:36px;height:36px;color:var(--gray-400);"></i></div>
          <div style="font-weight:500;color:var(--gray-700)">点击选择缺陷文件</div>
          <div class="text-sm text-gray">用于标注缺陷区域的文件</div>
        </div>
        <div id="defect-file-info" class="hidden" style="margin-top:0.5rem;padding:.5rem .75rem;background:var(--success-50);border-radius:var(--radius-sm);font-size:.8125rem;display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="check-circle" style="width:14px;height:14px;color:var(--success-500);"></i>
          <span id="defect-filename"></span>
        </div>
      </div>

      <div class="form-group"><label class="form-label">采集日期 *</label>
        <input class="form-input" id="upload-date" type="date" max="${today}" value="${today}"></div>
      <div class="form-group"><label class="form-label">备注</label>
        <input class="form-input" id="upload-remark" placeholder="选填，最多200字" maxlength="200"></div>
    </div>
    <div class="modal-actions" style="flex-shrink:0">
      <button class="btn btn-outline" id="cancel-upload">取消</button>
      <button class="btn btn-outline" id="save-draft" disabled><i data-lucide="save" style="width:14px;height:14px;"></i>保存草稿</button>
      <button class="btn btn-primary" id="submit-review" disabled><i data-lucide="send" style="width:14px;height:14px;"></i>提交审核</button>
    </div></div>`;
  document.body.appendChild(overlay);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  // Update auto ID when type/grade changes
  const updateId=()=>{document.getElementById('auto-id-val').textContent=getAutoId()};
  document.getElementById('upload-type').addEventListener('change',updateId);
  document.getElementById('upload-grade').addEventListener('change',updateId);

  let fileSelected=false;
  let defectFileSelected=false;
  let defectFileName='';

  document.getElementById('drop-zone').addEventListener('click',()=>{
    fileSelected=true;
    document.getElementById('upload-file-info').classList.remove('hidden');
    document.getElementById('upload-filename').textContent='pb2.ply (模拟文件) · 504KB';
    document.getElementById('save-draft').disabled=false;
    document.getElementById('submit-review').disabled=false;
  });

  document.getElementById('defect-drop-zone').addEventListener('click',()=>{
    defectFileSelected=true;
    defectFileName='pb2-dilated.ply';
    document.getElementById('defect-file-info').classList.remove('hidden');
    document.getElementById('defect-filename').textContent='pb2-dilated.ply (模拟文件) · 612KB';
  });

  function doSave(status){
    if(!fileSelected){showToast('请先选择样照文件','error');return}
    const typeId=parseInt(document.getElementById('upload-type').value);
    const grade=parseInt(document.getElementById('upload-grade').value);
    const date=document.getElementById('upload-date').value;
    const remark=document.getElementById('upload-remark').value.trim();
    if(!date){showToast('请选择采集日期','error');return}
    const type=COCOON_TYPES.find(t=>t.id===typeId);
    const instId=user.institutionId||1;
    const autoId=getAutoId();
    SAMPLES.push({
      id:autoId,
      typeId,
      typeName:type?.name||'',
      grade,
      collectionDate:date,
      institutionId:instId,
      institution:instName,
      pointCount:110000,
      status,
      remark,
      defectFile:defectFileSelected?defectFileName:null
    });
    persistSamples();
    overlay.remove();
    showToast(status==='draft'?'已保存为草稿，编号：'+autoId:'已提交审核，编号：'+autoId,'success');
    navigate('sample-manage');
  }

  document.getElementById('close-upload').addEventListener('click',()=>overlay.remove());
  document.getElementById('cancel-upload').addEventListener('click',()=>overlay.remove());
  document.getElementById('save-draft').addEventListener('click',()=>doSave('draft'));
  document.getElementById('submit-review').addEventListener('click',()=>doSave('pending'));
}

/* ---------- SAMPLE PREVIEW MODAL ---------- */
function showSamplePreviewModal(sample){
  const type=COCOON_TYPES.find(t=>t.id===sample.typeId);
  const overlay=document.createElement('div');
  overlay.className='modal-overlay';

  overlay.innerHTML=`<div class="modal-container" style="max-width:700px;max-height:90vh;display:flex;flex-direction:column">
    <div class="modal-header" style="flex-shrink:0">
      <h3><i data-lucide="eye" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>样照预览</h3>
      <button class="modal-close" id="close-preview"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body" style="flex:1;overflow-y:auto">
      <!-- 基本信息 -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1.25rem;">
        <div class="form-group" style="margin:0"><label class="form-label">样照编号</label><div style="font-weight:600;color:var(--gray-900)">${sample.id}</div></div>
        <div class="form-group" style="margin:0"><label class="form-label">状态</label><div><span class="badge badge-${sample.status}">${{draft:'草稿',pending:'待审核',published:'已发布',rejected:'审核拒绝',offline:'已下架'}[sample.status]||sample.status}</span></div></div>
        <div class="form-group" style="margin:0"><label class="form-label">蚕茧类别</label><div>${type?.name||''}</div></div>
        <div class="form-group" style="margin:0"><label class="form-label">质量等级</label><div>${GRADE_NAMES[sample.grade]}</div></div>
        <div class="form-group" style="margin:0"><label class="form-label">制作机构</label><div>${sample.institution}</div></div>
        <div class="form-group" style="margin:0"><label class="form-label">采集日期</label><div>${sample.collectionDate}</div></div>
      </div>

      <!-- 样照 -->
      <div style="margin-bottom:1.25rem;">
        <label class="form-label" style="margin-bottom:0.5rem;display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="cube" style="width:16px;height:16px;color:var(--primary-500);"></i>样照
        </label>
        <div class="viewer-container" id="preview-viewer" style="height:300px;border-radius:var(--radius-sm);"></div>
      </div>

      <!-- 缺陷文件 -->
      ${sample.defectFile ? `
        <div style="margin-bottom:1.25rem;">
          <label class="form-label" style="margin-bottom:0.5rem;display:flex;align-items:center;gap:0.5rem;">
            <i data-lucide="alert-triangle" style="width:16px;height:16px;color:var(--warning-500);"></i>缺陷文件
          </label>
          <div class="viewer-container" id="preview-defect-viewer" style="height:200px;border-radius:var(--radius-sm);"></div>
        </div>
      ` : ''}

      <!-- 拒绝理由（仅审核拒绝状态显示） -->
      ${sample.status==='rejected'&&sample.rejectReason?`
      <div>
        <label class="form-label" style="margin-bottom:0.5rem;color:var(--error-500)">审核拒绝理由</label>
        <div style="padding:.75rem;background:var(--error-50);border-radius:var(--radius-sm);color:var(--error-700);font-size:.875rem;">
          ${sample.rejectReason}
        </div>
      </div>
      `:''}

      <!-- 备注 -->
      <div>
        <label class="form-label" style="margin-bottom:0.5rem;">备注</label>
        <div style="padding:.75rem;background:var(--gray-50);border-radius:var(--radius-sm);color:var(--gray-700);font-size:.875rem;">
          ${sample.remark||'无'}
        </div>
      </div>
    </div>
    <div class="modal-actions" style="flex-shrink:0">
      <button class="btn btn-primary" id="close-preview-btn"><i data-lucide="check" style="width:14px;height:14px;"></i>关闭</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  // 初始化查看器
  const viewerContainer=document.getElementById('preview-viewer');
  if(viewerContainer){
    const viewerObj=initViewer(viewerContainer);
    // 同步缺陷查看器
    const defectContainer=document.getElementById('preview-defect-viewer');
    if(defectContainer && sample.defectFile){
      const defectViewer=initDefectViewer(defectContainer, viewerObj.camera, viewerObj.controls);
      defectViewer.loadDefect(sample.defectFile);
    }
  }

  // 关闭事件
  document.getElementById('close-preview').addEventListener('click',()=>overlay.remove());
  document.getElementById('close-preview-btn').addEventListener('click',()=>overlay.remove());
  overlay.addEventListener('click',(e)=>{if(e.target===overlay)overlay.remove()});
}

/* ---------- EDIT SAMPLE MODAL ---------- */
function showEditSampleModal(sample){
  const overlay=document.createElement('div');
  overlay.className='modal-overlay';

  // 缺陷文件选择状态
  let defectFileSelected=false;
  let defectFileName=sample.defectFile||'';

  overlay.innerHTML=`<div class="modal-container" style="max-width:560px;max-height:90vh;display:flex;flex-direction:column">
    <div class="modal-header" style="flex-shrink:0">
      <h3><i data-lucide="pencil" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>编辑样照</h3>
      <button class="modal-close" id="close-edit-sample"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body" style="flex:1;overflow-y:auto">
      <div class="form-group">
        <label class="form-label">样照编号</label>
        <input class="form-input" value="${sample.id}" disabled style="background:var(--gray-50);">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem">
        <div class="form-group"><label class="form-label">蚕茧类别 *</label>
          <select class="form-select" id="edit-type">${getActiveTypes().map(t=>`<option value="${t.id}" ${t.id===sample.typeId?'selected':''}>${t.name}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">质量等级 *</label>
          <select class="form-select" id="edit-grade">${GRADES.map(g=>`<option value="${g}" ${g===sample.grade?'selected':''}>${GRADE_NAMES[g]}</option>`).join('')}</select></div>
      </div>

      <!-- 缺陷文件上传 -->
      <div style="margin-bottom:1rem">
        <label class="form-label" style="margin-bottom:0.5rem;display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="alert-triangle" style="width:16px;height:16px;color:var(--warning-500);"></i>缺陷文件
        </label>
        ${sample.defectFile ? `
          <div style="padding:.5rem .75rem;background:var(--success-50);border-radius:var(--radius-sm);font-size:.8125rem;display:flex;align-items:center;gap:0.5rem;margin-bottom:0.5rem;">
            <i data-lucide="check-circle" style="width:14px;height:14px;color:var(--success-500);"></i>
            <span>已有缺陷文件</span>
          </div>
        ` : ''}
        <div class="drop-zone" id="edit-defect-drop-zone" style="padding:1.25rem;border-style:dashed;">
          <div style="margin-bottom:.25rem"><i data-lucide="scan" style="width:28px;height:28px;color:var(--gray-400);"></i></div>
          <div style="font-size:.875rem;color:var(--gray-600)">${sample.defectFile?'点击更换缺陷文件':'点击上传缺陷文件'}</div>
          <div class="text-sm text-gray">可选，支持 .ply 格式</div>
        </div>
        <div id="edit-defect-file-info" class="hidden" style="margin-top:0.5rem;padding:.5rem .75rem;background:var(--success-50);border-radius:var(--radius-sm);font-size:.8125rem;display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="check-circle" style="width:14px;height:14px;color:var(--success-500);"></i>
          <span id="edit-defect-filename"></span>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">备注</label>
        <textarea class="form-textarea" id="edit-remark" placeholder="样照备注信息" rows="2">${sample.remark||''}</textarea>
      </div>

      <div class="form-group">
        <label class="form-label">修改说明 * <span style="color:var(--error-500);font-weight:400;">（必填）</span></label>
        <textarea class="form-textarea" id="edit-note" placeholder="请填写修改原因，如：补充缺陷文件、调整等级等" rows="2" required></textarea>
      </div>
    </div>
    <div class="modal-actions" style="flex-shrink:0">
      <button class="btn btn-outline" id="cancel-edit-sample">取消</button>
      <button class="btn btn-primary" id="confirm-edit-sample"><i data-lucide="send" style="width:14px;height:14px;"></i>提交审核</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  // 缺陷文件选择
  document.getElementById('edit-defect-drop-zone').addEventListener('click',()=>{
    defectFileSelected=true;
    defectFileName='pb2-dilated.ply';
    document.getElementById('edit-defect-file-info').classList.remove('hidden');
    document.getElementById('edit-defect-filename').textContent='pb2-dilated.ply (模拟文件)';
  });

  // 验证表单
  function validateForm(){
    const note=document.getElementById('edit-note').value.trim();
    document.getElementById('confirm-edit-sample').disabled=!note;
  }
  document.getElementById('edit-note').addEventListener('input',validateForm);
  validateForm();

  // 关闭事件
  document.getElementById('close-edit-sample').addEventListener('click',()=>overlay.remove());
  document.getElementById('cancel-edit-sample').addEventListener('click',()=>overlay.remove());
  overlay.addEventListener('click',(e)=>{if(e.target===overlay)overlay.remove()});

  // 确认提交
  document.getElementById('confirm-edit-sample').addEventListener('click',()=>{
    const typeId=parseInt(document.getElementById('edit-type').value);
    const grade=parseInt(document.getElementById('edit-grade').value);
    const remark=document.getElementById('edit-remark').value.trim();
    const note=document.getElementById('edit-note').value.trim();

    if(!note){
      showToast('请填写修改说明','error');
      return;
    }

    // 更新样照信息
    const type=COCOON_TYPES.find(t=>t.id===typeId);
    sample.typeId=typeId;
    sample.typeName=type?.name||'';
    sample.grade=grade;
    sample.remark=remark;
    sample.editNote=note; // 保存修改说明
    if(defectFileSelected){
      sample.defectFile=defectFileName;
    }
    sample.status='pending'; // 修改后需要重新审核
    persistSamples();

    overlay.remove();
    showToast('已提交审核，修改内容将由管理员审核','success');
    navigate('sample-manage');
  });
}

/* ---------- EXAM LIST ---------- */
