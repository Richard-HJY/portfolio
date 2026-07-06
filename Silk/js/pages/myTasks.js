
function renderMyTasks() {
  return `
      <div class="main">
        <div class="page-header"><h1 class="page-title">检验需求</h1></div>
        <div id="mt-list"></div>
      </div>
      <div class="modal-overlay" id="mt-modal">
        <div class="modal" style="width:900px;">
          <div class="modal-header">
            <span class="modal-title">检验报告</span>
            <button class="modal-close" onclick="document.getElementById('mt-modal').classList.remove('show')">✕</button>
          </div>
          <div class="modal-body" id="mt-modal-body"></div>
        </div>
      </div>`;
}

renderMyTasks.afterRender = function() {
  mtRender();
  document.getElementById('mt-modal').addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('show');
  });
};

function mtRender() {
  const me = AppState.currentUser.realName;
  const myTasks = AppState.tasks.filter(t => t.inspector === me);
  const container = document.getElementById('mt-list');

  // ★ 与 dashboard.js 保持一致：放弃检验后复位回"待检验"，不再单独成组
  const groups = [
    { status: '检验中', icon: '🔄', items: myTasks.filter(t => t.status === '检验中') },
    { status: '待检验', icon: '📋', items: myTasks.filter(t => t.status === '待检验') },
    { status: '被驳回', icon: '❌', items: myTasks.filter(t => t.status === '被驳回') },
    { status: '待提交审核', icon: '📤', items: myTasks.filter(t => t.status === '待提交审核') },
    { status: '待审核', icon: '⏳', items: myTasks.filter(t => t.status === '待审核') },
    { status: '已完成', icon: '✅', items: myTasks.filter(t => t.status === '已完成') }
  ];

  container.innerHTML = groups.map(g => `
    <div class="task-group">
      <div class="group-header">
        <span class="group-icon">${g.icon}</span>
        <span class="group-title">${g.status}</span>
        <span class="group-count">${g.items.length}</span>
      </div>
      ${g.items.length === 0 ? '<div class="empty-state">暂无任务</div>' : ''}
      ${g.items.map(t => `
        <div class="task-card">
          <div class="task-info">
            <div class="task-no">
              ${t.taskNo} - ${t.sampleName} (${t.nominalDensity}den)
              ${t.status === '待检验' && t.everAbandoned ? '<span class="tag-abandoned" style="margin-left:8px;font-size:11px;padding:2px 6px;border-radius:4px;background:var(--c-warning-soft,#fff4e5);color:var(--c-warning,#c07a1f);">曾放弃</span>' : ''}
            </div>
            <div class="task-meta">
              <span>📅 ${t.date}</span>
              ${t.avgDensity ? `<span>📊 平均纤度: ${t.avgDensity} den</span>` : ''}
              ${t.progress ? `<span>${t.progress}</span>` : ''}
              ${t.approveTime ? `<span>通过: ${t.approveTime}</span>` : ''}
            </div>
            ${t.rejectReason ? `<div class="task-reject-reason">❌ 驳回原因: ${t.rejectReason}</div>` : ''}
            ${t.status === '待检验' && t.everAbandoned && t.abandonReason ? `<div class="task-reject-reason">⏸ 上次放弃原因: ${t.abandonReason}</div>` : ''}
          </div>
          <div class="task-actions">${mtActionBtn(t)}</div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

function mtActionBtn(task) {
  switch (task.status) {
    case '检验中': return `<button class="btn btn-primary" onclick="mtViewRunning('${task.taskNo}')">查看运行</button>`;
    case '待检验': return `<button class="btn btn-primary" onclick="mtStartTest('${task.taskNo}')">开始检验</button>`;
    case '被驳回': return `<button class="btn btn-warning" onclick="mtStartTest('${task.taskNo}')">重新检验</button>`;
    case '待提交审核': return `<button class="btn btn-success" onclick="mtSubmitReview('${task.taskNo}')">提交审核</button>`;
    case '已完成': return `<button class="btn btn-outline" onclick="mtViewReport('${task.taskNo}')">查看报表</button>`;
    default: return '';
  }
}

function trHasOtherRunningTask(excludeTaskNo) {
  return AppState.tasks.find(t => t.status === '检验中' && t.taskNo !== excludeTaskNo);
}

function mtViewRunning(taskNo) { window.Router.navigate('test_running', { task: taskNo }); }
function mtStartTest(taskNo) {
  const running = trHasOtherRunningTask(taskNo);
  if (running) {
    return alert(`设备正被任务 ${running.taskNo} 占用（检验中），请等其完成或放弃后再开始新的检验`);
  }
  window.Router.navigate('task_params', { task: taskNo });
}

function mtSubmitReview(taskNo) {
  if (!confirm('确定提交审核吗？')) return;
  const task = AppState.tasks.find(t => t.taskNo === taskNo);
  if (task) task.status = '待审核';
  // 刷新列表：工作台重新导航刷新，旧 my_tasks 页面用 DOM 刷新
  if (AppState.currentPage === 'inspector_dashboard') {
    window.Router.navigate('inspector_dashboard');
  } else {
    mtRender();
  }
  showToast('已提交审核，等待管理员审核');
}

function mtViewReport(taskNo) {
  const task = AppState.tasks.find(t => t.taskNo === taskNo);
  if (!task || !task.groups) return;
  document.getElementById('mt-modal-body').innerHTML = reportHTML(task);
  document.getElementById('mt-modal').classList.add('show');
}


// ── 检验运行入口（无进行中任务时展示） ──
function renderTestEntry() {
  const me = AppState.currentUser?.realName || '';
  const myTasks = AppState.tasks.filter(t => t.inspector === me);

  // 如果已有进行中任务，直接跳转运行页（兜底保护）
  const running = myTasks.find(t => t.status === '检验中');
  if (running) {
    setTimeout(() => window.Router.navigate('test_running', { task: running.taskNo }), 0);
    return '<div class="main"><div class="empty-state">正在跳转到检验运行…</div></div>';
  }

  // 可开始检验的任务（待检验含"曾放弃"复位的任务、以及被驳回任务）
  const available = myTasks.filter(t => ['待检验','被驳回'].includes(t.status));

  return `
    <div class="main">
      <div class="page-header"><h1 class="page-title">检验运行</h1></div>
      ${available.length === 0 ? `
        <div class="empty-state" style="padding:60px 20px;">
          <div style="font-size:48px;margin-bottom:16px;">📋</div>
          <div style="font-size:15px;color:var(--c-ink-soft);margin-bottom:8px;">暂无待检验任务</div>
          <div style="font-size:13px;color:var(--c-ink-faint);">请联系管理员发布检验任务</div>
        </div>
      ` : `
        <div class="panel-title" style="margin-bottom:12px;">可开始检验的任务</div>
        ${available.map(t => `
          <div class="task-card">
            <div class="task-info">
              <div class="task-no">${t.taskNo} - ${t.sampleName} (${t.nominalDensity}den)</div>
              <div class="task-meta">
                <span>📅 ${t.date}</span>
                ${t.status === '被驳回' ? `<span>❌ 驳回原因: ${t.rejectReason || ''}</span>` : ''}
                ${t.status === '待检验' && t.everAbandoned ? `<span>⏸ 曾放弃，上次原因: ${t.abandonReason || ''}</span>` : ''}
              </div>
            </div>
            <div class="task-actions">
              <button class="btn btn-primary" onclick="mtStartTest('${t.taskNo}')">开始检验</button>
            </div>
          </div>
        `).join('')}
      `}
    </div>`;
}

window.mtViewRunning = mtViewRunning;
window.mtStartTest = mtStartTest;
window.mtSubmitReview = mtSubmitReview;
window.mtViewReport = mtViewReport;
