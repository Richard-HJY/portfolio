/* ---- 冰箱管理 ---- */
function renderFridgeManage(){
  const f = currentFridge();
  const mems = DB.members[f.id];
  const isCreator = f.creatorId === DB.currentUserId;
  return `
    <div class="navbar"><div class="back" onclick="App.navigateBack()">‹</div><div class="title">冰箱管理</div></div>
    <div class="scroll">
      <div class="section-title">成员（${mems.length}）</div>
      <div class="mine-list">
        ${mems.map(m=>`
          <div class="member-row">
            <div class="avatar">${m.name[0]}</div>
            <div><div class="nm">${escapeHtml(m.name)} ${m.role==='creator'?'<span class="role-tag">创建者</span>':''}</div>
            <div class="meta">${m.joinedAt} 加入 · ${m.source}</div></div>
            ${isCreator && m.id!==DB.currentUserId ? `<div class="remove-x" onclick="App.removeMember('${m.id}')">移除</div>` : ''}
          </div>
        `).join('')}
      </div>

      <div class="section-title">邀请</div>
      <div class="mine-list" style="padding:16px;">
        <div class="row-between" style="margin-bottom:10px;">
          <div>
            <div style="font-size:12px; color:var(--ink-faint);">邀请码</div>
            <div style="font-size:20px; font-weight:800; letter-spacing:.08em;">${f.inviteValid?f.inviteCode:'已失效'}</div>
          </div>
          <span class="pill ${f.inviteValid?'pill-green':'pill-coral'}">${f.inviteValid?'生效中':'已失效'}</span>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-primary" style="flex:1;" onclick="showToast('已生成邀请卡片（模拟分享）')">生成邀请卡片</button>
          <button class="btn btn-ghost" onclick="App.toggleInvite()">${f.inviteValid?'手动失效':'重新生成'}</button>
        </div>
      </div>

      ${isCreator ? `
      <div class="section-title">创建者操作</div>
      <div class="mine-list">
        <div class="mine-row" onclick="App.startTransfer()"><div class="ic">🔄</div><div class="lb">转让创建者</div><div class="rt">${f.transferPending?'等待对方确认':''}</div><div class="arrow">›</div></div>
        <div class="mine-row" onclick="App.leaveOrDelete()"><div class="ic">🚪</div><div class="lb">退出冰箱</div><div class="rt"></div><div class="arrow">›</div></div>
        <div class="mine-row" onclick="App.deleteFridge()"><div class="ic">🗑️</div><div class="lb">删除冰箱</div><div class="rt" style="color:var(--coral); font-size:11px;">${DB.members[f.id].length>1?'需先移除其他成员':''}</div><div class="arrow">›</div></div>
      </div>` : `
      <div class="mine-list"><div class="mine-row" onclick="App.leaveOrDelete()"><div class="ic">🚪</div><div class="lb">退出冰箱</div><div class="rt"></div><div class="arrow">›</div></div></div>
      `}
      <div style="height:20px;"></div>
    </div>
  `;
}
App.toggleInvite = async ()=>{
  const f = currentFridge();
  if(f.inviteValid){
    const ok = await askConfirm({title:'手动失效邀请码？', desc:'失效后已发出的卡片将立即作废。', okText:'确定失效'});
    if(ok){ f.inviteValid=false; render(); showToast('邀请码已失效'); }
  } else {
    f.inviteCode = Math.random().toString(36).slice(2,8).toUpperCase();
    f.inviteValid = true; render(); showToast('已重新生成邀请码');
  }
};
App.removeMember = async (uid)=>{
  const m = DB.members[DB.currentFridgeId].find(x=>x.id===uid);
  const ok = await askConfirm({title:`确定移除「${m.name}」吗？`, desc:'移除后该成员将无法查看此冰箱。', okText:'确定移除'});
  if(ok){
    DB.members[DB.currentFridgeId] = DB.members[DB.currentFridgeId].filter(x=>x.id!==uid);
    render(); showToast(`已移除「${m.name}」`);
  }
};
App.startTransfer = async ()=>{
  const f = currentFridge();
  const others = DB.members[f.id].filter(m=>m.id!==DB.currentUserId);
  if(others.length===0){ showToast('没有其他成员可转让'); return; }
  const target = others[0];
  const ok = await askConfirm({title:`转让创建者给「${target.name}」？`, desc:'对方需要点击"接受"后转让才生效，7 天内未处理将自动失效。', okText:'发起转让', danger:false});
  if(ok){
    f.transferPending = target.name;
    render();
    showToast(`已向「${target.name}」发起转让请求，等待对方确认`);
  }
};
App.leaveOrDelete = async ()=>{
  const f = currentFridge();
  const mems = DB.members[f.id];
  const isCreator = f.creatorId===DB.currentUserId;
  if(mems.length===1){
    const ok = await askConfirm({title:'你是最后一位成员', desc:'退出后将删除所有食材数据，进入 7 天冷静期，期间可一键恢复。确定退出吗？', okText:'确定退出'});
    if(ok){
      DB.members[f.id] = [];
      App.switchToOtherFridge();
      showToast('已退出，冰箱进入 7 天冷静期');
    }
    return;
  }
  if(isCreator){
    showToast('创建者退出前需先转让创建者身份或移除所有其他成员');
    return;
  }
  const ok = await askConfirm({title:`确定退出「${f.name}」吗？`, desc:'退出后可通过邀请码重新加入。', okText:'确定退出'});
  if(ok){
    DB.members[f.id] = DB.members[f.id].filter(m=>m.id!==DB.currentUserId);
    App.switchToOtherFridge();
    showToast(`已退出「${f.name}」`);
  }
};
App.deleteFridge = async ()=>{
  const f = currentFridge();
  if(DB.members[f.id].length>1){ showToast('请先移除所有其他成员后再删除冰箱'); return; }
  const ok = await askConfirm({title:`确定删除「${f.name}」？`, desc:'将删除该冰箱及其全部食材数据，此操作不可恢复。', okText:'确定删除', danger:true});
  if(ok){
    delete DB.members[f.id];
    DB.fridges = DB.fridges.filter(x=>x.id!==f.id);
    DB.inventory = DB.inventory.filter(i=>i.fridgeId!==f.id);
    DB.consumptionLog = DB.consumptionLog.filter(l=>l.fridgeId!==f.id);
    App.switchToOtherFridge();
    showToast(`「${f.name}」已删除`);
  }
};
App.switchToOtherFridge = ()=>{
  const others = DB.fridges.filter(f=>f.id!==DB.currentFridgeId && DB.members[f.id]?.some(m=>m.id===DB.currentUserId));
  if(others.length>0){
    DB.currentFridgeId = others[0].id;
    S.stacks.home = [{key:'main-home'}];
    S.stacks.mine = [{key:'main-mine'}];
    S.stacks.recommend = [{key:'main-recommend'}];
    S.multiSelect = false; S.selected = new Set();
    render();
  } else {
    DB.joined = false;
    S.onboarding = 'gate';
    render();
  }
};

