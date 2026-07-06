// 检验状态文案 -> 状态徽章 CSS 类名
// 注：按 PRD 5.2.1 状态机，"放弃检验"后任务会复位为"待检验"并打 everAbandoned 标记，
// 不再产生独立的"已放弃"状态；此处保留映射仅作历史兼容。
function getStatusClass(status) {
  return {
    '待检验': 'pending', '检验中': 'running', '待审核': 'reviewing',
    '已完成': 'completed', '被驳回': 'rejected', '已放弃': 'abandoned',
    '待提交审核': 'reviewing', '待修改': 'rejected'
  }[status] || 'pending';
}
