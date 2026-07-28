/* ---- 月度报告 ---- */
function renderMonthlyReport(){
  const logs = DB.consumptionLog.filter(l=>l.fridgeId===DB.currentFridgeId && !l.undone);

  // 按 (食材名 + 日期) 去重计数，不同单位不可混加，同日多次消耗合并为 1 次
  const countEvents = (type) => {
    const seen = new Set();
    let n = 0;
    logs.filter(l=>l.type===type).forEach(l=>{
      const key = l.name+'|'+l.recordedAt;
      if(seen.has(key)) return;
      seen.add(key);
      n++;
    });
    return n;
  };
  const consumed = countEvents('consumed');
  const discarded = countEvents('discarded');
  const expired = countEvents('expired');
  const total = consumed+discarded+expired;
  const rate = total>0 ? Math.round(consumed/total*100) : null;
  const prevRate = 62;
  const trend = rate!==null ? rate-prevRate : null;

  const freq = {};
  logs.filter(l=>l.type==='consumed').forEach(l=>{
    const key = l.name+'|'+l.recordedAt;
    if(!freq._seen) freq._seen = new Set();
    if(freq._seen.has(key)) return;
    freq._seen.add(key);
    freq[l.name]=(freq[l.name]||0)+1;
  });
  delete freq._seen;
  const topList = Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const maxV = topList.length ? topList[0][1] : 1;

  const wasteList = logs.filter(l=>l.type==='discarded'||l.type==='expired');

  return `
    <div class="navbar"><div class="back" onclick="App.navigateBack()">‹</div><div class="title">月度报告</div></div>
    <div class="scroll">
      <div class="section-title">7 月食材利用率</div>
      <div class="stat-card">
        ${rate!==null ? `
          <div class="stat-big"><span class="num">${rate}%</span><span class="trend">${trend>=0?'↑':'↓'} ${Math.abs(trend)} 个百分点</span></div>
        ` : `<div class="stat-big"><span class="num">--%</span><span class="trend" style="color:var(--ink-faint);">暂无对比数据</span></div>`}
        <div class="stat-sub">
          <div class="item"><div class="v">${consumed}<span style="font-size:11px;">次</span></div><div class="l">已消耗</div></div>
          <div class="item"><div class="v">${discarded}<span style="font-size:11px;">次</span></div><div class="l">已丢弃</div></div>
          <div class="item"><div class="v">${expired}<span style="font-size:11px;">次</span></div><div class="l">已过期</div></div>
        </div>
      </div>

      <div class="section-title">这个月最爱用</div>
      <div class="stat-card">
        ${topList.length===0 ? `<div style="text-align:center; color:var(--ink-faint); font-size:12.5px; padding:10px 0;">本月还没记录食材，下个月榜上等你</div>` :
          topList.map(([nm,ct])=>`<div class="bar-row"><span class="nm">${escapeHtml(nm)}</span><div class="bar-track"><div class="bar-fill" style="width:${ct/maxV*100}%"></div></div><span class="ct">${ct}次</span></div>`).join('')
        }
      </div>

      <div class="section-title">这些没能吃完</div>
      <div class="mine-list">
        ${wasteList.length===0 ? `<div style="text-align:center; color:var(--ink-faint); font-size:12.5px; padding:20px 0;">这个月没有浪费，继续保持 🎉</div>` :
          wasteList.map(l=>`<div class="waste-row"><span class="nm">${escapeHtml(l.name)}</span><span class="d">${l.type==='discarded'?'已丢弃':'已过期'} · ${l.recordedAt}</span></div>`).join('')
        }
      </div>
      <div style="height:20px;"></div>
    </div>
  `;
}

