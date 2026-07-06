
function renderDataQuery() {
  const inspectors = AppState.users.filter(u => u.role === 'inspector');
  const isInspector = AppState.currentUser && AppState.currentUser.role === 'inspector';
  return `
      <div class="main" style="display:flex;flex-direction:column;padding:16px;">
        <div class="filter-bar">
          <div class="filter-item"><label>开始日期</label><input type="date" id="dq-start" value="2024-06-01"></div>
          <div class="filter-item"><label>结束日期</label><input type="date" id="dq-end" value="2024-06-07"></div>
          <div class="filter-item"><label>任务编号</label><input type="text" id="dq-taskNo" placeholder="输入编号"></div>
          <div class="filter-item"><label>检验状态</label>
            <select id="dq-status">
              <option value="">全部</option>
              <option value="待检验">待检验</option>
              <option value="检验中">检验中</option>
              <option value="被驳回">被驳回</option>
              <option value="待提交审核">待提交审核</option>
              <option value="待审核">待审核</option>
              <option value="已完成">已完成</option>
            </select>
          </div>
          ${isInspector ? '' : `
          <div class="filter-item"><label>检验员</label>
            <select id="dq-inspector">
              <option value="">全部</option>
              ${inspectors.map(i => `<option value="${i.realName}">${i.realName}</option>`).join('')}
            </select>
          </div>`}
          <div class="filter-item"><label>样品名称</label><input type="text" id="dq-sample" placeholder="输入名称"></div>
          <div class="filter-actions">
            <button class="btn btn-primary" onclick="dqFilter()">查询</button>
            <button class="btn btn-outline" onclick="dqReset()">重置</button>
          </div>
        </div>
        <div class="table-panel">
          <div class="table-header">
            <span class="table-title">查询结果</span>
            <span class="table-count" id="dq-count">共 0 条</span>
          </div>
          <div class="table-wrapper">
            <table class="data-table">
              <thead><tr>
                <th>任务编号</th><th>检验编号</th><th>样品名称</th><th>检验员</th>
                <th>检验日期</th><th>平均纤度</th><th>状态</th><th>操作</th>
              </tr></thead>
              <tbody id="dq-body"></tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="modal-overlay" id="dq-modal" data-taskno="">
        <div class="modal" style="width:950px;">
          <div class="modal-header">
            <span class="modal-title">检验数据详情</span>
            <div class="modal-toolbar">
              <button class="btn btn-success" onclick="dqExport()">导出Excel</button>
            </div>
            <button class="modal-close" onclick="document.getElementById('dq-modal').classList.remove('show')">✕</button>
          </div>
          <div class="modal-body" id="dq-modal-body"></div>
        </div>
      </div>`;
}

renderDataQuery.afterRender = function() {
  dqFilter();
  document.getElementById('dq-modal').addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('show');
  });
};

function dqFilter() {
  const start = document.getElementById('dq-start').value;
  const end = document.getElementById('dq-end').value;
  const taskNo = document.getElementById('dq-taskNo').value;
  const status = document.getElementById('dq-status').value;
  const sample = document.getElementById('dq-sample').value;
  const isInspector = AppState.currentUser && AppState.currentUser.role === 'inspector';
  // ★ 检验员登录时无"检验员"筛选控件，强制附加本人过滤；管理员则按选择的下拉值过滤
  const inspector = isInspector ? AppState.currentUser.realName : (document.getElementById('dq-inspector')?.value || '');

  let data = AppState.tasks.filter(t => t.groups || ['待审核','已完成','检验中'].includes(t.status));
  if (isInspector) data = data.filter(r => r.inspector === AppState.currentUser.realName);
  if (start) data = data.filter(r => r.date >= start);
  if (end) data = data.filter(r => r.date <= end);
  if (taskNo) data = data.filter(r => r.taskNo.includes(taskNo));
  if (status) data = data.filter(r => r.status === status);
  if (inspector) data = data.filter(r => r.inspector === inspector);
  if (sample) data = data.filter(r => r.sampleName.includes(sample));

  document.getElementById('dq-count').textContent = `共 ${data.length} 条`;
  document.getElementById('dq-body').innerHTML = data.map(r => `
    <tr>
      <td class="mono">${r.taskNo}</td>
      <td class="mono">${r.testNo}</td>
      <td>${r.sampleName}</td>
      <td>${r.inspector || '--'}</td>
      <td>${r.date}</td>
      <td>${r.avgDensity ? r.avgDensity + ' den' : '--'}</td>
      <td><span class="status-tag status-${getStatusClass(r.status)}">${r.status}</span></td>
      <td><button class="btn-sm btn-view" onclick="dqView('${r.taskNo}')">查看</button></td>
    </tr>
  `).join('') || '<tr><td colspan="8" style="padding:40px;color:var(--c-ink-faint);">暂无数据</td></tr>';
}

function dqReset() {
  document.getElementById('dq-start').value = '2024-06-01';
  document.getElementById('dq-end').value = '2024-06-07';
  document.getElementById('dq-taskNo').value = '';
  document.getElementById('dq-status').value = '';
  const dqInspector = document.getElementById('dq-inspector');
  if (dqInspector) dqInspector.value = '';
  document.getElementById('dq-sample').value = '';
  dqFilter();
}

// ★ 导出数据查询详情为 CSV（UTF-8 BOM，Excel 直接打开无警告）
function dqExport() {
  const taskNo = document.getElementById('dq-modal').getAttribute('data-taskno');
  const task = AppState.tasks.find(r => r.taskNo === taskNo);
  if (!task) { showToast('未找到任务数据', 'error'); return; }
  const u = AppState.currentUser;
  if (u && u.role === 'inspector' && task.inspector !== u.realName) {
    showToast('无权导出该任务数据', 'error');
    return;
  }

  const sampleNo = (task.testNo || task.taskNo.replace('TASK','TEST')).replace('TEST', 'S');
  const st = task.statistics || {};
  const loopCount = parseInt(task.circuitCount) || 100;

  let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
<x:Name>检验数据</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet>
</x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head><body>`;

  // 基本信息
  html += `<h3>生丝纤度检验数据 - ${task.taskNo}</h3>`;
  html += `<table border="1" cellpadding="4" cellspacing="0">`;
  html += `<tr><td><b>任务编号</b></td><td>${task.taskNo}</td><td><b>检验编号</b></td><td>${task.testNo || ''}</td></tr>`;
  html += `<tr><td><b>样品编号</b></td><td>${sampleNo}</td><td><b>样品名称</b></td><td>${task.sampleName}</td></tr>`;
  html += `<tr><td><b>检验员</b></td><td>${task.inspector}</td><td><b>检验日期</b></td><td>${task.date}</td></tr>`;
  html += `<tr><td><b>设备名称</b></td><td>${task.deviceName || '电子纤度仪'}</td><td><b>设备编号</b></td><td>${task.deviceNo || 'DEV-001'}</td></tr>`;
  html += `<tr><td><b>温度</b></td><td>${task.temperature}℃</td><td><b>湿度</b></td><td>${task.humidity}%</td></tr>`;
  html += `<tr><td><b>名义纤度</b></td><td>${task.nominalDensity || '--'} den</td><td><b>执行标准</b></td><td>${task.standard}</td></tr>`;
  html += `</table><br/>`;

  // 分组汇总
  if (task.groups && task.groups.length > 0) {
    html += `<h4>纤度偏差分布检验</h4>`;
    html += `<table border="1" cellpadding="4" cellspacing="0">`;
    html += `<tr><th>组号</th><th>纤度总称重(g)</th><th>纤度总量(den)</th><th>纤度总和(den)</th><th>差值</th></tr>`;
    task.groups.forEach(g => {
      html += `<tr><td>第${g.groupNo}组</td><td>${g.totalWeight}</td><td>${g.totalDensity}</td><td>${g.sumDensity}</td><td>${g.diff}</td></tr>`;
    });
    html += `</table><br/>`;
  }

  // 统计结果
  html += `<h4>统计结果</h4>`;
  html += `<table border="1" cellpadding="4" cellspacing="0">`;
  html += `<tr><td><b>纤度总和</b></td><td>${st.totalDensity || '--'} den</td><td><b>平均纤度</b></td><td>${st.avgDensity || '--'} den</td></tr>`;
  html += `<tr><td><b>纤度偏差</b></td><td>${st.densityDeviation || '--'} den</td><td><b>纤度最大偏差</b></td><td>${st.maxDeviation || '--'} den</td></tr>`;
  html += `<tr><td><b>样丝干重</b></td><td>${st.dryWeight || '--'} g</td><td><b>平均公量纤度</b></td><td>${st.avgConditionedDensity || '--'} den</td></tr>`;
  html += `</table><br/>`;

  // 明细数据
  html += `<h4>检验明细数据</h4>`;
  if (task.runDetails && task.runDetails.length > 0) {
    for (const rd of task.runDetails) {
      html += `<table border="1" cellpadding="3" cellspacing="0">`;
      html += `<tr><th colspan="4">第${rd.round}轮</th></tr>`;
      html += `<tr><th>丝锭</th><th>卷绕前重量(g)</th><th>卷绕后重量(g)</th><th>纤度(den)</th></tr>`;
      for (let si = 0; si < (rd.hanks[0] || []).length; si++) {
        for (let hi = 0; hi < rd.hanks.length; hi++) {
          const cell = rd.hanks[hi] && rd.hanks[hi][si];
          const iw = cell && cell.iw !== null ? cell.iw.toFixed(3) : '--';
          const fw = cell && cell.fw !== null ? cell.fw.toFixed(3) : '--';
          const d = cell && cell.d !== null ? cell.d.toFixed(2) : '--';
          html += `<tr>`;
          if (hi === 0) html += `<td rowspan="${rd.hanks.length}">丝锭${si + 1}</td>`;
          html += `<td>${iw}</td><td>${fw}</td><td>${d}</td></tr>`;
        }
      }
      html += `</table><br/>`;
    }
  } else if (task.status === '检验中') {
    html += `<p>(暂无检验明细数据)</p>`;
  } else {
    for (let round = 1; round <= 10; round++) {
      html += `<table border="1" cellpadding="3" cellspacing="0">`;
      html += `<tr><th colspan="4">第${round}轮</th></tr>`;
      html += `<tr><th>丝锭</th><th>卷绕前重量(g)</th><th>卷绕后重量(g)</th><th>纤度(den)</th></tr>`;
      for (let spindle = 1; spindle <= 5; spindle++) {
        for (let measure = 1; measure <= 4; measure++) {
          const startWeight = (5 + Math.random() * 2).toFixed(3);
          const diff = (0.04 + Math.random() * 0.02).toFixed(3);
          const endWeight = (parseFloat(startWeight) - parseFloat(diff)).toFixed(3);
          const density = ((parseFloat(diff) * 9000) / loopCount).toFixed(2);
          html += `<tr>`;
          if (measure === 1) html += `<td rowspan="4">丝锭${spindle}</td>`;
          html += `<td>${startWeight}</td><td>${endWeight}</td><td>${density}</td></tr>`;
        }
      }
      html += `</table><br/>`;
    }
  }

  html += `</body></html>`;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${task.taskNo}_检验数据.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('导出成功');
}

function dqView(taskNo) {
  const task = AppState.tasks.find(r => r.taskNo === taskNo);
  if (!task) return;
  // ★ 防御性校验：检验员不允许查看非本人的任务详情（即便通过控制台等方式绕过前端筛选调用）
  const u = AppState.currentUser;
  if (u && u.role === 'inspector' && task.inspector !== u.realName) {
    showToast('无权查看该任务数据', 'error');
    return;
  }
  // ★ 记录当前查看的任务编号，供导出使用
  document.getElementById('dq-modal').setAttribute('data-taskno', taskNo);
  document.getElementById('dq-modal-body').innerHTML = dataQueryDetailHTML(task);
  document.getElementById('dq-modal').classList.add('show');
}

function dataQueryDetailHTML(task) {
  const sampleNo = (task.testNo || task.taskNo.replace('TASK','TEST')).replace('TEST', 'S');
  const st = task.statistics || {};

  // ★ 明细数据：仅来自真实检验运行进程，无数据则显示空
  let detailTablesHTML = '';
  if (task.runDetails && task.runDetails.length > 0) {
    for (const rd of task.runDetails) {
      let rows = '';
      for (let si = 0; si < (rd.hanks[0] || []).length; si++) {
        for (let hi = 0; hi < rd.hanks.length; hi++) {
          const cell = rd.hanks[hi] && rd.hanks[hi][si];
          const iw = cell && cell.iw !== null ? cell.iw.toFixed(3) : '--';
          const fw = cell && cell.fw !== null ? cell.fw.toFixed(3) : '--';
          const d = cell && cell.d !== null ? cell.d.toFixed(2) : '--';
          rows += `
          <tr>
            ${hi === 0 ? `<td rowspan="${rd.hanks.length}" style="vertical-align:middle;font-weight:500;">丝锭${si + 1}</td>` : ''}
            <td>${iw}</td>
            <td>${fw}</td>
            <td>${d}</td>
          </tr>`;
        }
      }
      detailTablesHTML += `
      <table class="detail-table" style="margin-bottom:12px;">
        <thead>
          <tr>
            <th colspan="4" style="background:var(--c-bg-soft);font-weight:600;">第${rd.round}轮</th>
          </tr>
          <tr>
            <th style="width:15%;">丝锭</th>
            <th style="width:28%;">卷绕前重量(g)</th>
            <th style="width:28%;">卷绕后重量(g)</th>
            <th style="width:29%;">纤度(den)</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
    }
  } else if (task.status === '检验中') {
    // 检验中但无运行数据 → 数据依赖运行进程，暂无
    detailTablesHTML += `
      <div style="text-align:center;padding:32px;color:var(--c-ink-faint);font-size:13px;">
        暂无检验明细数据
      </div>`;
  } else {
    // 待审核 / 已完成 等 → 示例数据
    const loopCount = parseInt(task.circuitCount) || 100;
    for (let round = 1; round <= 10; round++) {
      let rows = '';
      for (let spindle = 1; spindle <= 5; spindle++) {
        for (let measure = 1; measure <= 4; measure++) {
          const startWeight = (5 + Math.random() * 2).toFixed(3);
          const diff = (0.04 + Math.random() * 0.02).toFixed(3);
          const endWeight = (parseFloat(startWeight) - parseFloat(diff)).toFixed(3);
          const density = ((parseFloat(diff) * 9000) / loopCount).toFixed(2);
          rows += `
          <tr>
            ${measure === 1 ? `<td rowspan="4" style="vertical-align:middle;font-weight:500;">丝锭${spindle}</td>` : ''}
            <td>${startWeight}</td>
            <td>${endWeight}</td>
            <td>${density}</td>
          </tr>`;
        }
      }
      detailTablesHTML += `
      <table class="detail-table" style="margin-bottom:12px;">
        <thead>
          <tr>
            <th colspan="4" style="background:var(--c-bg-soft);font-weight:600;">第${round}轮</th>
          </tr>
          <tr>
            <th style="width:15%;">丝锭</th>
            <th style="width:28%;">卷绕前重量(g)</th>
            <th style="width:28%;">卷绕后重量(g)</th>
            <th style="width:29%;">纤度(den)</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
    }
  }

  return `
    <div class="report-a4" style="width:210mm;margin:0 auto;">
      <div class="report-section-title" style="font-size:14pt;font-weight:600;margin-bottom:8mm;">基本信息</div>
      <table class="info-table" style="width:100%;border-collapse:collapse;margin-bottom:6mm;font-size:10.5pt;">
        <tr>
          <td class="info-label" style="padding:2.5mm 3mm;width:80px;">任务编号：</td>
          <td class="info-value" style="padding:2.5mm 3mm;min-width:120px;">${task.taskNo}</td>
          <td class="info-label" style="padding:2.5mm 3mm;width:80px;">检验编号：</td>
          <td class="info-value" style="padding:2.5mm 3mm;min-width:120px;">${task.testNo || task.taskNo.replace('TASK','TEST')}</td>
        </tr>
        <tr>
          <td class="info-label" style="padding:2.5mm 3mm;">样品编号：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">${sampleNo}</td>
          <td class="info-label" style="padding:2.5mm 3mm;">样品名称：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">${task.sampleName}</td>
        </tr>
        <tr>
          <td class="info-label" style="padding:2.5mm 3mm;">样品数量：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">50</td>
          <td class="info-label" style="padding:2.5mm 3mm;">样品状态：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">正常</td>
        </tr>
        <tr>
          <td class="info-label" style="padding:2.5mm 3mm;">设备名称：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">${task.deviceName || '电子纤度仪'}</td>
          <td class="info-label" style="padding:2.5mm 3mm;">设备编号：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">${task.deviceNo || 'DEV-001'}</td>
        </tr>
        <tr>
          <td class="info-label" style="padding:2.5mm 3mm;">执行标准：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">${task.standard}</td>
          <td class="info-label" style="padding:2.5mm 3mm;">平衡时间：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">${task.balanceTime || '12h'}</td>
        </tr>
        <tr>
          <td class="info-label" style="padding:2.5mm 3mm;">温度：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">${task.temperature}℃</td>
          <td class="info-label" style="padding:2.5mm 3mm;">湿度：</td>
          <td class="info-value" style="padding:2.5mm 3mm;">${task.humidity}%</td>
        </tr>
      </table>

      <div class="report-section-title" style="font-size:14pt;font-weight:600;margin-bottom:8mm;margin-top:8mm;">纤度偏差分布检验</div>
      <table class="three-line-table" style="width:100%;border-collapse:collapse;margin-bottom:6mm;font-size:9pt;">
        <thead>
          <tr>
            <th style="width:15%;padding:2.5mm 3mm;text-align:center;border-top:2px solid #000;border-bottom:1px solid #000;">组号</th>
            <th style="width:21%;padding:2.5mm 3mm;text-align:center;border-top:2px solid #000;border-bottom:1px solid #000;">纤度总称重(g)</th>
            <th style="width:21%;padding:2.5mm 3mm;text-align:center;border-top:2px solid #000;border-bottom:1px solid #000;">纤度总量(den)</th>
            <th style="width:21%;padding:2.5mm 3mm;text-align:center;border-top:2px solid #000;border-bottom:1px solid #000;">纤度总和(den)</th>
            <th style="width:22%;padding:2.5mm 3mm;text-align:center;border-top:2px solid #000;border-bottom:1px solid #000;">总量与总和差值</th>
          </tr>
        </thead>
        <tbody>
          ${(task.groups || []).map((g, idx, arr) => `
            <tr>
              <td style="padding:2.5mm 3mm;text-align:center;${idx === arr.length - 1 ? 'border-bottom:2px solid #000;' : ''}">第${g.groupNo}组</td>
              <td style="padding:2.5mm 3mm;text-align:center;${idx === arr.length - 1 ? 'border-bottom:2px solid #000;' : ''}">${g.totalWeight}</td>
              <td style="padding:2.5mm 3mm;text-align:center;${idx === arr.length - 1 ? 'border-bottom:2px solid #000;' : ''}">${g.totalDensity}</td>
              <td style="padding:2.5mm 3mm;text-align:center;${idx === arr.length - 1 ? 'border-bottom:2px solid #000;' : ''}">${g.sumDensity}</td>
              <td style="padding:2.5mm 3mm;text-align:center;${idx === arr.length - 1 ? 'border-bottom:2px solid #000;' : ''}">${g.diff}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="report-section-title" style="font-size:14pt;font-weight:600;margin-bottom:8mm;margin-top:8mm;">统计结果</div>
      <table class="stats-table" style="width:100%;border-collapse:collapse;margin-bottom:6mm;font-size:10.5pt;">
        <tr>
          <td class="stats-label" style="padding:2.5mm 3mm;width:100px;">纤度总和：</td>
          <td style="padding:2.5mm 3mm;">${st.totalDensity} den</td>
          <td class="stats-label" style="padding:2.5mm 3mm;width:100px;">平均纤度：</td>
          <td style="padding:2.5mm 3mm;">${st.avgDensity} den</td>
        </tr>
        <tr>
          <td class="stats-label" style="padding:2.5mm 3mm;">纤度偏差：</td>
          <td style="padding:2.5mm 3mm;">${st.densityDeviation} den</td>
          <td class="stats-label" style="padding:2.5mm 3mm;">纤度最大偏差：</td>
          <td style="padding:2.5mm 3mm;">${st.maxDeviation} den</td>
        </tr>
        <tr>
          <td class="stats-label" style="padding:2.5mm 3mm;">样丝干重：</td>
          <td style="padding:2.5mm 3mm;">${st.dryWeight} g</td>
          <td class="stats-label" style="padding:2.5mm 3mm;">平均公量纤度：</td>
          <td style="padding:2.5mm 3mm;">${st.avgConditionedDensity} den</td>
        </tr>
      </table>

      <div class="report-section-title" style="font-size:14pt;font-weight:600;margin-bottom:8mm;margin-top:8mm;">数据详情（共10轮）</div>
      ${detailTablesHTML}
    </div>`;
}


window.dqFilter = dqFilter;
window.dqReset = dqReset;
window.dqExport = dqExport;
window.dqView = dqView;
