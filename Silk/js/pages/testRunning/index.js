
function renderTestRunning(params) {
  const me = AppState.currentUser?.realName;
  // ★ 兜底查找也必须限定在"当前登录检验员自己"的任务范围内，
  //   避免检验员 A 因缺少 taskNo 参数而被带入检验员 B 正在运行的检验数据
  const task = AppState.tasks.find(t => t.taskNo === params.task && t.inspector === me)
    || AppState.tasks.find(t => t.status === '检验中' && t.inspector === me);
  if (!task) {
    setTimeout(() => { alert('任务不存在或无权访问'); window.Router.navigate('inspector_dashboard'); }, 0);
    return '<div class="page active"></div>';
  }
  TR.task = task;
  return `
      <div class="main" style="display:flex;flex-direction:column;">
        <div class="task-info-bar">
          <div class="item"><span class="label">任务编号:</span><span class="value">${task.taskNo}</span></div>
          <div class="item"><span class="label">检验编号:</span><span class="value">${task.testNo}</span></div>
          <div class="item"><span class="label">样品编号:</span><span class="value">${task.sampleNo || task.testNo.replace('TEST','S')}</span></div>
          <div class="item"><span class="label">当前轮次:</span><span class="value" id="tr-round">1/10</span></div>
        </div>
        <div class="spindle-panel">
          <div class="spindle-wrapper">
            <table class="spindle-table">
              <thead>
                <tr>
                  <th style="width:60px"></th>
                  <th colspan="2">丝锭1</th><th colspan="2">丝锭2</th><th colspan="2">丝锭3</th>
                  <th colspan="2">丝锭4</th><th colspan="2">丝锭5</th>
                </tr>
                <tr>
                  <th></th>
                  <th>纤度</th><th>圈数</th><th>纤度</th><th>圈数</th><th>纤度</th><th>圈数</th>
                  <th>纤度</th><th>圈数</th><th>纤度</th><th>圈数</th>
                </tr>
              </thead>
              <tbody id="tr-body"></tbody>
            </table>
          </div>
        </div>
        <div class="action-bar">
          <button class="btn btn-primary" id="tr-run" onclick="trRun()">运行</button>
          <button class="btn btn-outline" onclick="trReset()">复位</button>
          <button class="btn btn-success" id="tr-complete" onclick="trComplete()">完成检验</button>
          <button class="btn btn-danger" onclick="trAbandon()">放弃检验</button>
        </div>
      </div>`;
}

// ---- 检验运行状态机 ----
// 模拟约束（来自《流程讨论.md》）：
//  - 5个丝锭同绕圈机构、同一电机驱动 → 同绞内圈数必须同步推进
//  - 一绞结束后才能进入下一绞；断丝丝锭跳过该绞，其余丝锭继续，等正常丝锭全部完成4绞后才允许补做
//  - 补做：等待2秒接丝稳定 → 从断丝圈数继续 → 完成后续未做的绞，过程不可中断（只能放弃整批检验）
//  - 纤度 = 该绞初始重量 - 最终重量；断丝绞用断丝前保留的初始重量与补做后读取的最终重量计算
const TR = {
  task: null,
  running: false,        // 主流程（正常绕圈）是否在跑
  makeupBusy: false,     // 是否有丝锭正在补做中（补做不可中断）
  hankIndex: 0,          // 当前进行到第几绞（0-based），4表示本轮4绞全部跑过一遍
  totalHanks: 4,
  spindleCount: 5,
  round: 1,               // 当前轮次（1-based）
  totalRounds: 10,
  roundComplete: false,   // 当前轮4绞+补做是否都已完成，数据等待人工查看确认，等用户点"运行"才进入下一轮
  allRoundsDone: false,   // 10轮是否全部完成（含补做），决定"完成检验"是否可点
  spindleStatus: [],     // 每个丝锭的状态：normal / broken / makeup
  breakInfo: {},         // 丝锭index -> { hank, loop } 断丝时的位置，供补做续接
  makeupAttempts: {},    // 丝锭index -> 已补做次数，用于演示“补做中再次断丝”
  densityLog: [],        // 所有轮次产生的纤度数据，用于完成检验时统计平均值
  allRoundsData: [],    // 每轮完成后 TR.data 的深拷贝快照，用于完成检验时生成报表
  timers: [],            // 所有 setInterval/setTimeout id，便于复位/放弃/离开时清空
  data: null
};

// 预设断丝脚本：第1轮第2绞(index 1) 丝锭3(index 2) 在第50圈断丝，丝锭4(index 3) 在第30圈断丝
// 与流程讨论文档 3.1 节示例完全一致，用于演示正常+异常并存的场景；只在第1轮触发，其余轮次正常跑完
const TR_BREAK_SCRIPT = { 1: { 1: { 2: 50, 3: 30 } } };
// 演示“补做过程中再次断丝”：第1轮丝锭4第一次补做时，会在续接后再断一次（5.1节场景）
const TR_MAKEUP_REBREAK = { 1: { 3: true } };

function trClearTimers() {
  TR.timers.forEach(id => { clearInterval(id); clearTimeout(id); });
  TR.timers = [];
}

// ---- 重量模拟辅助函数 ----
// 从任务参数读取圈数（绞丝回数），默认 100
function trGetLoopCount() {
  return parseInt(TR.task?.circuitCount) || 100;
}

// 生成绞开始前的初始重量(g)，模拟丝锭+筒管总重 ~5.4-6.0g
function trGenInitialWeight() {
  return +(5.4 + Math.random() * 0.6).toFixed(3);
}

// 基于名义纤度生成纤度值（±8% 自然波动）
function trGenDensity() {
  const nominal = TR.task?.nominalDensity || 20;
  return +(nominal * (0.92 + Math.random() * 0.16)).toFixed(2);
}

// 纤度反推重量差：weightDiff(g) = density(den) * loopCount / 9000
function trDensityToWeightDiff(density) {
  const loopCount = trGetLoopCount();
  return +((density * loopCount) / 9000).toFixed(4);
}

// ★ 获取丝锭跨绞的链式初始重量：上一绞的 fw → 下一绞的 iw，实现逐步递减
function trGetChainWeight(hi, spindleIndex) {
  if (hi === 0) return trGenInitialWeight();
  const prevCell = TR.data[hi - 1][spindleIndex];
  if (prevCell && prevCell.fw !== null) return prevCell.fw;   // 上一绞完成 → 链式递减
  if (prevCell && prevCell.iw !== null) return prevCell.iw;   // 上一绞中断 → 保留断点重量
  return trGenInitialWeight();                                 // 兜底
}

// ★ 实时同步当前运行数据到 task.runDetails，供数据查询页面即时查看
function trSyncRunDetails() {
  if (!TR.task) return;
  const allData = [...TR.allRoundsData];
  // 当前轮有数据时加入
  if (TR.data && TR.data.some(h => h.some(c => c.s !== 'pending'))) {
    allData.push(TR.data);
  }
  TR.task.runDetails = allData.map((roundData, ri) => ({
    round: ri + 1,
    hanks: roundData.map(hank =>
      hank.map(cell => ({
        iw: cell.iw,
        fw: cell.fw,
        d: cell.d,
        l: cell.l,
        s: cell.s
      }))
    )
  }));
}

// 重置当前轮次的丝锭/绞数据（轮次切换、复位都会用到）
function trResetRoundData() {
  TR.hankIndex = 0;
  TR.spindleStatus = Array(TR.spindleCount).fill('normal');
  TR.breakInfo = {};
  TR.makeupAttempts = {};
  TR.data = Array.from({ length: TR.totalHanks }, () =>
    Array.from({ length: TR.spindleCount }, () => ({ d: null, l: 0, s: 'pending', iw: null, fw: null }))
  );
}

function trResetState() {
  trClearTimers();
  TR.running = false;
  TR.makeupBusy = false;
  TR.round = 1;
  TR.roundComplete = false;
  TR.allRoundsDone = false;
  TR.densityLog = [];
  TR.allRoundsData = [];
  if (TR.task) TR.task.runDetails = [];  // 复位时清除已同步的明细数据
  trResetRoundData();
}

function trUpdateRoundLabel() {
  const el = document.getElementById('tr-round');
  if (el) el.textContent = `${TR.round}/${TR.totalRounds}`;
}

renderTestRunning.afterRender = function() {
  // ★ 仅在首次进入或无有效数据时才重置状态，离开页面再返回时保留运行状态
  const hasActiveData = TR.data && TR.data.some(hank =>
    hank.some(cell => cell.s !== 'pending')
  );
  if (!hasActiveData) {
    trResetState();
    // 初始化空 runDetails，使数据查询页面可查看（开始时为空数据）
    if (TR.task) TR.task.runDetails = [];
  }
  trRenderTable();
  trUpdateButtons();
  trUpdateRoundLabel();
};

function trStatusText(s) {
  return { broken: '断丝' }[s] || '正常';
}

function trRenderTable() {
  const tbody = document.getElementById('tr-body');
  if (!tbody) return;  // 不在运行页面时跳过 DOM 渲染，数据已在 TR.data 中持续更新
  let html = TR.data.map((hank, hi) => `
    <tr>
      <td class="group-label">第${hi + 1}绞</td>
      ${hank.map(sp => `
        <td class="cell-${sp.s}">${sp.d !== null ? sp.d.toFixed(2) : '--'}</td>
        <td class="cell-${sp.s}">${sp.l}</td>
      `).join('')}
    </tr>
  `).join('');
  html += `
    <tr>
      <td class="status-label">状态</td>
      ${TR.spindleStatus.map((st, si) => `
        <td colspan="2" class="cell-status ${st}">
          <div class="status-content">
            <span>${trStatusText(st)}</span>
            ${st === 'broken' ? `<button class="btn-makeup" onclick="trMakeup(${si + 1})">补做</button>` : ''}
            ${st === 'makeup' ? `<button class="btn-makeup btn-makeup-disabled" disabled>补做</button>` : ''}
          </div>
        </td>
      `).join('')}
    </tr>`;
  tbody.innerHTML = html;
}

// 当前轮次是否已彻底完成：4绞跑完 + 没有丝锭还处于断丝/补做中
function trRoundFinished() {
  return TR.hankIndex >= TR.totalHanks &&
    TR.spindleStatus.every(s => s === 'normal') &&
    TR.data.every(hank => hank.every(c => c.s === 'completed'));
}

function trUpdateButtons() {
  const runBtn = document.getElementById('tr-run');
  const compBtn = document.getElementById('tr-complete');
  if (!runBtn || !compBtn) return;  // 不在运行页面，跳过按钮更新
  if (TR.allRoundsDone) {
    runBtn.disabled = true; runBtn.style.opacity = '0.5'; runBtn.style.cursor = 'not-allowed'; runBtn.textContent = '全部轮次已完成';
  } else if (TR.running) {
    runBtn.disabled = true; runBtn.style.opacity = '0.6'; runBtn.style.cursor = 'not-allowed'; runBtn.textContent = '运行中…';
  } else if (TR.makeupBusy) {
    runBtn.disabled = true; runBtn.style.opacity = '0.6'; runBtn.style.cursor = 'not-allowed'; runBtn.textContent = '补做中…';
  } else if (TR.roundComplete) {
    // 本轮4绞+补做都已完成，数据已展示，等待人工确认后点击运行才进入下一轮
    runBtn.disabled = false; runBtn.style.opacity = '1'; runBtn.style.cursor = 'pointer'; runBtn.textContent = `开始第${TR.round + 1}轮`;
  } else if (TR.hankIndex >= TR.totalHanks) {
    // 4绞已跑完，但还有断丝丝锭没补做完，本轮未结束，不能进入下一轮
    runBtn.disabled = true; runBtn.style.opacity = '0.5'; runBtn.style.cursor = 'not-allowed'; runBtn.textContent = '等待补做完成';
  } else {
    runBtn.disabled = false; runBtn.style.opacity = '1'; runBtn.style.cursor = 'pointer'; runBtn.textContent = '运行';
  }
  // 完成检验：必须10轮全部完成（含补做）才能点击
  if (TR.allRoundsDone) {
    compBtn.disabled = false; compBtn.style.opacity = '1'; compBtn.style.cursor = 'pointer';
  } else {
    compBtn.disabled = true; compBtn.style.opacity = '0.5'; compBtn.style.cursor = 'not-allowed';
  }
}

// ---- 正常流程：5个丝锭同步绕圈，逐绞推进 ----
function trRun() {
  if (TR.running || TR.makeupBusy || TR.allRoundsDone) return;

  if (TR.roundComplete) {
    // 上一轮的数据已经展示给用户看过了，本次点击"运行"才真正进入下一轮并开始绕圈
    const finishedRound = TR.round;
    // ★ 保存本轮数据快照，供完成检验时生成报表
    TR.allRoundsData.push(JSON.parse(JSON.stringify(TR.data)));
    TR.round += 1;
    TR.roundComplete = false;
    trResetRoundData();
    trRenderTable();
    trUpdateRoundLabel();
    showToast(`已确认第${finishedRound}轮数据，开始第${TR.round}轮`, 'success');
  } else if (TR.hankIndex >= TR.totalHanks) {
    // 本轮4绞已跑完，但还有断丝丝锭没补做完，不能往前走
    showToast('本轮还有丝锭未补做完成，无法开始下一轮', 'error');
    return;
  }

  TR.running = true;
  trUpdateButtons();
  trRunHank(TR.hankIndex);
}

function trRunHank(hi) {
  // 同绞开始前：读取初始重量（链式递减），已断丝的丝锭本绞跳过
  for (let i = 0; i < TR.spindleCount; i++) {
    if (TR.spindleStatus[i] === 'broken') {
      TR.data[hi][i] = { d: null, l: 0, s: 'pending', iw: null, fw: null };
    } else {
      // ★ 链式重量：上一绞的 fw 作为本绞的 iw，实现逐步递减
      const iw = trGetChainWeight(hi, i);
      TR.data[hi][i] = { d: null, l: 0, s: 'running', iw, fw: null };
    }
  }
  trRenderTable();
  trSyncRunDetails();  // ★ 同步新绞开始状态

  let loop = 0;
  const breaksThisHank = (TR_BREAK_SCRIPT[TR.round] || {})[hi] || {};
  const timer = setInterval(() => {
    loop = Math.min(100, loop + 5);
    for (let i = 0; i < TR.spindleCount; i++) {
      const cell = TR.data[hi][i];
      if (cell.s !== 'running') continue; // 已断丝/未参与本绞的丝锭不再推进（保持圈数同步只针对仍在转的丝锭）

      if (breaksThisHank[i] !== undefined && loop >= breaksThisHank[i]) {
        // 断丝：停止计圈，保留初始重量供补做时使用
        cell.l = breaksThisHank[i];
        cell.s = 'broken';
        cell.d = null;
        cell.fw = null;  // 未完成，无最终重量
        TR.spindleStatus[i] = 'broken';
        TR.breakInfo[i] = { hank: hi, loop: breaksThisHank[i] };
        continue;
      }
      cell.l = loop;
      if (loop >= 100) {
        // 本绞完成：生成纤度，从纤度反推重量差，计算最终重量
        const d = trGenDensity();
        const wd = trDensityToWeightDiff(d);
        cell.s = 'completed';
        cell.d = d;
        cell.fw = +(cell.iw - wd).toFixed(3);
        TR.densityLog.push(cell.d);
      }
    }
    trRenderTable();

    const hankSettled = TR.data[hi].every(c => c.s !== 'running');
    if (hankSettled) {
      clearInterval(timer);
      TR.timers = TR.timers.filter(t => t !== timer);
      TR.hankIndex = hi + 1;
      trSyncRunDetails();  // ★ 绞完成后同步
      if (TR.hankIndex < TR.totalHanks) {
        trRunHank(TR.hankIndex); // 进入下一绞（断丝丝锭继续旁观，正常丝锭继续同步推进）
      } else {
        TR.running = false;
        trUpdateButtons();
        trCheckRoundDone();
      }
    }
  }, 60);
  TR.timers.push(timer);
}

// ---- 异常流程：断丝后的补做 ----
function trMakeup(spindleNo) {
  const i = spindleNo - 1;
  if (TR.spindleStatus[i] !== 'broken') return;
  if (TR.makeupBusy) { showToast('补做过程不可中断，请等待当前丝锭补做完成', 'error'); return; }
  if (TR.running) { showToast('请等待本绞正常绕丝结束后再补做', 'error'); return; }

  TR.spindleStatus[i] = 'makeup';
  TR.makeupBusy = true;
  trRenderTable();
  trUpdateButtons();
  showToast(`已将补做指令下发，正在等待丝锭${spindleNo}接丝稳定…`, 'success');

  // 补做间隔：等待2秒（丝稳定）
  const waitTimer = setTimeout(() => trMakeupContinue(i), 2000);
  TR.timers.push(waitTimer);
}

function trMakeupContinue(i) {
  const info = TR.breakInfo[i];
  if (!info) { TR.makeupBusy = false; return; }
  const hi = info.hank;
  let loop = info.loop;
  // 接丝（把断处连接起来），从断丝圈数继续，只更新该丝锭的圈数
  TR.data[hi][i].s = 'running';
  trRenderTable();

  const attempt = TR.makeupAttempts[i] || 0;
  const willRebreakAgain = !!((TR_MAKEUP_REBREAK[TR.round] || {})[i] && attempt === 0);
  const rebreakAt = willRebreakAgain ? loop + Math.ceil((100 - loop) / 2) : null;

  const timer = setInterval(() => {
    loop = Math.min(100, loop + 5);

    if (willRebreakAgain && loop >= rebreakAt) {
      // 补做过程中再次断丝（5.1节场景）：回到断丝状态，等待用户再次点击补做
      TR.data[hi][i].l = rebreakAt;
      TR.data[hi][i].s = 'broken';
      TR.data[hi][i].d = null;
      TR.data[hi][i].fw = null;
      TR.breakInfo[i] = { hank: hi, loop: rebreakAt };
      TR.spindleStatus[i] = 'broken';
      TR.makeupAttempts[i] = attempt + 1;
      TR.makeupBusy = false;
      clearInterval(timer);
      TR.timers = TR.timers.filter(t => t !== timer);
      trRenderTable();
      trUpdateButtons();
      trSyncRunDetails();  // ★ 再次断丝状态同步
      showToast(`丝锭${i + 1}补做中再次断丝，请重新接丝后点击补做`, 'error');
      return;
    }

    TR.data[hi][i].l = loop;
    if (loop >= 100) {
      // 补做绞完成：基于断丝前保留的初始重量 + 本次读取的最终重量计算纤度
      const d = trGenDensity();
      const wd = trDensityToWeightDiff(d);
      TR.data[hi][i].s = 'completed';
      TR.data[hi][i].d = d;
      TR.data[hi][i].fw = +(TR.data[hi][i].iw - wd).toFixed(3);
      TR.densityLog.push(TR.data[hi][i].d);
      clearInterval(timer);
      TR.timers = TR.timers.filter(t => t !== timer);
      TR.makeupAttempts[i] = attempt + 1;
      trRenderTable();
      trSyncRunDetails();  // ★ 补做绞完成同步
      trMakeupRemainingHanks(i, hi + 1); // 继续补做该丝锭后续未做的绞
    } else {
      trRenderTable();
    }
  }, 60);
  TR.timers.push(timer);
}

function trMakeupRemainingHanks(i, hi) {
  if (hi >= TR.totalHanks) {
    // 该丝锭本轮全部4绞补做完成
    TR.spindleStatus[i] = 'normal';
    TR.makeupBusy = false;
    trRenderTable();
    trUpdateButtons();
    trSyncRunDetails();  // ★ 补做全部完成同步
    showToast(`丝锭${i + 1}补做完成`, 'success');
    trCheckRoundDone();
    return;
  }
  // ★ 补做后续绞：链式重量（从上一绞 fw 或断点 iw 递减）
  const iw = trGetChainWeight(hi, i);
  TR.data[hi][i] = { d: null, l: 0, s: 'running', iw, fw: null };
  trRenderTable();
  trSyncRunDetails();  // ★ 补做后续绞开始同步
  let loop = 0;
  const timer = setInterval(() => {
    loop = Math.min(100, loop + 5);
    TR.data[hi][i].l = loop;
    if (loop >= 100) {
      const d = trGenDensity();
      const wd = trDensityToWeightDiff(d);
      TR.data[hi][i].s = 'completed';
      TR.data[hi][i].d = d;
      TR.data[hi][i].fw = +(iw - wd).toFixed(3);
      TR.densityLog.push(TR.data[hi][i].d);
      clearInterval(timer);
      TR.timers = TR.timers.filter(t => t !== timer);
      trRenderTable();
      trSyncRunDetails();  // ★ 补做后续绞完成同步
      trMakeupRemainingHanks(i, hi + 1);
    } else {
      trRenderTable();
    }
  }, 60);
  TR.timers.push(timer);
}

// 检查本轮是否已彻底完成（4绞 + 所有补做都做完）。
// 完成后不自动跳下一轮——把数据留在屏幕上给人工查看确认，等用户再点一次"运行"才真正进入下一轮。
function trCheckRoundDone() {
  if (!trRoundFinished()) return; // 还有断丝丝锭没补做完，停在原地等待用户点"补做"

  if (TR.round >= TR.totalRounds) {
    TR.allRoundsDone = true;
    trUpdateButtons();
    showToast('全部10轮已完成，可点击"完成检验"', 'success');
  } else {
    TR.roundComplete = true;
    trUpdateButtons();
    showToast(`第${TR.round}轮已完成，数据已生成，确认无误后点击"运行"开始第${TR.round + 1}轮`, 'success');
  }
}

function trReset() {
  if (TR.makeupBusy) { showToast('补做过程不可中断，如需停止请使用"放弃检验"', 'error'); return; }
  if (!confirm('确定要复位单片机吗？整个检验进度（含已完成轮次）将被清空，回到第1轮。')) return;
  trResetState();
  trRenderTable();
  trUpdateButtons();
  trUpdateRoundLabel();
  showToast('单片机已复位，已回到第1轮', 'success');
}

function trComplete() {
  if (!TR.allRoundsDone) {
    showToast('10轮检验尚未全部完成，暂不能完成检验', 'error');
    return;
  }
  if (!confirm('确定完成检验吗？')) return;

  trClearTimers();
  const task = TR.task;
  if (!task) { window.Router.navigate('inspector_dashboard'); return; }

  // ★ 保存最后一轮的数据快照（前9轮已在 trRun 中保存）
  if (TR.data.some(hank => hank.some(c => c.s === 'completed'))) {
    TR.allRoundsData.push(JSON.parse(JSON.stringify(TR.data)));
  }

  const loopCount = trGetLoopCount();

  // ★ 按绞分组计算 groups：组1 = 所有轮次的第1绞，组2 = 第2绞...
  const groups = [];
  for (let hi = 0; hi < TR.totalHanks; hi++) {
    let totalWeight = 0;   // Σ(iw - fw)
    let sumDensity = 0;    // Σ(独立计算的 d 值)

    for (const roundData of TR.allRoundsData) {
      const hank = roundData[hi];
      if (!hank) continue;
      for (const cell of hank) {
        if (cell.s === 'completed' && cell.iw !== null && cell.fw !== null) {
          const wd = cell.iw - cell.fw;
          totalWeight += wd;
          sumDensity += (cell.d || 0);
        }
      }
    }

    totalWeight = +totalWeight.toFixed(3);
    const totalDensity = +((totalWeight * 9000) / loopCount).toFixed(2);
    sumDensity = +sumDensity.toFixed(2);
    const diff = +(totalDensity - sumDensity).toFixed(2);

    groups.push({
      groupNo: hi + 1,
      totalWeight: +totalWeight.toFixed(2),
      totalDensity,
      sumDensity,
      diff
    });
  }

  // ★ 收集所有纤度值用于统计计算
  const allDensities = [];
  for (const roundData of TR.allRoundsData) {
    for (const hank of roundData) {
      for (const cell of hank) {
        if (cell.s === 'completed' && cell.d !== null) {
          allDensities.push(cell.d);
        }
      }
    }
  }

  const avgDensity = allDensities.length
    ? +(allDensities.reduce((a, b) => a + b, 0) / allDensities.length).toFixed(2)
    : (task.nominalDensity || 20);

  // 标准差（纤度偏差）
  const mean = avgDensity;
  const variance = allDensities.length
    ? allDensities.reduce((s, d) => s + (d - mean) ** 2, 0) / allDensities.length
    : 0;
  const densityDeviation = +Math.sqrt(variance).toFixed(2);

  // 最大偏差
  const maxDeviation = allDensities.length
    ? +Math.max(...allDensities.map(d => Math.abs(d - mean))).toFixed(2)
    : 0;

  const totalDensitySum = groups.reduce((s, g) => s + g.totalDensity, 0);

  // 样丝干重估算（公定回潮率 ~11%）
  const totalWeightAll = groups.reduce((s, g) => s + g.totalWeight, 0);
  const dryWeight = +(totalWeightAll * 0.89).toFixed(2);

  task.status = '待提交审核';
  task.progress = '检验完成，待提交审核';
  task.avgDensity = avgDensity;
  task.groups = groups;
  task.statistics = {
    totalDensity: +totalDensitySum.toFixed(2),
    avgDensity,
    densityDeviation,
    maxDeviation,
    dryWeight,
    avgConditionedDensity: avgDensity
  };

  // ★ 保存运行明细数据，供数据查询页面使用
  task.runDetails = TR.allRoundsData.map((roundData, ri) => ({
    round: ri + 1,
    hanks: roundData.map((hank) =>
      hank.map(cell => ({
        iw: cell.iw,
        fw: cell.fw,
        d: cell.d,
        l: cell.l,
        s: cell.s
      }))
    )
  }));

  alert('检验完成，已生成报告，请在检验需求中提交审核');
  window.Router.navigate('inspector_dashboard');
}

function trAbandon() {
  if (!confirm('确定要放弃检验吗？已测试的数据将丢失。')) return;
  // 补做不允许被中断，但允许放弃整批检验——立即停止所有计时器
  trClearTimers();
  const task = TR.task;
  if (task) {
    // ★ 按 PRD 5.2.1 状态机：放弃检验后任务复位回"待检验"，而不是产生新的持久状态，
    //   并打上 everAbandoned 标记，仅用于界面分组展示"曾放弃"标签
    task.status = '待检验';
    task.everAbandoned = true;
    task.abandonReason = '检验员主动放弃检验';
    delete task.progress;
    // 当次运行数据作废，不保留
    delete task.runDetails;
  }
  alert('检验已放弃，任务已复位为"待检验"，可重新开始');
  window.Router.navigate('inspector_dashboard');
}

window.trRun = trRun;
window.trMakeup = trMakeup;
window.trReset = trReset;
window.trComplete = trComplete;
window.trAbandon = trAbandon;
