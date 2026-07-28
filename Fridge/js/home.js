/* ======================================================================
   首页 Tab
   ====================================================================== */
function renderFridgeDropdownInner(){
  const list = DB.fridges.filter(f=>DB.members[f.id]?.some(m=>m.id===DB.currentUserId));
  return list.map(f=>`
    <div class="opt" onclick="App.switchFridge('${f.id}')">
      <span class="ck">${f.id===DB.currentFridgeId?'✓':''}</span>${escapeHtml(f.name)}
    </div>`).join('') + `<div class="add" onclick="App.openCreateFridgeFromSwitcher()">+ 创建新冰箱</div>
    <div class="add" onclick="App.openJoinFridgeFromSwitcher()">+ 加入冰箱</div>`;
}
App.toggleFridgeDropdown = ()=>{
  S.fridgeDropdownOpen = !S.fridgeDropdownOpen;
  render();
};
App.closeFridgeDropdown = ()=>{ S.fridgeDropdownOpen=false; render(); };
App.switchFridge = (id)=>{
  DB.currentFridgeId = id;
  S.fridgeDropdownOpen = false;
  S.multiSelect = false; S.selected = new Set();
  S.stacks.home = [{key:'main-home'}];
  S.stacks.mine = [{key:'main-mine'}];
  S.stacks.recommend = [{key:'main-recommend'}];
  render();
  showToast(`已切换到「${currentFridge().name}」`);
};
App.openCreateFridgeFromSwitcher = ()=>{ S.fridgeDropdownOpen=false; S.onboarding='create'; render(); };
App.openJoinFridgeFromSwitcher = ()=>{ S.fridgeDropdownOpen=false; S.onboarding='join'; render(); };

function renderHome(){
  const zone = S.zone;
  const activeItems = invByFridgeZone(zone,'active').sort((a,b)=>daysLeft(a.expiryDate)-daysLeft(b.expiryDate));
  const expiredItems = invByFridgeZone(zone,'expired');
  const allActive = DB.inventory.filter(i=>i.fridgeId===DB.currentFridgeId && i.status==='active');
  const soonCount = allActive.filter(i=>daysLeft(i.expiryDate) <= currentFridge().reminder.expiryAdvanceDays).length;

  return `
    ${S.multiSelect ? `
    <div class="navbar">
      <span style="font-size:14px;font-weight:700;color:var(--sage-deep);cursor:pointer;padding-left:10px;" onclick="App.toggleMultiSelect()">取消</span>
      <div class="title">已选 ${S.selected.size} 项</div>
    </div>
    <div class="scroll">` : `
    <div class="navbar" style="height:0;"></div>
    <div class="scroll">
      <div class="fridge-switcher" onclick="App.toggleFridgeDropdown()">
        <span class="fname">${escapeHtml(currentFridge().name)}</span>
        <span class="chev">▾</span>
      </div>
      ${isSharedNotMine()?'<div class="shared-banner">👀 你正在查看共享冰箱</div>':''}
      ${soonCount>0 ? `<div class="expiry-bar" onclick="App.goRecommendFromExpiry()">
        <span class="ico">⏰</span><span class="txt">有 ${soonCount} 样食材即将到期，去看看能做什么</span><span class="go">›</span>
      </div>` : ''}`}

      <div class="row-between" style="padding:2px 16px 0;">
        <div class="zone-tabs" style="flex:1; margin-right:8px;">
          <div class="zone-tab ${zone==='refrigerated'?'active':''}" onclick="App.setZone('refrigerated')">冷藏</div>
          <div class="zone-tab ${zone==='frozen'?'active':''}" onclick="App.setZone('frozen')">冷冻</div>
        </div>
        ${!S.multiSelect ? `<div class="multi-toggle" style="padding-right:0;" onclick="App.toggleMultiSelect()">多选</div>` : ''}
      </div>

      ${activeItems.length===0 && expiredItems.length===0 ? `
        <div class="empty-state"><div class="glyph">🧺</div><div class="msg">这个分区还是空的<br>在下方输入框记一笔吧</div></div>
      ` : ''}

      ${activeItems.map(item=>renderInvRow(item)).join('')}

      ${expiredItems.length>0 ? `
        <div style="position:sticky; bottom:0; z-index:5; background:var(--paper); padding-top:4px;">
          <div class="expired-header" onclick="App.toggleExpiredCollapse('${zone}')" style="border-radius:12px 12px 0 0;">
            <span>已过期（${expiredItems.length}）</span><span>${S.expiredCollapsed[zone]?'展开 ▾':'收起 ▴'}</span>
          </div>
          ${!S.expiredCollapsed[zone] ? expiredItems.sort((a,b)=>daysLeft(b.expiryDate)-daysLeft(a.expiryDate)).map(item=>`
            <div class="expired-item" onmousedown="App.pressStart('${item.id}')" onmouseup="App.pressEnd()" onmouseleave="App.pressEnd()" ontouchstart="App.pressStart('${item.id}')" ontouchend="App.pressEnd()">
              <span style="font-size:20px;">${item.emoji}</span>
              <div><div class="name">${escapeHtml(item.name)}</div><div class="date">过期于 ${fmtDate(item.expiryDate)}</div></div>
              <button class="mark-discard" onclick="event.stopPropagation();App.markExpiredAsDiscarded('${item.id}')">标记为丢弃</button>
            </div>
          `).join('') : ''}
        </div>
      ` : ''}
      <div style="height:14px;"></div>
    </div>
    ${renderInputBar()}
  `;
}
App.setZone = (z)=>{ S.zone=z; render(); };
App.toggleExpiredCollapse = (z)=>{ S.expiredCollapsed[z] = !S.expiredCollapsed[z]; render(); };

function renderInvRow(item){
  const days = daysLeft(item.expiryDate);
  const col = expiryColor(days);
  const dayTxt = days===0?'今天到期': days<0? `已过期${-days}天` : `剩${days}天`;
  const checked = S.selected.has(item.id);
  return `
    <div class="inv-item"
      onmousedown="App.pressStart('${item.id}')" onmouseup="App.pressEnd()" onmouseleave="App.pressEnd()"
      ontouchstart="App.pressStart('${item.id}')" ontouchend="App.pressEnd()"
      onclick="${S.multiSelect?`App.toggleSelect('${item.id}')`:''}">
      ${S.multiSelect?`<div class="chk ${checked?'on':''}">${checked?'✓':''}</div>`:''}
      <div class="emoji">${item.emoji}</div>
      <div class="mid">
        <div class="name">${escapeHtml(item.name)}</div>
        <div class="meta"><span class="pill ${col.cls}">${dayTxt}</span><span>${item.quantity}${item.unit}</span></div>
      </div>
      ${!S.multiSelect?`
        <div class="ops">
          <div class="stepper">
            <button onclick="event.stopPropagation();App.stepDown('${item.id}')">−</button>
            <span class="qty" onclick="event.stopPropagation();App.customConsume('${item.id}')">${item.quantity}${item.unit}</span>
          </div>
          <button class="discard-btn" onclick="event.stopPropagation();App.discardItem('${item.id}')">扔了</button>
        </div>
      `:''}
    </div>
  `;
}

/* 长按删除 */
let pressTimer=null; let pressedId=null;
App.pressStart = (id)=>{
  if(S.multiSelect) return;
  pressedId = id;
  pressTimer = setTimeout(()=>{ App.longPressDelete(id); pressTimer=null; }, 600);
};
App.pressEnd = ()=>{ if(pressTimer){ clearTimeout(pressTimer); pressTimer=null; } };
App.longPressDelete = async (id)=>{
  const item = DB.inventory.find(i=>i.id===id);
  if(!item) return;
  if(item.everConsumed){
    await askConfirm({title:'无法整条删除', desc:`「${item.name}」已有消耗记录，无法整条删除，请用"扔了"处理剩余部分。`, okText:'我知道了', cancelText:'关闭', danger:false});
    return;
  }
  const ok = await askConfirm({title:`确定删除「${item.name}」吗？`, desc:'删除后不可恢复，且不计入月度报告任何统计口径（仅用于录入纠错）。', okText:'确定删除', danger:true});
  if(ok){
    DB.inventory = DB.inventory.filter(i=>i.id!==id);
    render();
    showToast(`已删除「${item.name}」`);
  }
};

App.stepDown = (id)=>{
  const item = DB.inventory.find(i=>i.id===id);
  if(!item) return;
  const step = Math.min(stepFor(item.unit), item.quantity);
  const newQty = Math.round((item.quantity - step)*100)/100;
  const logId = 'log'+Math.random().toString(36).slice(2,8);
  const prevQty = item.quantity;
  item.everConsumed = true;
  if(newQty<=0){
    item.quantity = 0; item.status='consumed';
    DB.consumptionLog.unshift({id:logId, fridgeId:item.fridgeId, name:item.name, quantity:prevQty, type:'consumed', recordedAt:todayStr(), undone:false});
    S.lastConsumeLog = {logId, itemId:id, qty:prevQty, wasStatus:'active'};
    render();
    showToast(`已消耗 ${prevQty}${item.unit}「${item.name}」，吃完了`, `App.undoLastConsume()`);
  } else {
    item.quantity = newQty;
    DB.consumptionLog.unshift({id:logId, fridgeId:item.fridgeId, name:item.name, quantity:step, type:'consumed', recordedAt:todayStr(), undone:false});
    S.lastConsumeLog = {logId, itemId:id, qty:step, wasStatus:'active'};
    render();
    showToast(`已消耗 ${step}${item.unit}「${item.name}」`, `App.undoLastConsume()`);
  }
};
App.undoLastConsume = ()=>{
  const rec = S.lastConsumeLog;
  if(!rec) return;
  const item = DB.inventory.find(i=>i.id===rec.itemId);
  const log = DB.consumptionLog.find(l=>l.id===rec.logId);
  if(item && log && !log.undone){
    item.quantity = Math.round((item.quantity + rec.qty)*100)/100;
    item.status = 'active';
    log.undone = true;
    S.lastConsumeLog = null;
    document.getElementById('toast')?.classList.remove('show');
    render();
    showToast('已撤销');
  }
};
App.customConsume = async (id)=>{
  const item = DB.inventory.find(i=>i.id===id);
  const val = prompt(`修改「${item.name}」数量（当前 ${item.quantity}${item.unit}）：`, item.quantity);
  if(val===null) return;
  const num = parseFloat(val);
  if(isNaN(num) || num<0){ showToast('请输入有效数量'); return; }
  if(num >= item.quantity){ showToast('新数量不可大于等于当前数量，库存增加请走底部输入框'); return; }
  const delta = item.quantity - num;
  item.everConsumed = true;
  const logId = 'log'+Math.random().toString(36).slice(2,8);
  DB.consumptionLog.unshift({id:logId, fridgeId:item.fridgeId, name:item.name, quantity:delta, type:'consumed', recordedAt:todayStr(), undone:false});
  item.quantity = num;
  if(num===0) item.status='consumed';
  render();
  showToast(`已消耗 ${delta}${item.unit}「${item.name}」`);
};
App.discardItem = async (id)=>{
  const item = DB.inventory.find(i=>i.id===id);
  const ok = await askConfirm({title:`确定丢弃「${item.name}」吗？`, desc:'剩余数量将全部计入废弃，计入月度报告"已丢弃"口径。', okText:'确定丢弃'});
  if(ok){
    DB.consumptionLog.unshift({id:'log'+Math.random().toString(36).slice(2,8), fridgeId:item.fridgeId, name:item.name, quantity:item.quantity, type:'discarded', recordedAt:todayStr(), undone:false});
    item.status='discarded';
    render();
    showToast(`已丢弃「${item.name}」`);
  }
};
App.markExpiredAsDiscarded = async (id)=>{
  const item = DB.inventory.find(i=>i.id===id);
  item.status = 'discarded';
  // 找到该食材最近一条 expired 日志，直接改类型，不新增
  const log = DB.consumptionLog.filter(l=>l.fridgeId===item.fridgeId && l.name===item.name && l.type==='expired' && !l.undone).pop();
  if(log) log.type = 'discarded';
  render();
  showToast(`「${item.name}」已丢弃`);
};

/* 多选 */
App.toggleMultiSelect = ()=>{
  S.multiSelect = !S.multiSelect;
  if(!S.multiSelect) S.selected = new Set();
  render();
};
App.toggleSelect = (id)=>{
  S.selected.has(id) ? S.selected.delete(id) : S.selected.add(id);
  render();
};
App.goRecommendFromSelection = ()=>{
  if(S.selected.size===0) return;
  S.pendingFilterIds = Array.from(S.selected);
  S.multiSelect = false;
  S.selected = new Set();
  S.recommendView = 'filter';
  App.switchTab('recommend');
  S.stacks.recommend = [{key:'main-recommend'}];
  render();
};
App.goRecommendFromExpiry = ()=>{
  S.recommendView = 'default';
  App.switchTab('recommend');
};

/* 输入栏 & 解析 */
function renderInputBar(){
  return `
  <div class="input-bar">
    <div class="icon-btn" onclick="showToast('该功能即将上线，暂请手动输入')">🎤</div>
    <div class="icon-btn" onclick="showToast('该功能即将上线，暂请手动输入')">🧾</div>
    <input type="text" id="nl-input" placeholder="说说冰箱里有什么，比如"牛奶2瓶冷藏"" onkeydown="if(event.key==='Enter')App.submitInput()">
    <div class="send-btn" onclick="App.submitInput()">➤</div>
  </div>`;
}
App.submitInput = ()=>{
  const inp = document.getElementById('nl-input');
  const text = inp.value.trim();
  if(!text) return;
  const parsed = parseInputText(text);
  if(parsed.length===0){ showToast('没识别出食材，换个说法试试～'); return; }
  S.parsedDraft = parsed;
  inp.value = '';
  render();
};
function parseInputText(text){
  const segs = text.split(/[,，、；;]/).map(s=>s.trim()).filter(Boolean);
  return segs.map(seg=>{
    const qtyMatch = seg.match(/(\d+(\.\d+)?)\s*(两|个|瓶|盒|箱|袋|包|颗|块|根|把|g|克|斤|kg|公斤|ml|毫升|L|升)/);
    let storage = /冷冻/.test(seg) ? 'frozen' : (/冷藏/.test(seg) ? 'refrigerated' : null);
    let name = seg.replace(/(\d+(\.\d+)?)\s*(两|个|瓶|盒|箱|袋|包|颗|块|根|把|g|克|斤|kg|公斤|ml|毫升|L|升)/,'').replace(/冷冻|冷藏/g,'').trim();
    if(!name) name = seg;
    const lib = DB.ingredientLibrary[name];
    const registered = !!lib;
    const fridgeDef = getFridgeDefault(DB.currentFridgeId, name);
    const finalStorage = storage || (fridgeDef?fridgeDef.storage:'refrigerated');
    const shelfLife = fridgeDef ? (finalStorage==='refrigerated'?fridgeDef.shelfLifeFridge:fridgeDef.shelfLifeFrozen) : (finalStorage==='refrigerated'?3:30);
    const exp = new Date('2026-07-21'); exp.setDate(exp.getDate()+shelfLife);
    return {
      name, emoji: fridgeDef?fridgeDef.emoji:'🥗',
      quantity: qtyMatch?parseFloat(qtyMatch[1]):1,
      unit: qtyMatch?qtyMatch[3]:(fridgeDef?fridgeDef.unit:'份'),
      storage: finalStorage,
      shelfLifeDays: shelfLife,
      fridgeDefaultShelfLife: shelfLife,  // 冰箱当前默认保质期（用于阈值比较）
      saveAsDefault: false,               // 阈值超限时用户可手动切换
      expiryDate: exp.toISOString().slice(0,10),
      registered,
      category: fridgeDef?fridgeDef.category:'vegetable',
      units: fridgeDef?fridgeDef.units:['份','个','g'],
    };
  });
}
function renderConfirmDrawerInner(){
  if(!S.parsedDraft) return '';
  return `
    <div class="sheet-handle"></div>
    <div class="sheet-head"><div class="t">确认录入（${S.parsedDraft.length} 项）</div><div style="color:var(--ink-faint);cursor:pointer;" onclick="App.closeConfirmDrawer()">✕</div></div>
    <div class="sheet-body">
      ${S.parsedDraft.map((it,idx)=>`
        <div class="confirm-card">
          <div class="draft-head">
            <span class="draft-emoji">${it.emoji}</span>
            <input class="draft-name" value="${escapeHtml(it.name)}" onblur="App.setDraftName(${idx},this)">
            ${!it.registered?'<span class="warn">未收录</span>':''}
          </div>
          <div class="draft-row">
            <span class="draft-label">数量</span>
            <div class="stepper">
              <button onclick="App.adjustDraft(${idx},'qty',-1)">−</button>
              <input class="qty-input" value="${it.quantity}" onchange="App.setDraftQty(${idx},this.value)" onclick="this.select()">
              <span class="qty-unit">${it.unit}</span>
              <button onclick="App.adjustDraft(${idx},'qty',1)">＋</button>
            </div>
          </div>
          <div class="draft-row">
            <span class="draft-label">保质期</span>
            <div class="stepper">
              <button onclick="App.adjustDraft(${idx},'shelf',-1)">−</button>
              <input class="qty-input" value="${it.shelfLifeDays}" onchange="App.setDraftShelf(${idx},this.value)" onclick="this.select()">
              <span class="qty-unit">天</span>
              <button onclick="App.adjustDraft(${idx},'shelf',1)">＋</button>
            </div>
          </div>
          ${calcShelfExceeded(it) ? `
          <div class="draft-row" style="background:var(--amber-tint);border-radius:8px;padding:8px 10px;margin:2px 0 8px;">
            <span style="font-size:11px;color:var(--amber);flex:1;">以上保质期修改仅对本次生效</span>
            <span class="chip ${it.saveAsDefault?'on':''}" onclick="App.toggleSaveAsDefault(${idx})" style="font-size:10px;cursor:pointer;">保存为我的默认值</span>
          </div>` : ''}
          <div class="draft-row">
            <span class="draft-label">单位</span>
            <div class="chip-row">${it.units.map(u=>`<span class="chip ${u===it.unit?'on':''}" onclick="App.setDraftUnit(${idx},'${u}')">${u}</span>`).join('')}</div>
          </div>
          <div class="draft-row">
            <span class="draft-label">存储</span>
            <div class="chip-row">
              <span class="chip ${it.storage==='refrigerated'?'on':''}" onclick="App.setDraftStorage(${idx},'refrigerated')">冷藏</span>
              <span class="chip ${it.storage==='frozen'?'on':''}" onclick="App.setDraftStorage(${idx},'frozen')">冷冻</span>
            </div>
          </div>
          ${!it.registered ? `
          <div class="draft-row">
            <span class="draft-label">分类</span>
            <div class="chip-row">${['staple','meat','vegetable','aromatic','seasoning'].map(c=>`<span class="chip ${c===it.category?'on':''}" onclick="App.setDraftCategory(${idx},'${c}')">${{staple:'主食',meat:'肉类',vegetable:'蔬菜',aromatic:'辅料',seasoning:'调料'}[c]}</span>`).join('')}</div>
          </div>` : ''}
        </div>
      `).join('')}
      <button class="btn btn-primary btn-block" onclick="App.confirmDraft()">确认，全部录入</button>
    </div>
  `;
}
function calcShelfExceeded(it){
  const delta = Math.abs(it.shelfLifeDays - it.fridgeDefaultShelfLife);
  const threshold = Math.max(it.fridgeDefaultShelfLife * 0.5, 5);
  return delta > threshold;
}
App.toggleSaveAsDefault = (idx)=>{
  S.parsedDraft[idx].saveAsDefault = !S.parsedDraft[idx].saveAsDefault;
  render();
};
App.setDraftQty = (idx,val)=>{
  const v = parseFloat(val);
  if(!isNaN(v) && v > 0){ S.parsedDraft[idx].quantity = Math.round(v*100)/100; }
  render();
};
App.setDraftShelf = (idx,val)=>{
  const v = parseInt(val);
  if(!isNaN(v) && v >= 1){ S.parsedDraft[idx].shelfLifeDays = v; }
  render();
};
App.adjustDraft = (idx,field,dir)=>{
  const it = S.parsedDraft[idx];
  if(field==='qty'){ it.quantity = Math.max(1, Math.round((it.quantity+dir)*100)/100); }
  if(field==='shelf'){ it.shelfLifeDays = Math.max(1, it.shelfLifeDays+dir); }
  render();
};
App.setDraftName = (idx,el)=>{
  const val = el.value.trim();
  if(!val){ el.value = S.parsedDraft[idx].name; return; }
  const it = S.parsedDraft[idx];
  it.name = val;
  const lib = DB.ingredientLibrary[val];
  it.registered = !!lib;
  if(lib){
    const fd = getFridgeDefault(DB.currentFridgeId, val) || {};
    it.emoji = fd.emoji || lib.emoji;
    it.units = lib.units;
    if(!lib.units.includes(it.unit)) it.unit = fd.unit || lib.units[0];
    it.storage = fd.storage || lib.storage;
    it.shelfLifeDays = it.storage==='refrigerated' ? (fd.shelfLifeFridge??lib.shelfLifeFridge) : (fd.shelfLifeFrozen??lib.shelfLifeFrozen);
    it.fridgeDefaultShelfLife = it.shelfLifeDays;
    it.saveAsDefault = false;
    it.category = lib.category;
  }
  render();
};
App.setDraftUnit = (idx,u)=>{ S.parsedDraft[idx].unit=u; render(); };
App.setDraftCategory = (idx,c)=>{ S.parsedDraft[idx].category=c; render(); };
App.setDraftStorage = (idx,s)=>{
  const it = S.parsedDraft[idx];
  it.storage = s;
  const fd = getFridgeDefault(DB.currentFridgeId, it.name);
  if(fd){
    it.fridgeDefaultShelfLife = s==='refrigerated' ? fd.shelfLifeFridge : fd.shelfLifeFrozen;
  }
  render();
};
App.closeConfirmDrawer = ()=>{ S.parsedDraft=null; render(); };
App.confirmDraft = ()=>{
  const fid = DB.currentFridgeId;
  S.parsedDraft.forEach(it=>{
    const exp = new Date('2026-07-21'); exp.setDate(exp.getDate()+it.shelfLifeDays);
    DB.inventory.push({id:'n'+Math.random().toString(36).slice(2,8), fridgeId:fid, name:it.name, emoji:it.emoji,
      quantity:it.quantity, unit:it.unit, storage:it.storage, expiryDate:exp.toISOString().slice(0,10), status:'active', everConsumed:false});
    // 保质期阈值保护：偏差在阈值内自动回写默认值；超阈值仅当用户手动开启 saveAsDefault 才回写
    const exceeded = calcShelfExceeded(it);
    if(!exceeded || it.saveAsDefault){
      if(DB.ingredientLibrary[it.name]){
        if(!DB.fridgeOverrides[fid]) DB.fridgeOverrides[fid] = {};
        if(!DB.fridgeOverrides[fid][it.name]) DB.fridgeOverrides[fid][it.name] = {};
        if(it.storage==='refrigerated') DB.fridgeOverrides[fid][it.name].shelfLifeFridge = it.shelfLifeDays;
        else DB.fridgeOverrides[fid][it.name].shelfLifeFrozen = it.shelfLifeDays;
      }
    }
    if(!DB.ingredientLibrary[it.name]){
      DB.ingredientLibrary[it.name] = {shelfLifeFridge:it.storage==='refrigerated'?it.shelfLifeDays:3, shelfLifeFrozen:it.storage==='frozen'?it.shelfLifeDays:30, storage:it.storage, units:it.units, emoji:it.emoji, category:it.category, registered:false};
    }
  });
  const n = S.parsedDraft.length;
  S.parsedDraft = null;
  render();
  showToast(`已录入 ${n} 项食材`);
};

