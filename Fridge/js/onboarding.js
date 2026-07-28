/* ======================================================================
   冷启动引导
   ====================================================================== */
function renderOnboarding(){
  if(S.onboarding==='gate'){
    return `<div class="page"><div class="onboard-wrap">
      <div class="big-emoji">🧊</div>
      <h2>欢迎使用冰箱食材管理</h2>
      <p>还没有加入任何冰箱，创建一个属于你的冰箱，或者输入邀请码加入家人的共享冰箱。</p>
      <button class="btn btn-primary btn-block" style="margin-bottom:10px;" onclick="App.goCreateFridge()">创建冰箱</button>
      <button class="btn btn-ghost btn-block" onclick="App.goJoinFridge()">我有邀请码，加入冰箱</button>
    </div></div>`;
  }
  if(S.onboarding==='create'){
    return `<div class="page">
      <div class="navbar"><div class="back" onclick="App.onboardBack()">‹</div><div class="title">创建冰箱</div></div>
      <div class="scroll">
        <div class="form-row"><div class="lb">冰箱名称</div><input type="text" id="new-fridge-name" value="我的冰箱"></div>
        <div class="form-row"><div class="lb">存储分区偏好</div>
          <div class="tag-grid"><span class="tag-opt on">冷藏 / 冷冻</span></div>
        </div>
      </div>
      <div style="padding:14px 16px calc(14px + env(safe-area-inset-bottom));">
        <button class="btn btn-primary btn-block" onclick="App.submitCreateFridge()">创建并继续</button>
      </div>
    </div>`;
  }
  if(S.onboarding==='join'){
    return `<div class="page">
      <div class="navbar"><div class="back" onclick="App.onboardBack()">‹</div><div class="title">加入冰箱</div></div>
      <div class="scroll">
        <div class="form-row"><div class="lb">邀请码</div><input type="text" id="join-code" placeholder="例如 B3P9X4"></div>
      </div>
      <div style="padding:14px 16px calc(14px + env(safe-area-inset-bottom));">
        <button class="btn btn-primary btn-block" onclick="App.submitJoinFridge()">加入冰箱</button>
      </div>
    </div>`;
  }
  if(S.onboarding==='quickfill'){
    const opts = ['鸡蛋','牛奶','青菜','猪肉','番茄','豆腐','酸奶','五花肉','虾仁','西兰花','青椒','韭菜'];
    return `<div class="page"><div class="onboard-wrap" style="justify-content:flex-start; padding-top:50px;">
      <div class="big-emoji">🛒</div>
      <h2>快速填充常见食材</h2>
      <p>勾选你家常备的食材，一键录入，之后再慢慢补充也可以。</p>
      <div class="quickfill-grid">
        ${opts.map(nm=>{
          const lib = DB.ingredientLibrary[nm] || {emoji:'🥗'};
          const on = S.quickFillPicks.has(nm);
          return `<div class="qf-item ${on?'on':''}" onclick="App.toggleQuickFill('${nm}')"><div class="em">${lib.emoji}</div><div class="nm">${nm}</div></div>`;
        }).join('')}
      </div>
      <button class="btn btn-primary btn-block" style="margin-bottom:10px;" onclick="App.submitQuickFill()">一键录入 ${S.quickFillPicks.size>0?'('+S.quickFillPicks.size+')':''}</button>
      <button class="btn btn-ghost btn-block" onclick="App.skipQuickFill()">跳过，我自己填</button>
    </div></div>`;
  }
  return '';
}
App.goCreateFridge = ()=>{ S.onboarding='create'; render(); };
App.goJoinFridge = ()=>{ S.onboarding='join'; render(); };
App.onboardBack = ()=>{
  if(DB.joined){ S.onboarding=null; App.switchTab('home'); }
  else { S.onboarding='gate'; render(); }
};
App.submitCreateFridge = ()=>{
  const name = document.getElementById('new-fridge-name').value.trim() || '我的冰箱';
  if(DB.fridges.some(f=>f.name===name)){ alert('你已有同名冰箱，请换一个名称'); return; }
  const id = 'f'+(DB.fridges.length+1);
  DB.fridges.push({id, name, creatorId:DB.currentUserId, inviteCode:Math.random().toString(36).slice(2,8).toUpperCase(), inviteValid:true,
    reminder:{eveningEnabled:true, eveningTime:'19:00', expiryAlertEnabled:true, expiryAdvanceDays:3, subscription:'已订阅'}, transferPending:null});
  DB.members[id] = [{id:DB.currentUserId, name:'我', role:'creator', joinedAt:todayStr(), source:'创建冰箱'}];
  DB.currentFridgeId = id;
  DB.joined = true;
  S.onboarding = 'quickfill';
  render();
};
App.submitJoinFridge = ()=>{
  const code = document.getElementById('join-code')?.value?.trim().toUpperCase();
  const target = DB.fridges.find(f=>f.inviteCode===code && f.inviteValid);
  if(!target){ alert('邀请码无效或已失效'); return; }
  DB.joined = true;
  DB.currentFridgeId = target.id;
  S.onboarding = null;
  showToast(`已加入「${target.name}」`);
  App.switchTab('home');
};
App.toggleQuickFill = (nm)=>{ S.quickFillPicks.has(nm) ? S.quickFillPicks.delete(nm) : S.quickFillPicks.add(nm); render(); };
App.submitQuickFill = ()=>{
  const fid = DB.currentFridgeId;
  S.quickFillPicks.forEach(nm=>{
    const lib = DB.ingredientLibrary[nm];
    const storage = lib.storage;
    const shelfLife = storage==='refrigerated' ? lib.shelfLifeFridge : lib.shelfLifeFrozen;
    const exp = new Date('2026-07-21'); exp.setDate(exp.getDate()+shelfLife);
    DB.inventory.push({id:'qf'+Math.random().toString(36).slice(2,8), fridgeId:fid, name:nm, emoji:lib.emoji,
      quantity:1, unit:lib.units[0], storage, expiryDate:exp.toISOString().slice(0,10), status:'active', everConsumed:false});
  });
  DB.joined = true;
  S.onboarding = null;
  S.quickFillPicks = new Set();
  App.switchTab('home');
  showToast('快速填充完成，欢迎回家 🏠');
};
App.skipQuickFill = ()=>{ DB.joined=true; S.onboarding=null; App.switchTab('home'); };
