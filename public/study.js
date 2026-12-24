const subjects=['Reading','Listening','Writing','Speaking']
const weekday=['T2','T3','T4','T5','T6','T7','CN']
const localDay=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
const plusDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n)
const monday=d=>plusDays(d,-((d.getDay()+6)%7))
const minutesSpent=rows=>Math.round(rows.reduce((n,r)=>n+(Number(r.elapsed)||0),0)/60)
const onDay=(rows,d)=>rows.filter(r=>localDay(new Date(r.at))===localDay(d))
const accuracy=rows=>{
  const total=rows.reduce((n,r)=>n+(r.total||0),0)
  return total?Math.round(100*rows.reduce((n,r)=>n+(r.score||0),0)/total)+'%':'—'
}
const goalFields=p=>`<h3>Mục tiêu từng kỹ năng</h3><div class="form-two">${subjects.map(s=>`<label>${s}<select class="field-control" name="${s}"><option value="">Theo Overall</option>${Array.from({length:19},(_,i)=>(i/2).toFixed(1)).map(v=>`<option ${p.goals?.[s]===v?'selected':''}>${v}</option>`).join('')}</select></label>`).join('')}</div>`
function createSchedule(p){
  const history=allHistory()
  const priority=s=>{
    const results=history.filter(r=>r.skill===s)
    return Number(p.goals?.[s]||p.target)-Number(p.current)+(1-(parseInt(accuracy(results))||0)/100)
  }
  const skills=[...subjects].sort((a,b)=>priority(b)-priority(a))
  const pools=skills.map(s=>tests.filter(t=>!t.hidden&&t.skill===s).sort((a,b)=>{
    const rank=t=>Number(history.some(r=>r.id===t.id))*10+Number(t.minutes>Number(p.minutes))*4+Number(!t.level?.includes(Number(p.current)>=6.5?'C1':'B1'))
    return rank(a)-rank(b)
  }))
  const start=plusDays(new Date(),0), end=new Date(p.exam+'T00:00:00')
  const slots=[]
  for(let i=0;i<364;i++){
    const date=plusDays(start,i)
    if(date>end)break
    const day=weekday[(date.getDay()+6)%7]
    if(!p.days.includes(day))continue
    const n=slots.length,pool=pools[n%4],test=pool[Math.floor(n/4)%pool.length]
    slots.push({date:date.getTime(),day,id:test.id,week:1+Math.floor(i/7)})
  }
  return slots
}
function schedule(p){
  const key=JSON.stringify([p.days,p.current,p.target,p.goals,p.minutes,p.exam])
  let saved=storageRead('stn_schedule',{})
  if(saved.key!==key){
    saved={key,slots:createSchedule(p)}
    studyStore.setItem('stn_schedule',JSON.stringify(saved))
  }
  return saved.slots
}
function renderPlan(){
  if(!studyStore.getItem('stn_profile') || profile().hasExam===false){
    app.innerHTML=pageHeading('Practice Plan','Lộ trình học của bạn','Chọn mục tiêu, ngày thi và ngày học để tạo lịch.', '<button class="button-primary" data-ui="plan-setup">Thiết lập lộ trình</button>')
    return
  }
  const p=profile(), slots=schedule(p),checks=storageRead('stn_plan_checks',{})
  const week=ui.planWeek||slots.find(x=>x.date>=plusDays(new Date(),0))?.week||slots.at(-1)?.week
  const tasks=slots.filter(x=>x.week===week)
  const done=x=>checks[x.date+'-'+x.id]??allHistory().some(r=>r.id===x.id&&r.at>=x.date&&r.at<plusDays(new Date(x.date),1))
  app.innerHTML=pageHeading('Practice Plan','Lộ trình chinh phục IELTS',`Band ${esc(p.current)} → ${esc(p.target)} · ${esc(p.minutes)} phút/buổi · Thi ngày ${new Date(p.exam+'T00:00:00').toLocaleDateString('vi-VN')}`,'<button class="button-primary" data-ui="plan-setup">Thiết lập lộ trình</button>')+
  `<section class="section"><div class="container plan-layout"><aside class="panel week-list"><h3>${slots.filter(done).length}/${slots.length} buổi đã học</h3><a href="#exam-detail/mock-academic">Kiểm tra đầu vào</a><div class="plan-weeks">${[...new Set(slots.map(x=>x.week))].map(w=>`<button data-plan-week="${w}" class="${w===week?'active':''}">Tuần ${w}<small>${shortDate(slots.find(x=>x.week===w).date)}</small></button>`).join('')}</div></aside>
  <div><div class="panel-title"><h2>${tasks.length?`Tuần ${week} · ${tasks.filter(done).length}/${tasks.length} buổi`:'Hãy chọn ngày thi và ngày học mới'}</h2><a href="#insights">Theo dõi tiến bộ</a></div>
  ${tasks.map(x=>{
    const t=tests.find(t=>t.id===x.id),review=Math.max(0,p.minutes-t.minutes)
    return `<article class="plan-task ${done(x)?'completed':''}"><label><input type="checkbox" data-plan-check="${x.date}-${x.id}" ${done(x)?'checked':''}>${x.day} · ${shortDate(x.date)}</label><div><span class="chip red">${t.skill}</span><h3>${esc(t.title)}</h3><p>${Math.min(t.minutes,p.minutes)} phút luyện ${review?`· ${review} phút chữa bài và ôn từ`:''}</p></div><a class="button-secondary" href="#test/${x.id}">${done(x)?'Luyện lại':'Bắt đầu'}</a></article>`
  }).join('')}<p class="notice-box">Ưu tiên kỹ năng cần cải thiện và đề chưa làm. Lịch được lập tối đa 52 tuần. Thiết lập lại để cập nhật theo kết quả mới.</p></div></div></section>`
}
function attempt(id){
  const at=Number(location.hash.split('/')[2])
  return getHistory().find(r=>r.id===id&&(!at||r.at===at))
}
function mistakes(t,r){
  return t.questions.map((q,i)=>i).filter(i=>!r||!answerCorrect(t.questions[i],r.answers?.[i]))
}
function renderRemedial(id){
  const original=tests.find(x=>x.id===id&&x.questions),t=original?.serverGraded?structuredClone(original):original
  if(!t){location.hash='#history';return}
  const r=attempt(id);if(t.serverGraded&&r?.feedback)t.questions.forEach((q,i)=>Object.assign(q,r.feedback[i]));const list=mistakes(t,r)
  let pos=0
  const draw=()=>{
    const i=list[pos],q=t.questions[i]
    const back=`#review/${id}${r?'/'+r.at:''}`
    app.innerHTML=pageHeading('Luyện lại câu sai',t.title,`Đã sửa ${pos}/${list.length} câu`,`<a class="button-secondary" href="${back}">Về báo cáo</a>`)+
    `<section class="section"><div class="container remedial-layout"><article class="panel"><h2>${t.skill==='Reading'?'Bài đọc':'Bài nghe'}</h2>${t.audioFile?`<audio controls src="${audioPath(t)}"></audio>`:''}<details ${t.passage?'open':''}><summary>Nội dung</summary><p class="essay-text">${esc(t.passage||t.audio)}</p></details></article><aside class="panel" id="retry">
    ${q?`<h2>Câu ${i+1} · ${esc(q.q)}</h2><p>${t.skill==='Reading'?'Xác định từ khóa, tìm câu diễn đạt cùng ý rồi kiểm tra từ phủ định.':'Dự đoán loại thông tin cần nghe. Chú ý chi tiết người nói sửa lại sau đó.'}</p>
    <form>${q.type==='gap'?'<input class="field-control" name="value" required>':q.type==='order'?q.answer.map((_,n)=>`<label>Vị trí ${n+1}<select class="field-control" name="value" required><option value="">Chọn</option>${q.options.map((o,j)=>`<option value="${j}">${esc(o)}</option>`).join('')}</select></label>`).join(''):q.options.map((o,j)=>`<p><label><input type="${q.type==='multi'?'checkbox':'radio'}" name="value" value="${j}"> ${esc(o)}</label></p>`).join('')}
    <button class="button-primary">Kiểm tra</button><p role="status"></p></form><details><summary>Xem giải thích</summary>${esc(q.why)} · ${esc(answerLabel(q,q.answer))}</details>`:'<h2>Không còn câu sai cần sửa</h2><a href="#practice">Chọn đề tiếp theo</a>'}</aside></div></section>`
    const form=app.querySelector('#retry form')
    if(form)form.onsubmit=e=>{
      e.preventDefault()
      const values=new FormData(form).getAll('value')
      if(!answerCorrect(q,Array.isArray(q.answer)?values:values[0])){
        form.querySelector('[role=status]').textContent='Chưa đúng. Đối chiếu lại với nội dung hoặc mở giải thích.'
        return
      }
      form.innerHTML=`<p>Chính xác! ${esc(q.why)}</p><button type="button" class="button-primary">Tiếp tục</button>`
      form.querySelector('button').onclick=()=>{pos++;draw()}
    }
  }
  draw()
}
function renderInsights(){
  app.innerHTML=pageHeading('Phân tích bài làm','Tiến bộ theo dạng đề','Tỷ lệ đúng dựa trên câu Đọc và Nghe. Viết và Nói được tính theo số lượt nộp.','<a class="button-primary" href="#plan">Lập lịch ôn</a>')+`<section class="section"><div class="container panel"><div class="form-two"><select aria-label="Kỹ năng" class="field-control"><option value="">Bốn kỹ năng</option>${subjects.map(s=>`<option>${s}</option>`).join('')}</select><select aria-label="Thời gian" class="field-control"><option value="0">Tất cả thời gian</option><option value="7">7 ngày qua</option><option value="30">30 ngày qua</option><option value="90">90 ngày qua</option></select></div><div id="analysis-results"></div></div></section>`
  const [skill,period]=app.querySelectorAll('select')
  const update=()=>{
    const rows=allHistory().filter(r=>(!skill.value||r.skill===skill.value)&&(!+period.value||r.at>=plusDays(new Date(),1-period.value)))
    const groups=resultsByFormat(rows)
    app.querySelector('#analysis-results').innerHTML=`<h2>${rows.length} lượt nộp · ${minutesSpent(rows)} phút</h2>${Object.entries(groups).map(([name,items])=>`<details class="criterion-card"><summary>${esc(name)} · ${items.length} bài ${items[0].total?' · Đúng '+accuracy(items):''}</summary>${items.map(r=>`<a class="today-task" href="#review/${r.id}/${r.at}">${shortDate(r.at)} · ${esc(r.title)} ${r.total?r.score+'/'+r.total:''} ›</a>`).join('')}</details>`).join('')||'<a href="#practice">Luyện đề để có dữ liệu phân tích</a>'}
    <h2>Câu cần ôn</h2>${rows.filter(r=>r.total&&r.score<r.total).map(r=>`<a class="today-task" href="#remedial/${r.id}/${r.at}">${esc(r.title)} · ${r.total-r.score} câu · ${shortDate(r.at)} ›</a>`).join('')||'Không có câu sai trong khoảng này.'}`
  }
  skill.onchange=period.onchange=update
  update()
}
function renderLibrary(){
  const words=location.hash==='#words'
  if(!words){renderWritingModels();return}
  const items=vocabularyItems()
  app.innerHTML=pageHeading('Tự học','Sổ từ rút gọn','Chọn từ để xem nghĩa và ví dụ.','<a class="button-primary" href="#vocabulary">Sổ đầy đủ</a>')+`<section class="section"><div class="container panel"><input type="search" class="field-control" placeholder="Tìm kiếm…" aria-label="Tìm kiếm">${items.map(x=>`<details class="criterion-card"><summary>${esc(x.word)}${x.sample?' · mẫu':''}</summary><p>${esc(x.meaning)}</p><p>${esc(x.example)}</p><button class="text-button" data-listen="${esc(x.word)}">Nghe phát âm</button></details>`).join('')}</div></section>`
  app.querySelector('input').oninput=e=>app.querySelectorAll('details').forEach(d=>d.hidden=!d.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
}
function renderWritingModels(){
  const models=tests.filter(t=>t.skill==='Writing'&&(t.modelEssay?.trim()||['writing-table','writing-cities'].includes(t.id)))
  const fromYouPass=models.filter(t=>t.source==='YouPass').length
  app.innerHTML=pageHeading('Tự học','Bài mẫu Writing',`${models.length} bài mẫu · ${fromYouPass} bài từ YouPass`,'<a class="button-primary" href="#practice/Writing">Luyện Writing</a>')+`<section class="section"><div class="container panel"><input type="search" class="field-control" placeholder="Tìm theo tên hoặc nội dung đề…" aria-label="Tìm bài mẫu"><label>Phần thi<select class="field-control" id="writing-model-task"><option value="">Tất cả</option><option value="1">Task 1</option><option value="2">Task 2</option></select></label><div id="writing-model-results"></div><nav class="pagination-controls" aria-label="Phân trang bài mẫu"></nav></div></section>`
  const input=app.querySelector('input'),results=app.querySelector('#writing-model-results'),nav=app.querySelector('nav')
  const task=app.querySelector('#writing-model-task')
  const pageSize=20
  let page=0
  function show(){
    const query=input.value.trim().toLowerCase()
    const filtered=models.filter(t=>(!task.value||String(t.task)===task.value)&&[t.title,t.prompt,'Task '+t.task,t.source].join(' ').toLowerCase().includes(query))
    results.innerHTML=filtered.slice(page*pageSize,(page+1)*pageSize).map(t=>`<details class="criterion-card"><summary>${esc(t.title)} · Task ${t.task}</summary><p>${esc(t.prompt)}</p>${t.chartImage?`<img class="model-chart" loading="lazy" alt="${esc(t.title)}" src="${esc(t.chartImage)}">`:''}<p class="essay-text">${esc(sampleEssayFor(t))}</p><a class="button-secondary" href="#test/${esc(t.id)}">Tự viết</a> ${t.source==='YouPass'&&t.modelSource?`<a href="${esc(t.modelSource)}" target="_blank" rel="noopener noreferrer">Bài gốc trên YouPass</a>`:''} ${t.essaySource?`<a href="${esc(t.essaySource)}" target="_blank" rel="noopener noreferrer">Nguồn bài mẫu</a>`:''}</details>`).join('')||'<p>Không tìm thấy bài mẫu phù hợp.</p>'
    const pages=Math.ceil(filtered.length/pageSize)
    nav.innerHTML=pages>1?`<button data-step="-1" ${page===0?'disabled':''}>Trước</button><span>Trang ${page+1}/${pages}</span><button data-step="1" ${page+1===pages?'disabled':''}>Sau</button>`:''
  }
  input.oninput=task.onchange=()=>{page=0;show()}
  nav.onclick=event=>{const button=event.target.closest('button[data-step]');if(button&&!button.disabled){page+=Number(button.dataset.step);show();input.scrollIntoView({block:'start'})}}
  show()
}

async function askCoach(form,body,key){
  const button=form.querySelector('button'),output=form.querySelector('.coach-answer')
  button.disabled=true
  output.textContent='Đang phân tích…'
  try{
    const res=await fetch('/api/coach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!res.ok)throw Error(res.status===503||res.status===404||res.status===405?'Chưa cấu hình dịch vụ AI trên máy chủ.':res.status===413?'Nội dung quá dài. Hãy rút ngắn và thử lại.':'Không nhận được phản hồi. Kiểm tra cấu hình AI và thử lại.')
    const {answer}=await res.json()
    output.textContent=answer
    if(key)studyStore.setItem(key,answer)
  }catch(err){output.textContent=err.message}
  finally{button.disabled=false}
}
function renderPersonalReport(t,r){
  const writing=t.skill==='Writing',text=writing?r.essay:r.notes
  const key='stn_feedback_'+t.id+'_'+r.at
  const target=t.task===1||t.chartType?150:250
  const words=numWords(text)
  app.innerHTML=pageHeading('Bài đã nộp',t.title,`${new Date(r.at).toLocaleString('vi-VN')} · ${minutesSpent([r])} phút`,'<a class="button-secondary" href="#history">Lịch sử</a>')+
  `<section class="section"><div class="container study-report"><article class="panel"><h2>${writing?'Bài viết':'Ghi chú'} · ${words} từ</h2><p>${esc(t.prompt)}</p><p class="essay-text">${esc(text||'Chưa có nội dung.')}</p>
  ${writing?`<p class="notice-box">${words>=target?'Đã đủ số từ':`Cần thêm ${target-words} từ để đạt ${target} từ`} · ${text?.trim()?text.trim().split(/\n+/).length:0} đoạn</p>`:'<h3>Bản ghi từng câu</h3><div id="my-recordings"></div>'}
  <a class="button-secondary" href="#test/${t.id}">Luyện lại</a> <a class="button-secondary" href="#classroom">Gửi giáo viên</a></article><aside class="panel"><label>Ghi chú khi xem lại<textarea data-review-note class="field-control" rows="4">${esc(studyStore.getItem(key+'_note')||'')}</textarea></label><h2>Tự kiểm tra</h2>${UI_MOCK.criteria[t.skill].map(([code,name,vi])=>`<p><label><input type="checkbox" data-self="${key+code}" ${studyStore.getItem(key+code)?'checked':''}> ${esc(name)} · ${esc(vi)}</label></p>`).join('')}
  <form><h2>Nhận xét AI</h2>${writing?'':`<textarea class="field-control" required placeholder="Nhập lời bạn đã nói để phân tích nội dung">${esc(studyStore.getItem(key+'_script')||Object.values(r.transcripts||{}).join('\n'))}</textarea><p>Chỉ đánh giá văn bản, không chấm phát âm.</p>`}
  <p class="muted">Gửi đề và ${writing?'bài viết':'lời đã nhập'} đến dịch vụ AI đã cấu hình. Điểm chỉ để tham khảo.</p>
  <button class="button-primary" ${writing&&!words?'disabled':''}>Gửi bài để nhận xét</button><p class="coach-answer" role="status">${esc(studyStore.getItem(key)||'')}</p></form></aside></div></section>`
  app.querySelector('[data-review-note]').oninput=e=>studyStore.setItem(key+'_note',e.target.value)
  app.querySelectorAll('[data-self]').forEach(box=>box.onchange=()=>box.checked?studyStore.setItem(box.dataset.self,'1'):studyStore.removeItem(box.dataset.self))
  const form=app.querySelector('form')
  form.onsubmit=e=>{
    e.preventDefault()
    const response=writing?text:form.querySelector('textarea').value
    if(!writing)studyStore.setItem(key+'_script',response)
    askCoach(form,{mode:t.skill,prompt:writing?t.prompt:t.prompts.join('\n'),response},key)
  }
  if(!writing)loadLatestRecordings(t,app.querySelector('#my-recordings'),r.clipKeys,r.transcripts)
}
const playbackURLs=[]
async function loadLatestRecordings(t,host,clipKeys,transcripts){
  try{
    const db=school.user?null:await recordingDB()
    const store=db?.transaction('audio').objectStore('audio')
    t.prompts.forEach((prompt,i)=>{
      const row=document.createElement('p')
      row.textContent=prompt+' · Chưa có bản ghi'
      host.append(row)
      if(transcripts?.[i]){
        const transcript=document.createElement('blockquote')
        transcript.textContent=transcripts[i]
        host.append(transcript)
      }
      const key=clipKeys===undefined?t.id+'-'+i:clipKeys[i]
      if(!key)return
      const req=store?store.get(key):{}
      if(!store)schoolRequest('listen',{},key).then(blob=>{req.result=blob;req.onsuccess()}).catch(()=>row.textContent='Không tải được bản ghi.')
      req.onsuccess=()=>{
        if(!req.result||!row.isConnected)return
        const audio=document.createElement('audio')
        audio.controls=true
        audio.setAttribute('aria-label','Nghe lại câu '+(i+1)+': '+prompt)
        audio.src=URL.createObjectURL(req.result)
        playbackURLs.push(audio.src)
        row.textContent=prompt
        row.append(audio)
        voiceFeedback(row,req.result,prompt)
      }
    })
    db?.close()
  }catch{host.textContent='Không thể mở bản ghi trên thiết bị này.'}
}
document.addEventListener('click',e=>{
  if(e.target.dataset.listen)pronounce(e.target.dataset.listen)
  if(!e.target.closest('[data-ask-tutor]'))return
  const t=currentTest
  const dialog=platformDialog(`<h2>Hỏi trợ giảng · ${t.skill}</h2><form><p>${esc(t.title)}</p><textarea class="field-control" placeholder="Bạn muốn hiểu rõ từ, cấu trúc hay cách làm nào?" required></textarea><p class="muted">Gửi câu hỏi và nội dung đề tới dịch vụ AI đã cấu hình.</p><button class="button-primary">Gửi câu hỏi</button><p class="coach-answer" role="status"></p></form>`)
  const form=dialog.querySelector('form')
  form.onsubmit=ev=>{
    ev.preventDefault()
    askCoach(form,{mode:'Tutor',prompt:[t.title,t.passage||t.audio||t.prompt,...(t.questions||[]).map(q=>q.q+' '+(q.options||[]).join(' / '))].join('\n'),response:form.querySelector('textarea').value})
  }
})

async function speechWav(blob){
  const ctx=new AudioContext()
  try{
    const buffer=await ctx.decodeAudioData(await blob.arrayBuffer())
    if(buffer.duration>240)throw Error('Bản ghi dài hơn 4 phút. Hãy dùng phần nhập lời nói.')
    const offline=new OfflineAudioContext(1,Math.ceil(buffer.duration*16000),16000)
    const source=offline.createBufferSource()
    source.buffer=buffer
    source.connect(offline.destination)
    source.start()
    const samples=(await offline.startRendering()).getChannelData(0)
    const bytes=new Uint8Array(44+samples.length*2),view=new DataView(bytes.buffer)
    const put=(offset,value)=>view.setUint32(offset,value,true)
    const label=(offset,str)=>bytes.set(new TextEncoder().encode(str),offset)
    label(0,'RIFF');put(4,bytes.length-8);label(8,'WAVEfmt ');put(16,16)
    put(20,65537);put(24,16000);put(28,32000);put(32,1048578)
    label(36,'data');put(40,bytes.length-44)
    samples.forEach((v,i)=>view.setInt16(44+i*2,Math.max(-1,Math.min(1,v))*32767,true))
    let binary=''
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
    return btoa(binary)
  }finally{await ctx.close()}
}
function voiceFeedback(row,blob,prompt){
  const form=document.createElement('form')
  form.innerHTML='<p class="muted">Gửi câu hỏi và bản ghi này đến mô hình AI hỗ trợ âm thanh.</p><button class="button-secondary">Phân tích bản ghi</button><p role="status" class="coach-answer"></p>'
  row.append(form)
  form.onsubmit=async e=>{
    e.preventDefault()
    const button=form.querySelector('button')
    button.disabled=true
    try{
      const audio=await speechWav(blob)
      await askCoach(form,{mode:'Audio',prompt,response:'Đánh giá câu trả lời trong bản ghi.',audio})
    }catch(err){form.querySelector('[role=status]').textContent=err.message}
    finally{button.disabled=false}
  }
}
function studyNotifications(){
  const scheduleRows=schedule(profile()).filter(x=>x.date>=plusDays(new Date(),0))
  const next=scheduleRows[0],due=vocabularyItems().filter(x=>!x.sample&&!x.learned&&(!x.nextDue||x.nextDue<=Date.now()))
  const errors=allHistory().filter(r=>r.total&&r.score<r.total)
  return [{title:'Lịch học',text:next?shortDate(next.date)+' · '+esc(tests.find(t=>t.id===next.id).title):'Thiết lập lịch học mới',route:'plan'},
    {title:'Ôn từ',text:due.length+' từ đã lưu đến hạn ôn',route:'vocabulary'},
    {title:'Luyện lại',text:errors.length+' lượt nộp có câu sai',route:'insights'}]
}
