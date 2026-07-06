// 公用检验报告 HTML 模板（数据查询/报表管理/我的任务 等页面复用）
function reportHTML(task) {
      const sampleNo = (task.testNo || task.taskNo.replace('TASK','TEST')).replace('TEST', 'S');
      const st = task.statistics || {};
      return `
        <div class="report-a4">
          <h1 class="report-main-title">生丝公证检验纤度检验报告</h1>
          <div class="report-section-title">一、基本信息</div>
          <table class="info-table">
            <tr>
              <td class="info-label">任务编号：</td><td class="info-value">${task.taskNo}</td>
              <td class="info-label">检验编号：</td><td class="info-value">${task.testNo || task.taskNo.replace('TASK','TEST')}</td>
            </tr>
            <tr>
              <td class="info-label">样品编号：</td><td class="info-value">${sampleNo}</td>
              <td class="info-label">样品名称：</td><td class="info-value">${task.sampleName}</td>
            </tr>
            <tr>
              <td class="info-label">样品数量：</td><td class="info-value">50</td>
              <td class="info-label">样品状态：</td><td class="info-value">正常</td>
            </tr>
            <tr>
              <td class="info-label">设备名称：</td><td class="info-value">${task.deviceName || '电子纤度仪'}</td>
              <td class="info-label">设备编号：</td><td class="info-value">${task.deviceNo || 'DEV-001'}</td>
            </tr>
            <tr>
              <td class="info-label">执行标准：</td><td class="info-value">${task.standard}</td>
              <td class="info-label">平衡时间：</td><td class="info-value">${task.balanceTime || '12h'}</td>
            </tr>
            <tr>
              <td class="info-label">温度：</td><td class="info-value">${task.temperature}℃</td>
              <td class="info-label">湿度：</td><td class="info-value">${task.humidity}%</td>
            </tr>
          </table>
          <div class="report-section-title">二、纤度偏差分布检验</div>
          <table class="three-line-table">
            <thead>
              <tr>
                <th style="width:15%">组号</th>
                <th style="width:21%">纤度总称重(g)</th>
                <th style="width:21%">纤度总量(den)</th>
                <th style="width:21%">纤度总和(den)</th>
                <th style="width:22%">总量与总和差值</th>
              </tr>
            </thead>
            <tbody>
              ${(task.groups || []).map(g => `
                <tr>
                  <td>第${g.groupNo}组</td>
                  <td>${g.totalWeight}</td>
                  <td>${g.totalDensity}</td>
                  <td>${g.sumDensity}</td>
                  <td>${g.diff}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="report-section-title">三、统计结果</div>
          <table class="stats-table">
            <tr>
              <td class="stats-label">纤度总和：</td><td>${st.totalDensity} den</td>
              <td class="stats-label">平均纤度：</td><td>${st.avgDensity} den</td>
            </tr>
            <tr>
              <td class="stats-label">纤度偏差：</td><td>${st.densityDeviation} den</td>
              <td class="stats-label">纤度最大偏差：</td><td>${st.maxDeviation} den</td>
            </tr>
            <tr>
              <td class="stats-label">样丝干重：</td><td>${st.dryWeight} g</td>
              <td class="stats-label">平均公量纤度：</td><td>${st.avgConditionedDensity} den</td>
            </tr>
          </table>
          <div class="report-signature">
            <span>试验人：${task.inspector}</span>
            <span>复核人：管理员</span>
            <span>试验日期：${task.date}</span>
          </div>
        </div>`;
    }
