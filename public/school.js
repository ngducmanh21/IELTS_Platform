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
  try{await loadMaterials()}catch(err){console.warn(err.message)}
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
    `<section class="section"><div class="container"><div class="panel"><div class="panel-title"><h2>Đồng bộ học tập</h2><button id="refresh-class" class="button-secondary">Cập nhật</button></div><p id="sync-message" role="status">Dữ liệu riêng của tài khoản trên máy chủ này.</p><p>AI văn bản · ${school.ai?'Đã cấu hình':'Chưa cấu hình'} · AI giọng nói · ${school.ai&&school.audio?'Đã cấu hình':'Chưa cấu hình'}</p><button class="text-button" id="backup-study">Tải bản sao dữ liệu học dạng JSON</button></div><section id="classes" class="panel"></section><div id="class-list" aria-live="polite">Đang tải bài…</div></div></section>`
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
    await showClasses(app.querySelector('#classes'))
    const {rows,teachers}=await schoolRequest('inbox')
    if(!list.isConnected)return
    const drafts=getHistory().filter(r=>['Writing','Speaking'].includes(r.skill))
    const submit=teacher?'':`<div class="panel"><h2>Gửi bài mới</h2>${!teachers.length?'<p>Chưa có giáo viên đăng ký trên máy chủ này.</p>':`<form id="teacher-submit" class="school-form">
    <label>Giáo viên<select name="teacher" required class="field-control"><option value="">Chọn giáo viên</option>${teachers.map(t=>`<option value="${t.id}">${esc(t.name)} · #${t.id}</option>`).join('')}</select></label>
    <label>Chọn bài đã làm<select id="my-paper" class="field-control"><option value="">Nhập bài mới</option>${drafts.map((r,i)=>`<option value="${i}">${esc(r.title)} · ${new Date(r.at).toLocaleString('vi-VN')}</option>`).join('')}</select></label>
    <label id="attach-label" hidden>Chọn bản ghi của lượt làm bài này<select name="clip" class="field-control"></select></label><label>Tiêu đề<input required maxlength="200" name="title" class="field-control"></label>
    <label>Đề bài và bài viết hoặc lời nói đã chép lại<textarea name="content" rows="9" required maxlength="30000" class="field-control"></textarea></label><button class="button-primary">Gửi cho giáo viên đã chọn</button></form>`}</div>`
    list.innerHTML=submit+`<div class="panel"><h2>${rows.filter(x=>!x.graded).length} bài chờ chấm · ${rows.length} bài đã gửi</h2>${rows.map(r=>`<details class="criterion-card"><summary>${esc(r.title)} · ${r.graded?'Band '+esc(r.band):'Chờ chấm'}</summary>
    <p>${esc(teacher?r.studentName:r.teacherName)} · ${new Date(r.created).toLocaleString('vi-VN')}</p><p class="essay-text">${esc(r.content)}</p>${(r.audioQuestions||[]).map(i=>`<button type="button" class="button-secondary" data-attachment="${r.id}" data-question="${i}">Nghe câu ${i+1}</button>`).join('')}${r.attached?`<button class="button-secondary" data-attachment="${r.id}">Nghe bản ghi</button>`:""}
    ${teacher?`<form class="school-form" data-grade="${r.id}">${markingFields(r)}<label>Band chung<input class="field-control" name="band" type="number" min="0" max="9" step="0.5" value="${esc(r.band)}" required></label><label>Nhận xét<textarea class="field-control" name="feedback" maxlength="16000" rows="5" required>${esc(r.feedback)}</textarea></label><button class="button-primary">Trả bài</button></form>`:`<p class="essay-text">${esc(r.feedback||'Đang đợi giáo viên phản hồi.')}
${r.criteria?esc(rubricLabels(r).map((label,i)=>label+' · '+JSON.parse(r.criteria)[i]).join(' · ')):''}
${esc(r.corrected||'')}</p>`}</details>`).join('')}</div>`
    list.querySelectorAll('[data-attachment]').forEach(button=>button.onclick=async()=>{
      try{
        const blob=await schoolRequest('attachment',{id:button.dataset.attachment,question:button.dataset.question})
        if(!button.isConnected)return
        const audio=document.createElement('audio')
        audio.controls=true
        audio.src=URL.createObjectURL(blob)
        playbackURLs.push(audio.src)
        button.replaceWith(audio)
      }catch(err){showSyncError(err)}
    })
    list.querySelectorAll('[data-ai-draft]').forEach(button=>button.onclick=async()=>{
      button.disabled=true
      try{const {draft}=await schoolRequest('draft-feedback',{id:button.form.dataset.grade});button.form.elements.feedback.value=draft}
      catch(err){showSyncError(err)}finally{button.disabled=false}
    })
    const pick=list.querySelector('#my-paper')
    if(pick)pick.onchange=()=>{
      const r=pick.value===''?null:drafts[Number(pick.value)],t=tests.find(x=>x.id===r?.id)
      list.querySelector('#attach-label').hidden=t?.skill!=='Speaking'
      pick.form.elements.clip.innerHTML='<option value="">Không đính kèm</option>'+(t?.prompts||[]).map((q,i)=>r.clipKeys!==undefined&&!r.clipKeys[i]?'':'<option value="'+esc(r.clipKeys?.[i]||(r.clipKeys===undefined?t.id+'-'+i:''))+'">'+esc(q)+'</option>').join('')
      pick.form.elements.title.value=r?.title||''
      pick.form.elements.content.value=r?[t?.prompt,r.essay||studyStore.getItem('stn_feedback_'+r.id+'_'+r.at+'_script')||Object.values(r.transcripts||{}).join('\n')||r.notes].filter(Boolean).join('\n\n'):''
    }
    list.onsubmit=async event=>{
      event.preventDefault()
      const f=event.target,data=Object.fromEntries(new FormData(f))
      if(f.dataset.grade)data.criteria=[0,1,2,3].map(i=>Number(data['criterion'+i]))
      const submit=event.submitter||f.querySelector('button:not([type=button])')
      if(submit.disabled)return
      submit.disabled=true
      try{
        await schoolRequest(teacher?'grade':'submit',{...data,id:f.dataset.grade,lesson:drafts[pick?.value]?.id||''})
        toast(teacher?'Đã trả bài.':'Đã gửi bài.')
        if(list.isConnected)renderClassroom()
      }catch(err){showSyncError(err);submit.disabled=false}
    }
  }catch(err){list.textContent=err.message}
}
function assignmentInput(w){
  const lesson=tests.find(t=>t.id===w.lesson),history=getHistory().filter(r=>r.id===w.lesson)
  if(lesson?.skill!=='Speaking')return `<label>Bài nộp<textarea name="content" required maxlength="30000">${esc(history[0]?.essay||'')}</textarea></label>`
  const attempts=history.filter(r=>Object.keys(r.clipKeys||{}).length)
  if(!attempts.length)return '<p>Hãy hoàn thành một lượt ghi âm Speaking rồi quay lại nộp bài.</p>'
  return `<label>Lượt ghi âm<select name="speakingAttempt" required>${attempts.map(r=>`<option value="${r.at}">${new Date(r.at).toLocaleString('vi-VN')} · ${Object.keys(r.clipKeys).length} bản ghi</option>`).join('')}</select></label><label>Ghi chú<textarea name="content" maxlength="30000"></textarea></label>`
}
async function showClasses(host){
  const teacher=school.user.role==='teacher'
  const {classes}=await schoolRequest('classes')
  if(!host.isConnected)return
  const studentOptions=c=>c.members.map(m=>`<option value="${m.id}">${esc(m.name)} (#${m.id})</option>`).join('')
  host.innerHTML=`<h2>Lớp học</h2><form data-operation="${teacher?'create-class':'join-class'}" class="school-form"><label>${teacher?'Tên lớp':'Mã tham gia'}<input class="field-control" name="${teacher?'name':'code'}" required maxlength="100"></label><button class="button-primary">${teacher?'Tạo lớp':'Tham gia lớp'}</button></form>`+classes.map(c=>`
    <details class="criterion-card"><summary>${esc(c.name)}</summary>${teacher?`<p>Mã tham gia <b>${esc(c.code)}</b></p><h3>Học viên (${c.members.length})</h3><ul>${c.members.map(m=>`<li>${esc(m.name)} (#${m.id})</li>`).join('')}</ul>`:''}
    ${teacher&&c.members.length?`<form class="school-form" data-operation="assign"><input type="hidden" name="class" value="${c.id}"><label>Đề luyện<select name="lesson" class="field-control">${tests.filter(t=>!t.hidden).map(t=>`<option value="${esc(t.id)}">${esc(t.skill+' · '+t.title)}</option>`).join('')}</select></label><label>Giao cho<select class="field-control" name="student"><option value="0">Cả lớp</option>${studentOptions(c)}</select></label><label>Hạn nộp<input type="datetime-local" class="field-control" name="due" required></label><button class="button-primary">Giao bài</button></form>
    <details><summary>Đặt lại mật khẩu học viên</summary><form class="school-form" data-operation="reset-student"><input type="hidden" name="class" value="${c.id}"><label>Học viên<select name="student">${studentOptions(c)}</select></label><label>Mật khẩu mới<input type="password" autocomplete="new-password" name="password" required minlength="10" maxlength="200"></label><button>Đặt lại mật khẩu</button></form></details>`:''}
    <h3>Bài tập</h3>${c.work.map(w=>`<article class="criterion-card"><b>${esc(w.title)}</b><p>${teacher?esc(w.studentName)+' · ':''}${w.graded?'Đã trả':w.review?(w.created>w.due?'Nộp muộn':'Đã nộp'):'Chưa làm'} · Hạn ${new Date(w.due).toLocaleString('vi-VN')}</p>
    ${teacher||w.review?'':`<a href="#test/${esc(w.lesson)}">Mở đề</a><form class="school-form" data-operation="submit-assignment"><input type="hidden" name="id" value="${w.id}">${assignmentInput(w)}<button data-lesson="${esc(w.lesson)}">Nộp cho giáo viên</button></form>`}</article>`).join('')||'<p>Chưa có bài tập.</p>'}</details>`).join('')
  if(teacher)importPanel(host)
  host.onsubmit=async event=>{
    event.preventDefault()
    const form=event.target,data=Object.fromEntries(new FormData(form)),button=form.querySelector('button')
    if(form.dataset.operation==='submit-assignment'&&tests.find(t=>t.id===button.dataset.lesson)?.skill==='Speaking'){
      const attempt=getHistory().find(r=>r.id===button.dataset.lesson&&String(r.at)===data.speakingAttempt)
      if(!attempt||!Object.keys(attempt.clipKeys||{}).length){toast('Hãy chọn lượt đã ghi âm.');return}
      data.clips=Object.entries(attempt.clipKeys).map(([i,key])=>({question:Number(i),key}))
      data.content=[data.content,...Object.values(attempt.transcripts||{})].filter(Boolean).join('\n')
    }
    if(data.due){data.due=new Date(data.due).getTime();data.title=tests.find(t=>t.id===data.lesson)?.title}
    button.disabled=true
    try{if(form.dataset.operation==="import-material")await importForm(form);else await schoolRequest(form.dataset.operation,data);toast('Đã lưu');renderClassroom()}
    catch(err){button.disabled=false;showSyncError(err)}
  }
}

function rubricLabels(review){
  const speaking=tests.find(t=>t.id===review.lesson)?.skill==='Speaking'||review.attached
  return speaking?['Fluency and coherence','Lexical resource','Grammatical range and accuracy','Pronunciation']:['Task achievement / response','Coherence and cohesion','Lexical resource','Grammatical range and accuracy']
}
function markingFields(review){
  const bands=review.criteria?JSON.parse(review.criteria):[]
  return rubricLabels(review).map((name,i)=>`<label>${name}<input class="field-control" name="criterion${i}" type="number" min="0" max="9" step="0.5" required value="${bands[i]??''}"></label>`).join('')+`<label>Sửa trực tiếp trên bài<textarea name="corrected" rows="8" maxlength="40000">${esc(review.corrected??review.content)}</textarea></label><button type="button" class="button-secondary" data-ai-draft>Soạn nhận xét nháp bằng AI</button>`
}
let importedWords=[]
async function loadMaterials(){
  if(!school.user)return
  const {items}=await schoolRequest('materials')
  importedWords=items.filter(t=>t.skill==='Vocabulary').flatMap(t=>t.words)
  tests.push(...items.filter(t=>t.skill!=='Vocabulary'&&!tests.some(x=>x.id===t.id)))
}
function importPanel(host){
  host.insertAdjacentHTML('beforeend',`<details class="criterion-card"><summary>Nhập đề hoặc bộ từ vựng</summary>
  <p>Nhập mỗi đề dưới dạng JSON. Với Listening, chọn thêm tệp âm thanh. Số thứ tự đáp án trắc nghiệm bắt đầu từ 0.</p>
  <pre style="white-space:pre-wrap">${esc(JSON.stringify({skill:'Reading',title:'Tên đề',passage:'Bài đọc',questions:[{type:'gap',q:'Câu hỏi',answer:'Đáp án',why:'Giải thích'}]},null,2))}</pre>
  <p>Writing dùng part (1–2) và prompt. Speaking dùng part (1–3) và danh sách prompts. Bộ từ dùng skill “Vocabulary”, title và danh sách words gồm word, meaning, example.</p>
  <form data-operation="import-material" class="school-form"><label>Tệp JSON<input type="file" name="file" accept=".json" required></label><label>Audio Listening<input type="file" name="audioFile" accept="audio/mpeg,audio/wav,audio/mp4,audio/ogg"></label><button class="button-primary">Nhập học liệu</button></form></details>`)
}
async function importForm(form){
  const material=JSON.parse(await form.elements.file.files[0].text())
  const file=form.elements.audioFile.files[0]
  if(file&&file.size>7000000)throw Error('Audio tối đa 7 MB.')
  const audio=file?await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)}):null
  await schoolRequest('import-material',{material,audio})
  await loadMaterials()
}
