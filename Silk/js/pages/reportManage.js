
function renderReportManage() {
  const inspectors = AppState.users.filter(u => u.role === 'inspector');
  const isInspector = AppState.currentUser && AppState.currentUser.role === 'inspector';
  return `
      <div class="main" style="display:flex;flex-direction:column;padding:16px;">
        <div class="filter-bar">
          <div class="filter-item"><label>开始日期</label><input type="date" id="rm-start" value="2024-06-01"></div>
          <div class="filter-item"><label>结束日期</label><input type="date" id="rm-end" value="2024-06-07"></div>
          <div class="filter-item"><label>任务编号</label><input type="text" id="rm-taskNo" placeholder="输入编号"></div>
          ${isInspector ? '' : `
          <div class="filter-item"><label>检验员</label>
            <select id="rm-inspector">
              <option value="">全部</option>
              ${inspectors.map(i => `<option value="${i.realName}">${i.realName}</option>`).join('')}
            </select>
          </div>`}
          <div class="filter-item"><label>样品名称</label><input type="text" id="rm-sample" placeholder="输入名称"></div>
          <div class="filter-actions">
            <button class="btn btn-primary" onclick="rmFilter()">查询</button>
            <button class="btn btn-outline" onclick="rmReset()">重置</button>
          </div>
        </div>
        <div class="table-panel">
          <div class="table-header">
            <span class="table-title">可打印报表</span>
            <span class="table-count" id="rm-count">共 0 份</span>
          </div>
          <div class="table-wrapper">
            <table class="data-table">
              <thead><tr>
                <th>任务编号</th><th>检验编号</th><th>样品名称</th><th>检验员</th>
                <th>检验日期</th><th>平均纤度</th><th>操作</th>
              </tr></thead>
              <tbody id="rm-body"></tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="modal-overlay" id="rm-modal">
        <div class="modal" style="width:900px;">
          <div class="modal-header">
            <span class="modal-title">报表预览</span>
            <div class="modal-toolbar">
              <button class="btn btn-primary" onclick="window.print()">打印</button>
            </div>
            <button class="modal-close" onclick="document.getElementById('rm-modal').classList.remove('show')">✕</button>
          </div>
          <div class="modal-body" id="rm-modal-body"></div>
        </div>
      </div>`;
}

renderReportManage.afterRender = function() {
  rmFilter();
  document.getElementById('rm-modal').addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('show');
  });
};

function rmReports() {
  // ★ reportDeleted 仅代表"报表本身被移除"，检验数据依然保留在 AppState.tasks 中供数据查询追溯
  return AppState.tasks.filter(t => t.status === '已完成' && t.groups && !t.reportDeleted);
}

function rmFilter() {
  const start = document.getElementById('rm-start').value;
  const end = document.getElementById('rm-end').value;
  const taskNo = document.getElementById('rm-taskNo').value;
  const sample = document.getElementById('rm-sample').value;
  const isInspector = AppState.currentUser && AppState.currentUser.role === 'inspector';
  const inspector = isInspector ? AppState.currentUser.realName : (document.getElementById('rm-inspector')?.value || '');

  let data = rmReports();
  if (isInspector) data = data.filter(r => r.inspector === AppState.currentUser.realName);
  if (start) data = data.filter(r => r.date >= start);
  if (end) data = data.filter(r => r.date <= end);
  if (taskNo) data = data.filter(r => r.taskNo.includes(taskNo));
  if (inspector) data = data.filter(r => r.inspector === inspector);
  if (sample) data = data.filter(r => r.sampleName.includes(sample));

  document.getElementById('rm-count').textContent = `共 ${data.length} 份`;
  const isAdmin = AppState.currentUser && AppState.currentUser.role === 'admin';
  document.getElementById('rm-body').innerHTML = data.map(r => {
    return `
      <tr>
        <td class="mono">${r.taskNo}</td>
        <td class="mono">${r.testNo}</td>
        <td>${r.sampleName}</td>
        <td>${r.inspector}</td>
        <td>${r.date}</td>
        <td>${r.avgDensity} den</td>
        <td>
          <div class="btn-group">
            <button class="btn-sm btn-view" onclick="rmView('${r.taskNo}')">查看</button>
            <button class="btn-sm btn-print" onclick="rmPrint('${r.taskNo}')">打印</button>
            ${isAdmin ? `<button class="btn-sm btn-del" onclick="rmDelete('${r.taskNo}')">删除</button>` : ''}
          </div>
        </td>
      </tr>`;
  }).join('') || '<tr><td colspan="7" style="padding:40px;color:var(--c-ink-faint);">暂无报表</td></tr>';
}

function rmReset() {
  document.getElementById('rm-start').value = '2024-06-01';
  document.getElementById('rm-end').value = '2024-06-07';
  document.getElementById('rm-taskNo').value = '';
  const rmInspector = document.getElementById('rm-inspector');
  if (rmInspector) rmInspector.value = '';
  document.getElementById('rm-sample').value = '';
  rmFilter();
}

function rmView(taskNo) {
  const task = AppState.tasks.find(r => r.taskNo === taskNo);
  if (!task) return;
  // ★ 防御性校验：检验员不允许查看/打印非本人的报表
  const u = AppState.currentUser;
  if (u && u.role === 'inspector' && task.inspector !== u.realName) {
    showToast('无权查看该报表', 'error');
    return;
  }
  document.getElementById('rm-modal-body').innerHTML = reportHTML(task);
  document.getElementById('rm-modal').classList.add('show');
}

function rmPrint(taskNo) {
  rmView(taskNo);
  setTimeout(() => window.print(), 400);
}

function rmDelete(taskNo) {
  // ★ 删除报表为管理员专属操作
  if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
    showToast('无权执行该操作', 'error');
    return;
  }
  if (!confirm(`确定要删除报表 ${taskNo} 吗？`)) return;
  const task = AppState.tasks.find(r => r.taskNo === taskNo);
  // ★ 只标记"报表已删除"，不删除任务本身及其检验明细数据，
  //   保证数据查询模块仍可追溯该次检验的完整记录（对应 PRD 北极星指标：100% 检验数据可追溯）
  if (task) task.reportDeleted = true;
  rmFilter();
  showToast('删除成功');
}


window.rmFilter = rmFilter;
window.rmReset = rmReset;
window.rmView = rmView;
window.rmPrint = rmPrint;
window.rmDelete = rmDelete;
