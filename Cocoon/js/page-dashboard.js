// ============================================================
// 仪表盘
// ============================================================
function renderDashboard(){
  const user=getUser();const records=getExamRecords();
  let welcomeHtml='',statsHtml='',chartsHtml='';

  // 欢迎区域
  const now=new Date();
  const hour=now.getHours();
  const greeting=hour<12?'早上好':hour<18?'下午好':'晚上好';
  welcomeHtml=`<div class="home-welcome" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;">
    <div>
      <div style="font-size:1.5rem;font-weight:700;color:var(--gray-900)">${greeting}，${user.realName}</div>
      <div style="color:var(--gray-500);font-size:0.875rem;margin-top:0.25rem">欢迎使用蚕茧电子样照系统</div>
    </div>
  </div>`;

  // 统计卡片
  if(user.role==='sysadmin'){
    const totalPublished=SAMPLES.filter(s=>s.status==='published').length;
    const pending=SAMPLES.filter(s=>s.status==='pending').length;
    const totalUsers=USERS.filter(u=>u.role==='inspector').length;
    statsHtml=`<div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue"><i data-lucide="file-text" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">样照总数</div>
          <div class="stat-value">${totalPublished}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><i data-lucide="building-2" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">机构总数</div>
          <div class="stat-value">${INSTITUTIONS.length}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange"><i data-lucide="users" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">注册用户</div>
          <div class="stat-value">${totalUsers}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red"><i data-lucide="clock" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">待审核</div>
          <div class="stat-value ${pending>0?'danger':''}">${pending}</div>
        </div>
      </div>
    </div>`;
  }else if(user.role==='admin'){
    const instSamples=SAMPLES.filter(s=>s.institutionId===user.institutionId);
    const published=instSamples.filter(s=>s.status==='published').length;
    const pending=instSamples.filter(s=>s.status==='pending').length;
    const instUsers=USERS.filter(u=>u.institutionId===user.institutionId&&u.role==='inspector').length;
    statsHtml=`<div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue"><i data-lucide="file-text" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">本机构样照</div>
          <div class="stat-value">${published}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><i data-lucide="users" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">本机构人员</div>
          <div class="stat-value">${instUsers}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange"><i data-lucide="edit-3" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">本月考核</div>
          <div class="stat-value">${EXAMS.filter(e=>(e.institutionIds?e.institutionIds.includes(user.institutionId):e.institutionId===user.institutionId)&&getExamStatus(e)!=='upcoming').length}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red"><i data-lucide="clock" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">待审核</div>
          <div class="stat-value ${pending>0?'danger':''}">${pending}</div>
        </div>
      </div>
    </div>`;
  }else{
    const myRecords=records.filter(r=>r.userId===user.id);
    const examCount=myRecords.length;
    const maxScore=myRecords.length?Math.max(...myRecords.map(r=>r.score)):'--';
    const avg=myRecords.length?(myRecords.reduce((a,r)=>a+r.score,0)/myRecords.length).toFixed(1):'--';
    const last=myRecords.length?myRecords[myRecords.length-1]:null;
    statsHtml=`<div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue"><i data-lucide="edit-3" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">参加考核</div>
          <div class="stat-value">${examCount}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><i data-lucide="trophy" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">最高得分</div>
          <div class="stat-value">${maxScore}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange"><i data-lucide="trending-up" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">个人均分</div>
          <div class="stat-value">${avg}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon blue"><i data-lucide="clock" style="width:24px;height:24px;"></i></div>
        <div class="stat-info">
          <div class="stat-label">最近得分</div>
          <div class="stat-value">${last?last.score:'--'}</div>
        </div>
      </div>
    </div>`;
  }

  // 图表区域
  const chartTitle=user.role==='inspector'?'个人历次考核得分':'近6月均分趋势';
  chartsHtml=`<div class="charts-grid">
    <div class="chart-card">
      <h3><i data-lucide="trending-up" style="width:14px;height:14px;color:var(--primary-500);"></i>${chartTitle}</h3>
      <div class="chart-canvas"><canvas id="chart-trend"></canvas></div>
    </div>
  </div>`;

  // 样照等级分布（非检验员）
  if(user.role!=='inspector'){
    chartsHtml+=`<h3 style="font-size:0.75rem;font-weight:600;letter-spacing:.06em;text-transform:uppercase;margin-bottom:1rem;margin-top:2rem;display:flex;align-items:center;gap:0.5rem;color:var(--gray-500);"><i data-lucide="bar-chart-3" style="width:14px;height:14px;color:var(--primary-500);"></i>样照等级分布</h3><div class="type-grade-grid" id="type-grade-grid"></div>`;
  }

  wrapLayout('统计看板','首页 / 统计看板',welcomeHtml+statsHtml+chartsHtml);

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  // 直接渲染图表，不使用setTimeout
  const trendChart=document.getElementById('chart-trend');
  if(trendChart){
    new Chart(trendChart,{
      type:'line',
      data:{
        labels:['1月','2月','3月','4月','5月','6月'],
        datasets:[{
          label:'平均分',
          data:[72,75,68,80,77,82],
          borderColor:'#9c6a4b',
          backgroundColor:'rgba(156,106,75,.07)',
          borderWidth:1.5,
          fill:true,
          tension:0.35,
          pointBackgroundColor:'#fff',
          pointBorderColor:'#9c6a4b',
          pointBorderWidth:1.5,
          pointRadius:3,
          pointHoverRadius:5,
          pointHoverBackgroundColor:'#9c6a4b'
        }]
      },
      options:{
        responsive:true,
        maintainAspectRatio:false,
        plugins:{
          legend:{display:false},
          tooltip:{
            backgroundColor:'#191814',
            titleColor:'#fbfaf7',
            bodyColor:'#fbfaf7',
            padding:10,
            cornerRadius:3,
            displayColors:false,
            titleFont:{size:11},
            bodyFont:{size:12,weight:'600'}
          }
        },
        scales:{
          y:{
            min:50,max:100,
            grid:{color:'#ece8de',drawTicks:false},
            border:{display:false},
            ticks:{color:'#a39d8c',font:{size:10}}
          },
          x:{
            grid:{display:false},
            border:{color:'#e3ded2'},
            ticks:{color:'#a39d8c',font:{size:10}}
          }
        }
      }
    });
  }

  // 样照等级分布
  const grid=document.getElementById('type-grade-grid');
  if(grid){
    const instId=user.role==='sysadmin'?null:user.institutionId;
    const samples=instId?SAMPLES.filter(s=>s.institutionId===instId&&s.status==='published'):SAMPLES.filter(s=>s.status==='published');
    const activeTypes=getActiveTypes();
    activeTypes.forEach(type=>{
      const typeSamples=samples.filter(s=>s.typeId===type.id);
      const card=document.createElement('div');
      card.className='type-grade-card';
      card.innerHTML=`<div class="tgc-header"><span style="color:var(--gray-700)">${type.name}</span><span>${typeSamples.length}</span></div><div class="tgc-body"><canvas id="tgc-${type.id}"></canvas></div>`;
      grid.appendChild(card);
      const cv=card.querySelector('canvas');
      const gradeCounts=GRADES.map(g=>typeSamples.filter(s=>s.grade===g).length);
      const gradeLabels=['一级','二级','三级','四级','五级','六级','七级'];
      new Chart(cv,{
        type:'bar',
        data:{
          labels:gradeLabels,
          datasets:[{
            data:gradeCounts,
            backgroundColor:'#cfc8b8',
            hoverBackgroundColor:'#9c6a4b',
            borderRadius:1,
            borderSkipped:false,
            maxBarThickness:18
          }]
        },
        options:{
          responsive:true,
          maintainAspectRatio:false,
          plugins:{
            legend:{display:false},
            tooltip:{
              backgroundColor:'#191814',
              titleColor:'#fbfaf7',
              bodyColor:'#fbfaf7',
              padding:10,
              cornerRadius:3,
              displayColors:false,
              titleFont:{size:12,weight:'600'},
              bodyFont:{size:12,weight:'600'},
              callbacks:{
                title:function(ctx){
                  return type.name + ' · ' + ctx[0].label;
                },
                label:function(ctx){
                  return '样照数量：' + ctx.raw + ' 张';
                }
              }
            }
          },
          scales:{
            y:{
              beginAtZero:true,
              ticks:{stepSize:1,color:'#a39d8c',font:{size:9}},
              grid:{color:'#ece8de',drawTicks:false},
              border:{display:false}
            },
            x:{
              ticks:{font:{size:9},color:'#a39d8c'},
              grid:{display:false},
              border:{color:'#e3ded2'}
            }
          }
        }
      });
    });
  }
}

/* ---------- SAMPLE GRID ---------- */
