
function renderInspectReview() {
  return `
      <div class="main" style="padding:16px;">
        <div class="panel" style="height:100%;">
          <div class="panel-header">
            <span class="panel-title">待审核列表</span>
            <span class="panel-count" id="ir-count">共 0 条</span>
          </div>
          <div class="record-list" id="ir-list"></div>
        </div>
      </div>
      <div class="modal-overlay" id="ir-modal">
        <div class="modal" style="width:900px;">
          <div class="modal-header">
            <span class="modal-title">检验报告</span>
            <button class="modal-close" onclick="document.getElementById('ir-modal').classList.remove('show')">✕</button>
          </div>
          <div class="modal-body" id="ir-modal-body"></div>
          <div class="modal-footer">
            <div class="review-form">
              <div class="review-form-group">
                <label>审核备注（驳回时必填）</label>
                <textarea id="ir-remark" placeholder="请输入审核备注..."></textarea>
              </div>
              <button class="btn btn-danger" onclick="irReject()">驳回</button>
              <button class="btn btn-success" onclick="irApprove()">通过</button>
            </div>
          </div>
        </div>
      </div>`;
}

renderInspectReview.afterRender = function(params) {
  irRender();
  document.getElementById('ir-modal').addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('show');
  });
  // 从工作台"审核"按钮跳转时，自动打开对应任务详情
  if (params && params.openTask) {
    irOpen(params.openTask);
  }
};

let irSelected = null;

function irRender() {
  const data = AppState.tasks.filter(t => t.status === '待审核');
  document.getElementById('ir-count').textContent = `共 ${data.length} 条`;
  const list = document.getElementById('ir-list');
  if (data.length === 0) {
    list.innerHTML = '<div class="empty-state">暂无待审核任务</div>';
    return;
  }
  list.innerHTML = data.map(r => {
    const acd = r.statistics.avgConditionedDensity;
    return `
      <div class="review-item" onclick="irOpen('${r.taskNo}')">
        <div class="review-item-left">
          <div class="review-item-no">${r.taskNo}</div>
          <div class="review-item-meta">
            <span>${r.sampleName} (${r.nominalDensity}den)</span>
            <span>${r.inspector}</span>
            <span>${r.date}</span>
            <span>平均公量纤度: ${acd} den</span>
          </div>
        </div>
        <div class="review-item-right">
          <span class="status-tag status-reviewing">待审核</span>
        </div>
      </div>`;
  }).join('');
}

function irOpen(taskNo) {
  irSelected = taskNo;
  const task = AppState.tasks.find(r => r.taskNo === taskNo);
  if (!task) return;
  document.getElementById('ir-modal-body').innerHTML = reportHTML(task);
  document.getElementById('ir-remark').value = '';
  document.getElementById('ir-modal').classList.add('show');
}

function irReject() {
  if (!irSelected) return;
  const remark = document.getElementById('ir-remark').value.trim();
  if (!remark) return showToast('驳回时必须填写审核备注', 'error');
  if (!confirm(`确定驳回任务 ${irSelected} 吗？`)) return;
  const task = AppState.tasks.find(r => r.taskNo === irSelected);
  if (task) {
    task.status = '被驳回';
    task.rejectReason = remark;
    task.rejectTime = fmtTime();
  }
  document.getElementById('ir-modal').classList.remove('show');
  irRender();
  showToast('已驳回，状态已更新为被驳回');
}

function irApprove() {
  if (!irSelected) return;
  if (!confirm(`确定审核通过任务 ${irSelected} 吗？`)) return;
  const task = AppState.tasks.find(r => r.taskNo === irSelected);
  if (task) {
    task.status = '已完成';
    task.approveTime = fmtTime();
  }
  document.getElementById('ir-modal').classList.remove('show');
  irRender();
  showToast('审核通过，状态已更新为已完成');
}


window.irOpen = irOpen;
window.irReject = irReject;
window.irApprove = irApprove;
