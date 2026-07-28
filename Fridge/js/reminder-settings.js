/* ---- 提醒设置 ---- */
function renderReminderSettings(){
  const f = currentFridge();
  const r = f.reminder;
  return `
    <div class="navbar"><div class="back" onclick="App.navigateBack()">‹</div><div class="title">提醒设置</div></div>
    <div class="scroll">
      <div class="mine-list">
        <div class="setting-row">
          <div class="lb"><div class="t">晚间录入提醒</div><div class="d">${r.subscription}</div></div>
          <div class="switch ${r.eveningEnabled?'on':''}" onclick="App.toggleReminder('eveningEnabled')"><div class="dot"></div></div>
        </div>
        <div class="setting-row" style="flex-wrap:wrap; ${r.eveningEnabled?'':'opacity:.35; pointer-events:none;'}">
          <div class="lb" style="flex:0 0 100%;"><div class="t">提醒时间</div></div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${['18:00','19:00','20:00','21:00'].map(t=>`<span class="time-opt ${r.eveningTime===t?'on':''}" onclick="App.setReminderTime('${t}')">${t}</span>`).join('')}
          </div>
        </div>
        <div class="setting-row">
          <div class="lb"><div class="t">临期提醒</div><div class="d">单条即时 + 每日 ${r.eveningTime} 汇总</div></div>
          <div class="switch ${r.expiryAlertEnabled?'on':''}" onclick="App.toggleReminder('expiryAlertEnabled')"><div class="dot"></div></div>
        </div>
        <div class="setting-row" style="${r.expiryAlertEnabled?'':'opacity:.35; pointer-events:none;'}">
          <div class="lb"><div class="t">提前提醒天数</div><div class="d">剩余 ${r.expiryAdvanceDays} 天内视为临期</div></div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-ghost btn-sm" onclick="App.adjustAdvance(-1)">−</button>
            <span style="min-width:20px; text-align:center; font-weight:800;">${r.expiryAdvanceDays}</span>
            <button class="btn btn-ghost btn-sm" onclick="App.adjustAdvance(1)">＋</button>
          </div>
        </div>
      </div>
      ${r.subscription==='待续订'?`<div style="margin:14px 16px;"><button class="btn btn-primary btn-block" onclick="App.renewSubscription()">点击续订</button></div>`:''}
      <div style="height:20px;"></div>
    </div>
  `;
}
App.toggleReminder = (key)=>{ currentFridge().reminder[key] = !currentFridge().reminder[key]; render(); };
App.setReminderTime = (t)=>{ currentFridge().reminder.eveningTime = t; render(); };
App.adjustAdvance = (d)=>{ const r=currentFridge().reminder; r.expiryAdvanceDays = Math.max(1, Math.min(7, r.expiryAdvanceDays+d)); render(); };
App.renewSubscription = ()=>{ currentFridge().reminder.subscription='已订阅'; render(); showToast('已续订提醒'); };

