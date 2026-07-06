// 全局应用状态：当前用户、模拟数据库（用户/任务）
const AppState = {
      currentUser: null,
      currentPage: 'login',

      // 数据存储
      users: [
        { username: 'admin', password: '123456', role: 'admin', realName: '管理员', status: '启用', createTime: '2024-01-01' },
        { username: 'inspector', password: '123456', role: 'inspector', realName: '小李', status: '启用', createTime: '2024-03-15' },
        { username: 'wang', password: '123456', role: 'inspector', realName: '小王', status: '启用', createTime: '2024-04-20' },
        { username: 'zhang', password: '123456', role: 'inspector', realName: '小张', status: '启用', createTime: '2024-05-10' }
      ],

      tasks: [],

      init() {
        // 初始化任务数据
        this.tasks = [
          {
            taskNo: 'TASK-20240606-001', testNo: 'TEST-20240606-001', sampleName: '生丝A类',
            nominalDensity: 20, inspector: '小李', date: '2024-06-06', status: '检验中',
            temperature: '23', humidity: '65', standard: 'GB/T 1798-2008',
            progress: '检验进行中'
          },
          {
            taskNo: 'TASK-20240605-005', testNo: 'TEST-20240605-005', sampleName: '生丝B类',
            nominalDensity: 27, inspector: '小王', date: '2024-06-05', status: '待检验',
            temperature: '22', humidity: '63', standard: 'GB/T 1798-2008'
          },
          {
            taskNo: 'TASK-20240605-004', testNo: 'TEST-20240605-004', sampleName: '生丝A类',
            nominalDensity: 20, inspector: '小李', date: '2024-06-05', status: '待检验',
            temperature: '23', humidity: '65', standard: 'GB/T 1798-2008'
          },
          {
            taskNo: 'TASK-20240605-002', testNo: 'TEST-20240605-002', sampleName: '生丝B类',
            nominalDensity: 27, inspector: '小王', date: '2024-06-05', status: '待审核',
            avgDensity: 27.15, temperature: '22', humidity: '63', standard: 'GB/T 1798-2008',
            groups: [
              { groupNo: 1, totalWeight: 7.48, totalDensity: 1346.40, sumDensity: 1345.80, diff: 0.60 },
              { groupNo: 2, totalWeight: 7.45, totalDensity: 1341.00, sumDensity: 1340.40, diff: 0.60 },
              { groupNo: 3, totalWeight: 7.50, totalDensity: 1350.00, sumDensity: 1349.40, diff: 0.60 },
              { groupNo: 4, totalWeight: 7.47, totalDensity: 1344.60, sumDensity: 1344.00, diff: 0.60 }
            ],
            statistics: { totalDensity: 5379.60, avgDensity: 27.15, densityDeviation: 0.28, maxDeviation: 0.62, dryWeight: 30.15, avgConditionedDensity: 27.10 }
          },
          {
            taskNo: 'TASK-20240605-001', testNo: 'TEST-20240605-001', sampleName: '生丝A类',
            nominalDensity: 20, inspector: '小李', date: '2024-06-05', status: '待审核',
            avgDensity: 19.89, temperature: '23', humidity: '65', standard: 'GB/T 1798-2008',
            groups: [
              { groupNo: 1, totalWeight: 5.57, totalDensity: 1002.60, sumDensity: 1002.50, diff: 0.10 },
              { groupNo: 2, totalWeight: 5.55, totalDensity: 999.00, sumDensity: 998.75, diff: 0.25 },
              { groupNo: 3, totalWeight: 5.56, totalDensity: 1001.80, sumDensity: 1001.25, diff: 0.55 },
              { groupNo: 4, totalWeight: 5.54, totalDensity: 997.20, sumDensity: 997.50, diff: 0.30 }
            ],
            statistics: { totalDensity: 4000.00, avgDensity: 20.00, densityDeviation: 0.32, maxDeviation: 0.75, dryWeight: 22.15, avgConditionedDensity: 19.89 }
          },
          {
            taskNo: 'TASK-20240604-005', testNo: 'TEST-20240604-005', sampleName: '生丝A类',
            nominalDensity: 20, inspector: '小李', date: '2024-06-04', status: '已完成',
            avgDensity: 20.49, temperature: '23', humidity: '65', standard: 'GB/T 1798-2008',
            groups: [
              { groupNo: 1, totalWeight: 5.62, totalDensity: 1011.60, sumDensity: 1011.20, diff: 0.40 },
              { groupNo: 2, totalWeight: 5.60, totalDensity: 1008.00, sumDensity: 1007.60, diff: 0.40 },
              { groupNo: 3, totalWeight: 5.64, totalDensity: 1015.20, sumDensity: 1014.60, diff: 0.60 },
              { groupNo: 4, totalWeight: 5.61, totalDensity: 1009.80, sumDensity: 1009.40, diff: 0.40 }
            ],
            statistics: { totalDensity: 4042.80, avgDensity: 20.21, densityDeviation: 0.38, maxDeviation: 0.98, dryWeight: 22.50, avgConditionedDensity: 20.49 }
          }
        ];
      }
};

// 默认系统设置（系统管理页可重置为此值）
AppState.defaultSettings = {
  unitNo: 'UNIT-001', deviceName: '电子纤度仪', deviceNo: 'DEV-001',
  standard: 'GB/T 1798-2008', deviceStatus: '正常', loopCount: '100',
  comPort: 'COM3', baudRate: '9600', dataBits: '8', stopBits: '1', parity: '无'
};
AppState.settings = { ...AppState.defaultSettings };
