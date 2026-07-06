// ============================================================
// Three.js 3D 渲染
// ============================================================
/* ============================================================
   PLY DATA LOADER (from embedded JS data)
   ============================================================ */
let plyGeometry=null;
let plyLoadPromise=null;
function ensurePLYLoaded(){
  if(plyLoadPromise) return plyLoadPromise;
  plyLoadPromise = new Promise((resolve)=>{
    try{
      if(typeof PLY_MAIN_DATA !== 'undefined'){
        const g = buildGeometryFromData(PLY_MAIN_DATA);
        plyGeometry=g;resolve(g);
      } else {
        resolve(createProceduralCocoon());
      }
    }catch(e){resolve(createProceduralCocoon())}
  });
  return plyLoadPromise;
}

function buildGeometryFromData(data){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
  g.computeBoundingSphere();
  const bs = g.boundingSphere;
  g.translate(-bs.center.x, -bs.center.y, -bs.center.z);
  const s = 0.15 / bs.radius;
  g.scale(s, s, s);
  return g;
}

function createProceduralCocoon(){
  const g=new THREE.BufferGeometry();const n=34000;
  const pos=new Float32Array(n*3);const col=new Float32Array(n*3);
  for(let i=0;i<n;i++){const u=Math.random()*Math.PI*2;const v=(Math.random()-.5)*Math.PI;let r=.08+.02*Math.cos(v*2);const t2=Math.sin(v);r*=(1-.4*t2*t2);const mid=Math.cos(v);r*=(1-.15*mid*mid);r+=(Math.random()-.5)*.008;
    pos[i*3]=r*Math.cos(u)*Math.cos(v);pos[i*3+1]=r*Math.sin(v)*1.8;pos[i*3+2]=r*Math.sin(u)*Math.cos(v);
    const b=.85+Math.random()*.1;col[i*3]=b;col[i*3+1]=b*.92;col[i*3+2]=b*.78;}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));return g;
}

function generateThumbnail(){
  if(state.thumbnailCache.url) return Promise.resolve(state.thumbnailCache.url);
  return ensurePLYLoaded().then(geom=>{
    // 根据网格单元格大小设置缩略图尺寸
    const thumbWidth=160;
    const thumbHeight=130;

    const canvas=document.createElement('canvas');
    canvas.width=thumbWidth;
    canvas.height=thumbHeight;

    const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.setSize(thumbWidth,thumbHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));

    const scene=new THREE.Scene();
    scene.background=new THREE.Color(0xf9fafb);

    // 计算模型边界以调整相机位置
    geom.computeBoundingBox();
    const bbox=geom.boundingBox;
    const center=new THREE.Vector3();
    bbox.getCenter(center);
    const size=new THREE.Vector3();
    bbox.getSize(size);
    const maxDim=Math.max(size.x,size.y,size.z);

    // 设置相机位置以适应模型大小
    const fov=45;
    const cameraDistance=maxDim/(2*Math.tan(fov*Math.PI/360))*1.5;
    const camera=new THREE.PerspectiveCamera(fov,thumbWidth/thumbHeight,0.001,100);
    camera.position.set(center.x+cameraDistance*0.7,center.y+cameraDistance*0.5,center.z+cameraDistance*0.7);
    camera.lookAt(center);

    scene.add(new THREE.AmbientLight(0xffffff,0.8));
    const dl=new THREE.DirectionalLight(0xffffff,0.5);
    dl.position.set(1,1,1);
    scene.add(dl);

    const clone=geom.clone();
    let mat;
    // 根据模型大小调整点的尺寸
    const pointSize=Math.max(0.001,maxDim*0.02);
    if(clone.hasAttribute('color')) mat=new THREE.PointsMaterial({size:pointSize,vertexColors:true,sizeAttenuation:true});
    else mat=new THREE.PointsMaterial({size:pointSize,color:0xd4c5a9,sizeAttenuation:true});
    scene.add(new THREE.Points(clone,mat));

    renderer.render(scene,camera);
    const url=canvas.toDataURL();
    renderer.dispose();
    state.thumbnailCache.url=url;
    return url;
  });
}

// 加载缺陷文件（从嵌入的JS数据）
let defectGeometryCache = {};
function loadDefectPLY(filename) {
  if (!filename) return Promise.resolve(null);
  if (defectGeometryCache[filename]) return Promise.resolve(defectGeometryCache[filename]);

  return new Promise((resolve) => {
    try {
      if (typeof PLY_DEFECT_DATA !== 'undefined') {
        const g = buildGeometryFromData(PLY_DEFECT_DATA);
        defectGeometryCache[filename] = g;
        resolve(g);
      } else {
        resolve(null);
      }
    } catch (e) {
      resolve(null);
    }
  });
}

// 初始化缺陷文件查看器（与主查看器共享相机）
function initDefectViewer(container, mainCamera, mainControls) {
  const w = container.clientWidth;
  const h = container.clientHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f2937);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const dl = new THREE.DirectionalLight(0xffffff, 0.5);
  dl.position.set(1, 1, 1);
  scene.add(dl);

  // 使用传入的相机克隆（保持同步）
  const camera = mainCamera.clone();

  let animId = null;
  let defectCloud = null;

  function animate() {
    animId = requestAnimationFrame(animate);
    // 同步相机位置
    camera.position.copy(mainCamera.position);
    camera.rotation.copy(mainCamera.rotation);
    camera.fov = mainCamera.fov;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function loadDefect(filename) {
    loadDefectPLY(filename).then(geometry => {
      if (geometry) {
        const clone = geometry.clone();
        let mat;
        if (clone.hasAttribute('color')) {
          mat = new THREE.PointsMaterial({ size: 0.003, vertexColors: true, sizeAttenuation: true });
        } else {
          mat = new THREE.PointsMaterial({ size: 0.003, color: 0xd4c5a9, sizeAttenuation: true });
        }
        defectCloud = new THREE.Points(clone, mat);
        scene.add(defectCloud);
      }
    });
  }

  // 监听主控制器变化，同步相机
  mainControls.addEventListener('change', () => {
    camera.position.copy(mainCamera.position);
    camera.rotation.copy(mainCamera.rotation);
    camera.fov = mainCamera.fov;
    camera.updateProjectionMatrix();
  });

  animate();

  // 响应式调整
  const ro = new ResizeObserver(() => {
    const w2 = container.clientWidth;
    const h2 = container.clientHeight;
    camera.aspect = w2 / h2;
    camera.updateProjectionMatrix();
    renderer.setSize(w2, h2);
  });
  ro.observe(container);

  return {
    scene,
    camera,
    renderer,
    loadDefect,
    dispose: () => {
      if (animId) cancelAnimationFrame(animId);
      renderer.dispose();
    }
  };
}

/* ============================================================
   3D VIEWER
   ============================================================ */
function initViewer(container){
  const w=container.clientWidth,h=container.clientHeight;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x1f2937);
  const camera=new THREE.PerspectiveCamera(45,w/h,0.001,100);camera.position.set(0.15,0.1,0.15);
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(w,h);renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  container.innerHTML='';container.appendChild(renderer.domElement);
  const controls=new THREE.OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=0.08;
  scene.add(new THREE.AmbientLight(0xffffff,0.8));const dl=new THREE.DirectionalLight(0xffffff,0.5);dl.position.set(1,1,1);scene.add(dl);
  const hint=document.createElement('div');hint.className='viewer-hint';hint.textContent='💡 拖拽旋转 · 滚轮缩放';container.appendChild(hint);
  let hinted=false;controls.addEventListener('start',()=>{if(!hinted){hinted=true;hint.style.opacity='0';setTimeout(()=>hint.remove(),500)}});

  ensurePLYLoaded().then(geometry=>{
    const clone=geometry.clone();
    let mat;if(clone.hasAttribute('color')) mat=new THREE.PointsMaterial({size:0.003,vertexColors:true,sizeAttenuation:true});
    else mat=new THREE.PointsMaterial({size:0.003,color:0xd4c5a9,sizeAttenuation:true});
    scene.add(new THREE.Points(clone,mat));
    camera.position.set(.25,.15,.25);controls.target.set(0,0,0);controls.update();
  });

  function animate(){state.viewerAnimId=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)}
  animate();
  const ro=new ResizeObserver(()=>{const w2=container.clientWidth,h2=container.clientHeight;camera.aspect=w2/h2;camera.updateProjectionMatrix();renderer.setSize(w2,h2)});
  ro.observe(container);
  return {scene,camera,renderer,controls};
}

function setPresetView(viewer,preset){
  if(!viewer)return;
  const {camera,controls}=viewer;
  const targets={front:{x:0,y:0,z:.35},side:{x:.35,y:0,z:0},top:{x:0,y:.35,z:.01},bottom:{x:0,y:-.35,z:.01}};
  const target=targets[preset];if(!target)return;
  const start={x:camera.position.x,y:camera.position.y,z:camera.position.z};const duration=600;const startTime=Date.now();
  function anim(){const elapsed=Date.now()-startTime;const t=Math.min(elapsed/duration,1);const ease=1-Math.pow(1-t,3);
    camera.position.x=start.x+(target.x-start.x)*ease;camera.position.y=start.y+(target.y-start.y)*ease;camera.position.z=start.z+(target.z-start.z)*ease;
    controls.update();if(t<1)requestAnimationFrame(anim)}
  anim();
}
