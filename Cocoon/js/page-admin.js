// ============================================================
// 用户 / 机构管理
// ============================================================
function renderUserManage(){
  const user=getUser();let users=[...USERS];
  // 系统管理员只能看到机构管理员账号
  if(user.role==='sysadmin') users=users.filter(u=>u.role==='admin');
  // 机构管理员只能看到本机构的非系统管理员用户（不含其他机构管理员）
  if(user.role==='admin') users=users.filter(u=>u.institutionId===user.institutionId&&u.role!=='sysadmin'&&!(u.role==='admin'&&u.id!==user.id));

  // 统计数据（基于当前筛选前的全集）
  const totalAll=users.length;
  const activeAll=users.filter(u=>u.status==='active').length;
  const disabledAll=users.filter(u=>u.status==='disabled').length;

  // 生成操作按钮（当前用户不能停用自己，无论角色）
  function buildActions(u){
    const isSelf=u.id===user.id;
    let html=`<button class="btn btn-ghost btn-sm act-edit-user" data-id="${u.id}" title="编辑用户" style="display:inline-flex;align-items:center;gap:3px"><i data-lucide="pencil" style="width:14px;height:14px;"></i>编辑</button>`;
    html+=`<button class="btn btn-ghost btn-sm act-reset-pwd" data-id="${u.id}" title="重置密码" style="display:inline-flex;align-items:center;gap:3px"><i data-lucide="key" style="width:14px;height:14px;"></i>重置</button>`;
    if(!isSelf) html+=`<button class="btn btn-ghost btn-sm act-toggle-user" data-id="${u.id}" title="${u.status==='active'?'停用':'启用'}" style="display:inline-flex;align-items:center;gap:3px;color:${u.status==='active'?'var(--warning-500)':'var(--success-500)'}"><i data-lucide="${u.status==='active'?'user-x':'user-check'}" style="width:14px;height:14px;"></i>${u.status==='active'?'停用':'启用'}</button>`;
    return html;
  }

  function renderRow(u){
    const inst=INSTITUTIONS.find(i=>i.id===u.institutionId);
    return`<tr>
      <td><strong>${u.realName}</strong></td>
      <td class="text-gray">${u.username}</td>
      <td><span class="badge badge-${u.role==='sysadmin'?'published':u.role==='admin'?'pending':'draft'}">${ROLE_NAMES[u.role]}</span></td>
      ${user.role==='sysadmin'?`<td class="text-gray">${inst?.name||'-'}</td>`:''}
      <td><span class="dot ${u.status==='active'?'dot-green':'dot-gray'}"></span>${u.status==='active'?'启用':'停用'}</td>
      <td style="white-space:nowrap">${buildActions(u)}</td>
    </tr>`;
  }

  // 构建筛选选项
  const instOptions=user.role==='sysadmin'?INSTITUTIONS.map(i=>`<option value="${i.id}">${i.name}</option>`).join(''):'';

  const rows=users.map(renderRow).join('');

  wrapLayout('用户管理','首页 / 用户管理',`
    <div class="page-header">
      <div class="flex-between">
        <div>
          <h1>用户管理</h1>
          <p class="page-desc">管理平台用户和权限</p>
        </div>
        <button class="btn btn-primary" id="create-user-btn"><i data-lucide="user-plus" style="width:16px;height:16px;"></i>新建用户</button>
      </div>
    </div>

    <div class="stats-grid" style="margin-bottom:1.5rem">
      <div class="stat-card">
        <div class="stat-icon blue"><i data-lucide="users" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">用户总数</div>
          <div class="stat-value" id="stat-total">${totalAll}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><i data-lucide="user-check" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">已启用</div>
          <div class="stat-value" id="stat-active">${activeAll}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red"><i data-lucide="user-x" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">已停用</div>
          <div class="stat-value" id="stat-disabled">${disabledAll}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-body">
        <div class="flex-between mb-2" style="flex-wrap:wrap;gap:.5rem">
          <div class="toolbar" style="margin:0;display:flex;gap:.5rem;flex-wrap:wrap;align-items:center">
            <input class="form-input" id="user-search" placeholder="搜索姓名或账号" style="width:180px">
            <select class="form-select" id="user-filter-role" style="width:120px">
              <option value="">全部角色</option>
              ${user.role==='sysadmin'?'<option value="admin">机构管理员</option>':`<option value="admin">机构管理员</option>
              <option value="inspector">检验员</option>`}
            </select>
            ${user.role==='sysadmin'?`<select class="form-select" id="user-filter-inst" style="width:140px">
              <option value="">全部机构</option>
              ${instOptions}
            </select>`:''}
            <select class="form-select" id="user-filter-status" style="width:110px">
              <option value="">全部状态</option>
              <option value="active">启用</option>
              <option value="disabled">停用</option>
            </select>
          </div>
        </div>
        <table class="data-table">
          <thead><tr><th>姓名</th><th>账号</th><th>角色</th>${user.role==='sysadmin'?'<th>所属机构</th>':''}<th>状态</th><th>操作</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>
  `);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  document.getElementById('create-user-btn').addEventListener('click',()=>showUserModal(null));

  // 组合筛选：搜索 + 角色 + 机构 + 状态
  function applyFilters(){
    const q=(document.getElementById('user-search')?.value||'').trim().toLowerCase();
    const filterRole=document.getElementById('user-filter-role')?.value||'';
    const filterInst=document.getElementById('user-filter-inst')?.value||'';
    const filterStatus=document.getElementById('user-filter-status')?.value||'';

    let filtered=users.filter(u=>{
      if(q&&!u.realName.toLowerCase().includes(q)&&!u.username.toLowerCase().includes(q)) return false;
      if(filterRole&&u.role!==filterRole) return false;
      if(filterInst&&String(u.institutionId)!==filterInst) return false;
      if(filterStatus&&u.status!==filterStatus) return false;
      return true;
    });

    document.querySelector('.data-table tbody').innerHTML=filtered.map(renderRow).join('');
    // 更新统计数字
    const statTotal=document.getElementById('stat-total');
    const statActive=document.getElementById('stat-active');
    const statDisabled=document.getElementById('stat-disabled');
    if(statTotal) statTotal.textContent=filtered.length;
    if(statActive) statActive.textContent=filtered.filter(u=>u.status==='active').length;
    if(statDisabled) statDisabled.textContent=filtered.filter(u=>u.status==='disabled').length;

    if(typeof lucide!=='undefined') lucide.createIcons();
    bindUserActions();
  }

  document.getElementById('user-search')?.addEventListener('input',applyFilters);
  document.getElementById('user-filter-role')?.addEventListener('change',applyFilters);
  document.getElementById('user-filter-inst')?.addEventListener('change',applyFilters);
  document.getElementById('user-filter-status')?.addEventListener('change',applyFilters);

  bindUserActions();
}

function bindUserActions(){
  const user=getUser();
  document.querySelectorAll('.act-edit-user').forEach(el=>el.addEventListener('click',()=>{const u=USERS.find(x=>x.id===parseInt(el.dataset.id));if(u)showUserModal(u)}));
  document.querySelectorAll('.act-reset-pwd').forEach(el=>el.addEventListener('click',()=>{const u=USERS.find(x=>x.id===parseInt(el.dataset.id));if(u){const newPwd=prompt('输入新密码（至少6位）：','123456');if(newPwd&&newPwd.length>=6){u.password=newPwd;u.pwdResetRequired=true;showToast(u.realName+' 密码已重置','success')}else if(newPwd!==null){showToast('密码至少6位','error')}}}));
  document.querySelectorAll('.act-toggle-user').forEach(el=>el.addEventListener('click',()=>{const u=USERS.find(x=>x.id===parseInt(el.dataset.id));if(u){if(u.id===getUser().id){showToast('不能停用自己当前登录的账号','error');return}if(!confirm(`确定${u.status==='active'?'停用':'启用'} ${u.realName}？`))return;u.status=u.status==='active'?'disabled':'active';showToast(u.realName+' 已'+(u.status==='active'?'启用':'停用'),'success');navigate('user-manage')}}));
}

function showUserModal(editUser){
  const user=getUser();const isEdit=!!editUser;
  const overlay=document.createElement('div');overlay.className='modal-overlay';
  overlay.innerHTML=`<div class="modal-container">
    <div class="modal-header">
      <h3><i data-lucide="${isEdit?'user-cog':'user-plus'}" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>${isEdit?'编辑用户':'新建用户'}</h3>
      <button class="modal-close" id="close-user-modal"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body">
      <div class="form-group"><label class="form-label">账号 ${isEdit?'（不可修改）':'*'}</label><input class="form-input" id="modal-username" value="${isEdit?editUser.username:''}" ${isEdit?'disabled':''}></div>
      <div class="form-group"><label class="form-label">姓名 *</label><input class="form-input" id="modal-realname" value="${isEdit?editUser.realName:''}"></div>
      ${!isEdit?`<div class="form-group"><label class="form-label">初始密码 *</label><input class="form-input" id="modal-password" type="password" placeholder="至少6位"></div>`:''}
      ${user.role==='sysadmin'?`<div class="form-group"><label class="form-label">角色 *</label><select class="form-select" id="modal-role" ${isEdit?'disabled':''}><option value="admin" ${isEdit&&editUser.role==='admin'?'selected':''}>机构管理员</option></select></div>
      <div class="form-group"><label class="form-label">所属机构 *</label><select class="form-select" id="modal-inst" ${isEdit?'disabled':''}>${INSTITUTIONS.map(i=>`<option value="${i.id}" ${isEdit&&editUser.institutionId===i.id?'selected':''}>${i.name}</option>`).join('')}</select></div>`:
      `<div class="form-group"><label class="form-label">角色</label><input class="form-input" value="检验员" disabled></div>
      <div class="form-group"><label class="form-label">所属机构</label><input class="form-input" value="${INSTITUTIONS.find(i=>i.id===user.institutionId)?.name||''}" disabled></div>`}
    </div>
    <div class="modal-actions">
      <button class="btn btn-outline" id="cancel-user-modal">取消</button>
      <button class="btn btn-primary" id="confirm-user-modal"><i data-lucide="check" style="width:14px;height:14px;"></i>${isEdit?'保存':'创建'}</button>
    </div></div>`;
  document.body.appendChild(overlay);

  if(typeof lucide!=='undefined') lucide.createIcons();

  document.getElementById('close-user-modal').addEventListener('click',()=>overlay.remove());
  document.getElementById('cancel-user-modal').addEventListener('click',()=>overlay.remove());
  document.getElementById('confirm-user-modal').addEventListener('click',()=>{
    const realName=document.getElementById('modal-realname').value.trim();
    if(!realName){showToast('请输入姓名','error');return}
    if(isEdit){
      editUser.realName=realName;showToast('用户信息已更新','success');
    }else{
      const username=document.getElementById('modal-username').value.trim();
      const password=document.getElementById('modal-password')?.value||'123456';
      if(!username){showToast('请输入账号','error');return}
      if(password.length<6){showToast('密码至少6位','error');return}
      if(USERS.find(u=>u.username===username)){showToast('账号已存在','error');return}
      const role=user.role==='sysadmin'?'admin':'inspector';
      const instId=user.role==='sysadmin'?parseInt(document.getElementById('modal-inst')?.value):user.institutionId;
      USERS.push({id:Date.now(),username,password,realName,role,institutionId:instId,status:'active',pwdResetRequired:true});
      showToast('用户已创建：'+realName,'success');
    }
    overlay.remove();navigate('user-manage');
  });
}

/* ---------- INSTITUTION MANAGE ---------- */
function renderInstManage(){
  const cardsHtml=INSTITUTIONS.map(inst=>{
    const inspCount=USERS.filter(u=>u.institutionId===inst.id&&u.role==='inspector').length;
    const sampCount=SAMPLES.filter(s=>s.institutionId===inst.id&&s.status==='published').length;
    const examCount=EXAMS.filter(e=>e.institutionIds&&e.institutionIds.includes(inst.id)).length;
    return`<div class="inst-card">
      <div class="inst-header">
        <div class="inst-avatar">${inst.name[0]}</div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:.5rem">
            <span style="font-weight:700;font-size:1.0625rem;color:var(--gray-900)">${inst.name}</span>
            <span class="dot ${inst.status==='active'?'dot-green':'dot-gray'}"></span>
          </div>
          <div class="text-sm text-gray" style="display:flex;align-items:center;gap:0.5rem;">
            <i data-lucide="map-pin" style="width:12px;height:12px;"></i> ${inst.province} · ${inst.city}
            <span style="margin:0 0.25rem">·</span>
            <i data-lucide="user" style="width:12px;height:12px;"></i> ${inst.contactName}
          </div>
        </div>
      </div>
      <div class="inst-stats">
        <div class="inst-stat">
          <div class="num">${inspCount}</div>
          <div class="lbl">检验员</div>
        </div>
        <div class="inst-stat">
          <div class="num">${sampCount}</div>
          <div class="lbl">样照</div>
        </div>
        <div class="inst-stat">
          <div class="num">${examCount}</div>
          <div class="lbl">考核</div>
        </div>
      </div>
      <div style="display:flex;gap:.5rem;padding:1rem 1.25rem">
        <button class="btn btn-outline btn-sm" style="flex:1" data-edit-inst="${inst.id}"><i data-lucide="pencil" style="width:14px;height:14px;"></i>编辑</button>
        <button class="btn btn-sm" style="flex:1;background:${inst.status==='active'?'var(--warning-500)':'var(--success-500)'};color:#fff" data-toggle-inst="${inst.id}">
          <i data-lucide="${inst.status==='active'?'pause':'play'}" style="width:14px;height:14px;"></i>${inst.status==='active'?'停用':'启用'}
        </button>
      </div>
    </div>`;
  }).join('');

  wrapLayout('机构管理','首页 / 机构管理',`
    <div class="page-header">
      <div class="flex-between">
        <div>
          <h1>机构管理</h1>
          <p class="page-desc">管理检验机构和管理员账号</p>
        </div>
        <button class="btn btn-primary" id="create-inst-btn"><i data-lucide="building-2" style="width:16px;height:16px;"></i>新建机构</button>
      </div>
    </div>
    <div class="inst-cards">${cardsHtml}</div>
  `);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  document.getElementById('create-inst-btn').addEventListener('click',()=>showInstModal(null));
  document.querySelectorAll('[data-edit-inst]').forEach(el=>el.addEventListener('click',()=>{const inst=INSTITUTIONS.find(i=>i.id===parseInt(el.dataset.editInst));if(inst)showInstModal(inst)}));
  document.querySelectorAll('[data-toggle-inst]').forEach(el=>el.addEventListener('click',()=>{const inst=INSTITUTIONS.find(i=>i.id===parseInt(el.dataset.toggleInst));if(inst){if(!confirm(`确定${inst.status==='active'?'停用':'启用'} ${inst.name}？`))return;inst.status=inst.status==='active'?'disabled':'active';showToast(inst.name+' 已'+(inst.status==='active'?'启用':'停用'),'success');navigate('inst-manage')}}));
}

function showInstModal(editInst){
  const isEdit=!!editInst;
  const overlay=document.createElement('div');overlay.className='modal-overlay';
  overlay.innerHTML=`<div class="modal-container" style="max-width:520px">
    <div class="modal-header">
      <h3><i data-lucide="building-2" style="width:20px;height:20px;vertical-align:middle;margin-right:8px;color:var(--primary-500);"></i>${isEdit?'编辑机构':'新建机构'}</h3>
      <button class="modal-close" id="close-inst-modal"><i data-lucide="x" style="width:18px;height:18px;"></i></button>
    </div>
    <div class="modal-body">
      <div class="form-group"><label class="form-label">机构名称 *</label><input class="form-input" id="inst-name" value="${isEdit?editInst.name:''}"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem">
        <div class="form-group"><label class="form-label">所在省</label><input class="form-input" id="inst-province" value="${isEdit?editInst.province:''}"></div>
        <div class="form-group"><label class="form-label">所在市</label><input class="form-input" id="inst-city" value="${isEdit?editInst.city:''}"></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem">
        <div class="form-group"><label class="form-label">联系人</label><input class="form-input" id="inst-contact" value="${isEdit?editInst.contactName:''}"></div>
        <div class="form-group"><label class="form-label">联系电话</label><input class="form-input" id="inst-phone" value="${isEdit?editInst.contactPhone:''}"></div>
      </div>
      ${!isEdit?`<div style="border-top:1px solid var(--gray-200);padding-top:1rem;margin-top:.5rem">
        <h4 style="font-size:.9375rem;font-weight:600;margin-bottom:1rem;display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="user-cog" style="width:18px;height:18px;color:var(--primary-500);"></i>管理员账号
        </h4>
        <div class="form-group"><label class="form-label">账号 *</label><input class="form-input" id="inst-admin-user" placeholder="用于登录"></div>
        <div class="form-group"><label class="form-label">姓名 *</label><input class="form-input" id="inst-admin-name"></div>
        <div class="form-group"><label class="form-label">初始密码 *</label><input class="form-input" id="inst-admin-pwd" type="password" placeholder="至少6位"></div>
      </div>`:''}
    </div>
    <div class="modal-actions">
      <button class="btn btn-outline" id="cancel-inst-modal">取消</button>
      <button class="btn btn-primary" id="confirm-inst-modal"><i data-lucide="check" style="width:14px;height:14px;"></i>${isEdit?'保存':'创建'}</button>
    </div></div>`;
  document.body.appendChild(overlay);

  if(typeof lucide!=='undefined') lucide.createIcons();

  document.getElementById('close-inst-modal').addEventListener('click',()=>overlay.remove());
  document.getElementById('cancel-inst-modal').addEventListener('click',()=>overlay.remove());
  document.getElementById('confirm-inst-modal').addEventListener('click',()=>{
    const name=document.getElementById('inst-name').value.trim();
    if(!name){showToast('请输入机构名称','error');return}
    if(isEdit){
      editInst.name=name;editInst.province=document.getElementById('inst-province').value.trim();
      editInst.city=document.getElementById('inst-city').value.trim();editInst.contactName=document.getElementById('inst-contact').value.trim();
      editInst.contactPhone=document.getElementById('inst-phone').value.trim();
      showToast('机构信息已更新','success');
    }else{
      if(INSTITUTIONS.find(i=>i.name===name)){showToast('机构名称已存在','error');return}
      const adminUser=document.getElementById('inst-admin-user').value.trim();
      const adminName=document.getElementById('inst-admin-name').value.trim();
      const adminPwd=document.getElementById('inst-admin-pwd').value;
      if(!adminUser||!adminName||!adminPwd){showToast('请填写管理员信息','error');return}
      if(adminPwd.length<6){showToast('密码至少6位','error');return}
      if(USERS.find(u=>u.username===adminUser)){showToast('账号已存在','error');return}
      const newId=Date.now();
      INSTITUTIONS.push({id:newId,name,province:document.getElementById('inst-province').value.trim(),city:document.getElementById('inst-city').value.trim(),contactName:document.getElementById('inst-contact').value.trim(),contactPhone:document.getElementById('inst-phone').value.trim(),status:'active'});
      USERS.push({id:newId+1,username:adminUser,password:adminPwd,realName:adminName,role:'admin',institutionId:newId,status:'active',pwdResetRequired:true});
      showToast('机构和管理员账号已创建','success');
    }
    overlay.remove();navigate('inst-manage');
  });
}

