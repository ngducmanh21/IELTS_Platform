let school={study:{},ready:false},syncJob=null,dirty=false,saveTimer
const studyStore={
  getItem(key){return school.user?(school.study[key]??null):localStorage.getItem(key)},
  setItem(key,value){
    if(!school.user)return localStorage.setItem(key,value)
    if(school.study[key]===String(value))return
    school.study[key]=String(value)
    queueStudySave()
  },
  removeItem(key){
    if(!school.user)return localStorage.removeItem(key)
    delete school.study[key]
    queueStudySave()
  }
}
async function schoolRequest(path,data={},clip){
  const headers={'Content-Type':data instanceof Blob?data.type:'application/json','X-Student-Id':String(school.user?.id||0)}
  if(clip)headers['X-Clip']=clip
  const response=await fetch('/api/school/'+path,{method:'POST',headers,body:data instanceof Blob?data:JSON.stringify(data)})
  if((path==='listen'||path==='attachment')&&response.ok)return response.status===204?null:response.blob()
  const result=await response.json().catch(()=>({error:'Máy chủ tài khoản chưa hoạt động.'}))
  if(!response.ok||result.error)throw Error(result.error||'Không thể kết nối.')
  return result
}
function queueStudySave(){
  dirty=true
  clearTimeout(saveTimer)
  saveTimer=setTimeout(()=>syncStudy().catch(showSyncError),350)
}
function showSyncError(err){
  const bar=document.querySelector('#sync-message')
  if(bar)bar.textContent=err.message
  toast(err.message)
}
async function syncStudy(){
  if(!school.user)return
  if(syncJob)await syncJob
  if(!dirty)return
  const study={...school.study}
  dirty=false
  syncJob=schoolRequest('sync',{version:school.user.version,study}).then(r=>{
    school.user.version=r.version
    const bar=document.querySelector('#sync-message')
    if(bar)bar.textContent='Đã đồng bộ lúc '+new Date().toLocaleTimeString('vi-VN')
  }).catch(err=>{dirty=true;throw err}).finally(()=>{syncJob=null})
  await syncJob
  if(dirty)return syncStudy()
}
window.addEventListener('beforeunload',e=>{if(dirty||syncJob){e.preventDefault();e.returnValue=''}})
document.addEventListener('visibilitychange',()=>{if(document.hidden)syncStudy().catch(showSyncError)})
async function startSchool(){
  try{school={...await schoolRequest('session'),ready:true}}catch{school.ready=false}
  initializePlatform()
  initializeCompletion()
  installMenu()
  window.addEventListener('hashchange',route)
  route()
}
function renderAuth(mode){
  if(school.user){location.hash='#profile';return}
  const register=mode==='register'
  app.innerHTML=`<section class="auth-page"><div class="auth-intro"><span class="eyebrow">SIÊU TRÍ NHỚ ENGLISH</span><h1>Học và nhận phản hồi</h1><p>Đồng bộ bài làm và sổ từ trên cùng máy chủ. Chọn giáo viên khi bạn muốn gửi bài.</p><a href="#dashboard">Tiếp tục với tư cách khách</a></div><div class="auth-card"><h2>${register?'Tạo tài khoản':'Đăng nhập'}</h2>
  ${school.ready?`<form id="school-auth">${register?'<label>Họ tên<input required name="name" maxlength="90" autocomplete="name"></label>':''}
  <label>Email<input name="email" type="email" required autocomplete="email"></label>
  <label>Mật khẩu<input name="password" type="password" required minlength="10" maxlength="200" autocomplete="${register?'new-password':'current-password'}" placeholder="Ít nhất 10 ký tự"></label>
  ${register?'<details><summary>Đăng ký giáo viên</summary><label>Mã mời của quản trị viên<input type="password" name="invite" autocomplete="off"></label></details>':''}
  <button class="button-primary">${register?'Tạo tài khoản':'Đăng nhập'}</button><p role="alert"></p></form>
  <a href="#auth/${register?'login':'register'}">${register?'Đã có tài khoản? Đăng nhập':'Chưa có tài khoản? Đăng ký'}</a>`:'<p>Hãy chạy phiên bản máy chủ Node để dùng tài khoản.</p>'}</div></section>`
  const form=app.querySelector('#school-auth')
  if(form)form.onsubmit=async e=>{
    e.preventDefault()
    form.querySelector('button').disabled=true
    try{
      await schoolRequest(register?'register':'login',Object.fromEntries(new FormData(form)))
      location.replace(location.pathname+'#classroom')
      location.reload()
    }catch(err){form.querySelector('[role=alert]').textContent=err.message;form.querySelector('button').disabled=false}
  }
}
function schoolLinks(){
  return school.user?'<a href="#classroom">Lớp học & chấm bài</a><button class="text-button" data-school-logout>Đăng xuất</button>':'<a href="#auth/login">Đăng nhập</a>'
}
document.addEventListener('click',async e=>{
  if(!e.target.closest('[data-school-logout]'))return
  try{
    await syncStudy()
    await schoolRequest('logout')
    location.replace(location.pathname+'#auth/login')
    location.reload()
  }catch(err){showSyncError(err)}
})
async function renderClassroom(){
  if(!school.user){location.hash='#auth/login';return}
  const teacher=school.user.role==='teacher'
  app.innerHTML=pageHeading(teacher?'Giáo viên':'Học viên',teacher?'Bài cần chấm':'Bài gửi giáo viên',esc(school.user.name),' <a class="button-secondary" href="#profile">Hồ sơ</a><button class="button-secondary" data-school-logout>Đăng xuất</button>')+
    `<section class="section"><div class="container"><div class="panel"><div class="panel-title"><h2>Đồng bộ học tập</h2><button id="refresh-class" class="button-secondary">Cập nhật</button></div><p id="sync-message" role="status">Dữ liệu riêng của tài khoản trên máy chủ này.</p><p>AI văn bản · ${school.ai?'Đã cấu hình':'Chưa cấu hình'} · AI giọng nói · ${school.ai&&school.audio?'Đã cấu hình':'Chưa cấu hình'}</p><button class="text-button" id="backup-study">Tải bản sao dữ liệu học dạng JSON</button></div><div id="class-list" aria-live="polite">Đang tải bài…</div></div></section>`
  const list=app.querySelector('#class-list')
  app.querySelector('#backup-study').onclick=()=>{
    const a=document.createElement('a')
    a.download='study.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(school.study)],{type:'application/json'}))
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  app.querySelector('#refresh-class').onclick=async()=>{
    try{await syncStudy();location.reload()}catch(err){showSyncError(err)}
  }
  try{
    await syncStudy()
    const {rows,teachers}=await schoolRequest('inbox')
    if(!list.isConnected)return
    const drafts=getHistory().filter(r=>['Writing','Speaking'].includes(r.skill))
    const submit=teacher?'':`<div class="panel"><h2>Gửi bài mới</h2>${!teachers.length?'<p>Chưa có giáo viên đăng ký trên máy chủ này.</p>':`<form id="teacher-submit" class="school-form">
    <label>Giáo viên<select name="teacher" required class="field-control"><option value="">Chọn giáo viên</option>${teachers.map(t=>`<option value="${t.id}">${esc(t.name)} · #${t.id}</option>`).join('')}</select></label>
    <label>Chọn bài đã làm<select id="my-paper" class="field-control"><option value="">Nhập bài mới</option>${drafts.map((r,i)=>`<option value="${i}">${esc(r.title)} · ${new Date(r.at).toLocaleString('vi-VN')}</option>`).join('')}</select></label>
    <label id="attach-label" hidden>Chọn bản ghi gần nhất để gửi kèm<select name="clip" class="field-control"></select></label><label>Tiêu đề<input required maxlength="200" name="title" class="field-control"></label>
    <label>Đề bài và bài viết hoặc lời nói đã chép lại<textarea name="content" rows="9" required maxlength="30000" class="field-control"></textarea></label><button class="button-primary">Gửi cho giáo viên đã chọn</button></form>`}</div>`
    list.innerHTML=submit+`<div class="panel"><h2>${rows.filter(x=>!x.graded).length} bài chờ chấm · ${rows.length} bài đã gửi</h2>${rows.map(r=>`<details class="criterion-card"><summary>${esc(r.title)} · ${r.graded?'Band '+esc(r.band):'Chờ chấm'}</summary>
    <p>${esc(teacher?r.studentName:r.teacherName)} · ${new Date(r.created).toLocaleString('vi-VN')}</p><p class="essay-text">${esc(r.content)}</p>${r.attached?`<button class="button-secondary" data-attachment="${r.id}">Nghe bản ghi</button>`:""}
    ${teacher?`<form class="school-form" data-grade="${r.id}"><label>Band<input class="field-control" name="band" type="number" min="0" max="9" step="0.5" value="${esc(r.band)}" required></label><label>Nhận xét<textarea class="field-control" name="feedback" maxlength="16000" rows="5" required>${esc(r.feedback)}</textarea></label><button class="button-primary">Trả bài</button></form>`:`<p class="essay-text">${esc(r.feedback||'Đang đợi giáo viên phản hồi.')}</p>`}</details>`).join('')}</div>`
    list.querySelectorAll('[data-attachment]').forEach(button=>button.onclick=async()=>{
      try{
        const blob=await schoolRequest('attachment',{id:button.dataset.attachment})
        if(!button.isConnected)return
        const audio=document.createElement('audio')
        audio.controls=true
        audio.src=URL.createObjectURL(blob)
        playbackURLs.push(audio.src)
        button.replaceWith(audio)
      }catch(err){showSyncError(err)}
    })
    const pick=list.querySelector('#my-paper')
    if(pick)pick.onchange=()=>{
      const r=pick.value===''?null:drafts[Number(pick.value)],t=tests.find(x=>x.id===r?.id)
      list.querySelector('#attach-label').hidden=t?.skill!=='Speaking'
      pick.form.elements.clip.innerHTML='<option value="">Không đính kèm</option>'+(t?.prompts||[]).map((q,i)=>'<option value="'+esc(t.id)+'-'+i+'">'+esc(q)+'</option>').join('')
      pick.form.elements.title.value=r?.title||''
      pick.form.elements.content.value=r?[t?.prompt,r.essay||studyStore.getItem('stn_feedback_'+r.id+'_'+r.at+'_script')||Object.values(r.transcripts||{}).join('\n')||r.notes].filter(Boolean).join('\n\n'):''
    }
    list.onsubmit=async event=>{
      event.preventDefault()
      const f=event.target,data=Object.fromEntries(new FormData(f))
      f.querySelector('button').disabled=true
      try{
        await schoolRequest(teacher?'grade':'submit',{...data,id:f.dataset.grade,lesson:drafts[pick?.value]?.id||''})
        toast(teacher?'Đã trả bài.':'Đã gửi bài.')
        if(list.isConnected)renderClassroom()
      }catch(err){showSyncError(err);f.querySelector('button').disabled=false}
    }
  }catch(err){list.textContent=err.message}
}
