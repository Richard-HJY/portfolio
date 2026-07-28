/* ======================================================================
   我的 Tab
   ====================================================================== */
function renderMineMain(){
  return `
    <div class="mine-header"><div class="hi">我的</div><div class="sub">${escapeHtml(currentFridge().name)} · ${DB.members[DB.currentFridgeId].length} 位成员</div></div>
    <div class="scroll">
      <div class="mine-list">
        ${mineRow('🧊','冰箱管理','管理成员与邀请', ()=>App.navigateTo({key:'fridge-manage'}))}
        ${mineRow('🔔','提醒设置', currentFridge().reminder.eveningEnabled?'已开启':'已关闭', ()=>App.navigateTo({key:'reminder-settings'}))}
        ${mineRow('📊','月度报告','7 月数据', ()=>App.navigateTo({key:'monthly-report'}))}
        ${mineRow('📚','食材属性库设置', Object.keys(DB.ingredientLibrary).length+' 种', ()=>App.navigateTo({key:'ingredient-library'}))}
        ${mineRow('🍽️','食谱设置','偏好与忌口', ()=>App.navigateTo({key:'recipe-settings'}))}
      </div>
      <div style="height:20px;"></div>
    </div>
  `;
}
function mineRow(ic,lb,rt,onclick){
  const id = 'r'+Math.random().toString(36).slice(2,8);
  setTimeout(()=>{ const el=document.getElementById(id); if(el) el.onclick=onclick; },0);
  return `<div class="mine-row" id="${id}"><div class="ic">${ic}</div><div class="lb">${lb}</div><div class="rt">${rt}</div><div class="arrow">›</div></div>`;
}

