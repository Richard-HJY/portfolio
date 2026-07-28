/* ======================================================================
   示例数据（内存态）
   ====================================================================== */
function seedData(){
  const today = new Date('2026-07-21');
  const d = (offset)=>{ const dt=new Date(today); dt.setDate(dt.getDate()+offset); return dt.toISOString().slice(0,10); };

  return {
    currentUserId:'u1',
    currentFridgeId:'f1',
    fridges:[
      {id:'f1', name:'我的冰箱', creatorId:'u1', inviteCode:'A8K2Q1', inviteValid:true,
        reminder:{eveningEnabled:true, eveningTime:'19:00', expiryAlertEnabled:true, expiryAdvanceDays:3, subscription:'已订阅'},
        transferPending:null},
      {id:'f2', name:'爸妈家', creatorId:'u3', inviteCode:'B3P9X4', inviteValid:true,
        reminder:{eveningEnabled:true, eveningTime:'20:00', expiryAlertEnabled:false, expiryAdvanceDays:3, subscription:'待续订'},
        transferPending:null},
    ],
    members:{
      f1:[
        {id:'u1', name:'我', role:'creator', joinedAt:'2026-05-01', source:'创建冰箱'},
        {id:'u2', name:'阿雅', role:'member', joinedAt:'2026-05-10', source:'邀请加入'},
      ],
      f2:[
        {id:'u3', name:'王姐', role:'creator', joinedAt:'2026-02-01', source:'创建冰箱'},
        {id:'u1', name:'我', role:'member', joinedAt:'2026-02-15', source:'邀请加入'},
      ]
    },
    ingredientLibrary:{
      // name -> {shelfLifeFridge, shelfLifeFrozen, storage, units:[...], emoji, category, registered}
      '牛奶':{shelfLifeFridge:7, shelfLifeFrozen:30, storage:'refrigerated', units:['瓶','盒','箱'], emoji:'🥛', category:'staple', registered:true},
      '鸡蛋':{shelfLifeFridge:20, shelfLifeFrozen:60, storage:'refrigerated', units:['个'], emoji:'🥚', category:'staple', registered:true},
      '青菜':{shelfLifeFridge:4, shelfLifeFrozen:30, storage:'refrigerated', units:['颗','斤'], emoji:'🥬', category:'vegetable', registered:true},
      '番茄':{shelfLifeFridge:10, shelfLifeFrozen:60, storage:'refrigerated', units:['个','斤'], emoji:'🍅', category:'vegetable', registered:true},
      '豆腐':{shelfLifeFridge:5, shelfLifeFrozen:60, storage:'refrigerated', units:['盒','块'], emoji:'🧈', category:'staple', registered:true},
      '酸奶':{shelfLifeFridge:14, shelfLifeFrozen:30, storage:'refrigerated', units:['瓶','盒'], emoji:'🍶', category:'staple', registered:true},
      '五花肉':{shelfLifeFridge:3, shelfLifeFrozen:90, storage:'frozen', units:['斤','两','g'], emoji:'🥩', category:'meat', registered:true},
      '虾仁':{shelfLifeFridge:2, shelfLifeFrozen:120, storage:'frozen', units:['g','袋','斤'], emoji:'🍤', category:'meat', registered:true},
      '饺子':{shelfLifeFridge:3, shelfLifeFrozen:180, storage:'frozen', units:['袋','个'], emoji:'🥟', category:'staple', registered:true},
      '香菜':{shelfLifeFridge:3, shelfLifeFrozen:30, storage:'refrigerated', units:['把'], emoji:'🌿', category:'aromatic', registered:true},
      '玉米':{shelfLifeFridge:5, shelfLifeFrozen:180, storage:'frozen', units:['根','袋'], emoji:'🌽', category:'staple', registered:true},
      '西兰花':{shelfLifeFridge:6, shelfLifeFrozen:180, storage:'refrigerated', units:['颗','斤'], emoji:'🥦', category:'vegetable', registered:true},
      '鸡胸肉':{shelfLifeFridge:3, shelfLifeFrozen:120, storage:'frozen', units:['块','斤','g'], emoji:'🍗', category:'meat', registered:true},
      '牛腩':{shelfLifeFridge:3, shelfLifeFrozen:120, storage:'frozen', units:['斤','两','g'], emoji:'🥩', category:'meat', registered:true},
      '猪肉':{shelfLifeFridge:3, shelfLifeFrozen:120, storage:'frozen', units:['斤','两','g'], emoji:'🥓', category:'meat', registered:true},
      '韭菜':{shelfLifeFridge:3, shelfLifeFrozen:30, storage:'refrigerated', units:['把'], emoji:'🌱', category:'vegetable', registered:true},
      '排骨':{shelfLifeFridge:3, shelfLifeFrozen:120, storage:'frozen', units:['斤','两','g'], emoji:'🍖', category:'meat', registered:true},
      '冬瓜':{shelfLifeFridge:8, shelfLifeFrozen:60, storage:'refrigerated', units:['块','斤'], emoji:'🥒', category:'vegetable', registered:true},
      '青椒':{shelfLifeFridge:8, shelfLifeFrozen:60, storage:'refrigerated', units:['个','斤'], emoji:'🫑', category:'vegetable', registered:true},
      '酱油':{shelfLifeFridge:365, shelfLifeFrozen:365, storage:'refrigerated', units:['瓶'], emoji:'🍾', category:'seasoning', registered:true},
    },
    // inventory: id, fridgeId, name, emoji, quantity, unit, storage, expiryDate, status(active|expired|consumed|discarded), everConsumed
    inventory:[
      {id:'i1', fridgeId:'f1', name:'牛奶', emoji:'🥛', quantity:1, unit:'瓶', storage:'refrigerated', expiryDate:d(1), status:'active', everConsumed:false},
      {id:'i2', fridgeId:'f1', name:'鸡蛋', emoji:'🥚', quantity:8, unit:'个', storage:'refrigerated', expiryDate:d(4), status:'active', everConsumed:true},
      {id:'i3', fridgeId:'f1', name:'青菜', emoji:'🥬', quantity:2, unit:'颗', storage:'refrigerated', expiryDate:d(1), status:'active', everConsumed:false},
      {id:'i4', fridgeId:'f1', name:'番茄', emoji:'🍅', quantity:3, unit:'个', storage:'refrigerated', expiryDate:d(6), status:'active', everConsumed:false},
      {id:'i5', fridgeId:'f1', name:'豆腐', emoji:'🧈', quantity:1, unit:'盒', storage:'refrigerated', expiryDate:d(2), status:'active', everConsumed:false},
      {id:'i6', fridgeId:'f1', name:'酸奶', emoji:'🍶', quantity:2, unit:'瓶', storage:'refrigerated', expiryDate:d(3), status:'active', everConsumed:true},
      {id:'i7', fridgeId:'f1', name:'五花肉', emoji:'🥩', quantity:500, unit:'g', storage:'frozen', expiryDate:d(60), status:'active', everConsumed:false},
      {id:'i8', fridgeId:'f1', name:'虾仁', emoji:'🍤', quantity:300, unit:'g', storage:'frozen', expiryDate:d(45), status:'active', everConsumed:false},
      {id:'i9', fridgeId:'f1', name:'饺子', emoji:'🥟', quantity:1, unit:'袋', storage:'frozen', expiryDate:d(90), status:'active', everConsumed:false},
      {id:'i10', fridgeId:'f1', name:'香菜', emoji:'🌿', quantity:1, unit:'把', storage:'refrigerated', expiryDate:d(-3), status:'expired', everConsumed:false},
      {id:'i11', fridgeId:'f1', name:'玉米', emoji:'🌽', quantity:2, unit:'根', storage:'frozen', expiryDate:d(-10), status:'expired', everConsumed:false},
      {id:'i12', fridgeId:'f2', name:'排骨', emoji:'🍖', quantity:400, unit:'g', storage:'frozen', expiryDate:d(20), status:'active', everConsumed:false},
      {id:'i13', fridgeId:'f2', name:'冬瓜', emoji:'🥒', quantity:1, unit:'块', storage:'refrigerated', expiryDate:d(5), status:'active', everConsumed:false},
    ],
    consumptionLog:[
      {id:'l1', fridgeId:'f1', name:'鸡蛋', quantity:2, type:'consumed', recordedAt:d(-2), undone:false},
      {id:'l2', fridgeId:'f1', name:'酸奶', quantity:1, type:'consumed', recordedAt:d(-5), undone:false},
      {id:'l3', fridgeId:'f1', name:'香菜', quantity:1, type:'expired', recordedAt:d(-3), undone:false},
      {id:'l4', fridgeId:'f1', name:'玉米', quantity:2, type:'expired', recordedAt:d(-10), undone:false},
      {id:'l5', fridgeId:'f1', name:'菠菜', quantity:1, type:'discarded', recordedAt:d(-6), undone:false},
      {id:'l6', fridgeId:'f1', name:'鸡蛋', quantity:3, type:'consumed', recordedAt:d(-9), undone:false},
      {id:'l7', fridgeId:'f1', name:'牛奶', quantity:1, type:'consumed', recordedAt:d(-11), undone:false},
      {id:'l8', fridgeId:'f1', name:'黄瓜', quantity:1, type:'discarded', recordedAt:d(-13), undone:false},
      {id:'l9', fridgeId:'f1', name:'鸡蛋', quantity:4, type:'consumed', recordedAt:d(-15), undone:false},
    ],
    recipes:[
      {id:'r1', name:'番茄炒蛋', category:'home', spicy:'不辣', main:['番茄','鸡蛋'], seasoning:['盐','糖'], img:'🍳',
        steps:['鸡蛋打散加少许盐，炒至金黄盛出','番茄切块下锅炒出汁水','倒入炒蛋翻炒均匀，加糖调味出锅']},
      {id:'r2', name:'青菜豆腐汤', category:'home', spicy:'不辣', main:['青菜','豆腐'], seasoning:['盐','香油'], img:'🥣',
        steps:['豆腐切块，青菜洗净切段','清水烧开下豆腐煮 3 分钟','放入青菜煮 1 分钟，加盐香油出锅']},
      {id:'r3', name:'五花肉炖豆腐', category:'home', spicy:'微辣', main:['五花肉','豆腐'], seasoning:['生抽','八角','辣椒'], img:'🍲',
        steps:['五花肉切片煸出油脂','加生抽、八角、辣椒炒香','放豆腐加水炖 15 分钟收汁']},
      {id:'r4', name:'虾仁炒蛋', category:'home', spicy:'不辣', main:['虾仁','鸡蛋'], seasoning:['料酒','盐'], img:'🍤',
        steps:['虾仁用料酒腌 10 分钟','鸡蛋打散炒至半凝固盛出','虾仁炒变色后倒入炒蛋合炒']},
      {id:'r5', name:'番茄牛腩煲', category:'home', spicy:'不辣', main:['番茄','牛腩'], seasoning:['八角','姜片'], img:'🍛',
        steps:['牛腩焯水去血沫','加姜片八角炖 40 分钟','放番茄块再炖 15 分钟收汁']},
      {id:'r6', name:'蒜蓉西兰花', category:'home', spicy:'不辣', main:['西兰花'], seasoning:['蒜','盐'], img:'🥦',
        steps:['西兰花掰小朵焯水 1 分钟','热油爆香蒜末','倒入西兰花快炒加盐出锅']},
      {id:'r7', name:'鸡胸肉沙拉', category:'fitness', spicy:'不辣', main:['鸡胸肉','西兰花'], seasoning:['橄榄油','黑胡椒'], img:'🥗',
        steps:['鸡胸肉煎熟切片','西兰花焯水过冷水','食材摆盘淋橄榄油和黑胡椒']},
      {id:'r8', name:'虾仁西兰花', category:'fitness', spicy:'不辣', main:['虾仁','西兰花'], seasoning:['蒜','盐'], img:'🍤',
        steps:['虾仁去虾线焯熟','西兰花焯水沥干','热锅爆香蒜末，倒入两者快炒']},
      {id:'r9', name:'麻婆豆腐', category:'home', spicy:'中辣', main:['豆腐','猪肉'], seasoning:['豆瓣酱','花椒'], img:'🌶️',
        steps:['猪肉末煸炒出油','加豆瓣酱、花椒炒香','放豆腐块炖煮 5 分钟勾芡']},
      {id:'r10', name:'韭菜炒蛋', category:'home', spicy:'不辣', main:['韭菜','鸡蛋'], seasoning:['盐'], img:'🍳',
        steps:['鸡蛋打散炒熟盛出','韭菜切段下锅炒软','倒入炒蛋合炒加盐出锅']},
      {id:'r11', name:'冬瓜排骨汤', category:'home', spicy:'不辣', main:['冬瓜','排骨'], seasoning:['姜片','盐'], img:'🍲',
        steps:['排骨焯水去血沫','加姜片炖 30 分钟','放冬瓜块再炖 10 分钟加盐']},
      {id:'r12', name:'青椒炒肉丝', category:'home', spicy:'微辣', main:['青椒','猪肉'], seasoning:['生抽','蒜'], img:'🫑',
        steps:['猪肉切丝用生抽腌制','青椒切丝备用','热锅炒肉丝变色，倒入青椒快炒']},
      {id:'r13', name:'牛肉藜麦饭', category:'fitness', spicy:'不辣', main:['牛腩','藜麦'], seasoning:['黑胡椒','盐'], img:'🍚',
        steps:['藜麦煮熟备用','牛腩煎至五分熟切片','摆盘搭配藜麦，撒黑胡椒和盐']},
    ],
    favorites:['r2'],
    negativeFeedback:[{recipeId:'r9', name:'麻婆豆腐'}],
    preferences:{ allergies:[], spicy:'不辣', vegetarian:false, fitness:false },
    joined:false,
    // 冰箱级属性覆盖：{ fridgeId: { 食材名: { shelfLifeFridge?, shelfLifeFrozen?, storage?, unit? } } }
    fridgeOverrides:{},
  };
}

let DB = seedData();
