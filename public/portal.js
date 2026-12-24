function installPortal(){
  const bar=document.querySelector('.account-actions')
  const p=profile()
  const avatar=`<span class="portal-face">${esc(p.name.trim().slice(0,1).toUpperCase()||'B')}</span>`
  bar.innerHTML=`<button class="open-study-menu">Menu <i></i></button>
    <button data-ui="notifications" aria-label="Thông báo" class="portal-bell"><svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M11 3a1 1 0 0 1 2 0v1q6 1 6 8l2 5q0 1-1 1H4q-1 0-1-1l2-5q0-7 6-8zM9 19h6a3 3 0 0 1-6 0"/></svg></button>
    <button data-avatar aria-label="Tài khoản" aria-expanded="false">${avatar}</button>
    <aside class="portal-pop" hidden><div>${avatar}<div><strong>${esc(p.name)}</strong><small>${esc(p.email||school.user?.email||'Học viên trên thiết bị này')}</small></div></div>
    <a href="#profile">🪪　Hồ sơ của bạn</a><a href="#history">🕘　Lịch sử nộp bài</a><a href="#insights">📊　Thống kê học tập</a><a href="#help">🛟　Thông tin hỗ trợ</a>${schoolLinks()}</aside>`
  bar.querySelector('.open-study-menu').onclick=studyMenu
  const trigger=bar.querySelector('[data-avatar]'),pop=bar.querySelector('aside')
  function open(value){pop.hidden=!value;trigger.setAttribute('aria-expanded',String(value))}
  trigger.onclick=()=>open(pop.hidden)
  document.addEventListener('click',e=>{if(!trigger.contains(e.target))open(false)})
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){open(false);trigger.focus()}})
  document.querySelector('#support-fab').innerHTML='<span>Hỏi bài cùng <b>Siêu Trí Nhớ</b></span> 💬'
}
const portalDate=d=>d.toLocaleDateString('en-GB')
function renderDashboard(){
  const p=profile(), rows=allHistory(),today=plusDays(new Date(),0)
  const saved=studyStore.getItem('stn_profile')
  const exam=saved&&p.hasExam!==false&&p.exam?new Date(p.exam+'T00:00:00'):null
  const next=exam?schedule(p).filter(x=>x.date>=today).slice(0,3):[]
  app.innerHTML=`<div class="portal">
    <section class="portal-banner"><span>🎯</span><div><strong><em>Phá đảo tất cả</em> dạng đề IELTS cùng Siêu Trí Nhớ!</strong><small>Chốt đầu vào, mục tiêu, thời gian và nhận Practice Plan được “may đo” miễn phí cho bạn!</small></div><button data-ui="plan-setup">${saved?'Cập nhật':'Tạo'} Practice Plan</button></section>
    <h2>📗 <span>Siêu Trí Nhớ</span> đồng hành cùng bạn</h2>
    <div class="portal-grid">
      <section><h3>◎　Mục tiêu của bạn</h3><div class="portal-tiles"><button data-edit-score>Overall score<b>${saved&&p.hasTarget!==false?esc(p.target):'—'}<i>✎</i></b></button>${subjects.map(s=>`<button data-edit-score>${s}<b>${esc(p.goals?.[s]||'—')}</b></button>`).join('')}</div></section>
      <section><h3>🗓　Lịch thi</h3><div class="portal-tiles dates"><button data-edit-date>Ngày dự thi<b>${exam?portalDate(exam):'– / – / –'}<i>✎</i></b></button><div>Số ngày còn lại<b>${exam?Math.max(0,Math.round((exam-today)/86400000))+' ngày':'—'}</b></div></div></section>
      <section><h3><small class="legend">🟢 Có nộp bài</small>Biểu đồ “chăm chỉ” của bạn<small>Bấm vào ngày hoặc tuần để xem chi tiết số bài đã làm</small></h3><div id="portal-calendar"></div></section>
      <section><h3>Thống kê số bài đã làm trong tuần</h3><div id="portal-week"></div></section>
    </div>
    <h2><a href="#courses">Khóa học của tôi</a></h2><section class="portal-courses">${next.map(x=>`<a href="#test/${x.id}">${portalDate(new Date(x.date))} · ${esc(tests.find(t=>t.id===x.id)?.title||x.day)} ↗</a>`).join('')||'<span>Chưa có buổi học sắp tới</span>'}<a href="#plan">Kế hoạch của tôi ›</a><a href="#classroom">Lớp học ›</a></section>
    <h2>🕘 Lịch sử làm bài</h2><section class="portal-history"></section></div>`
  app.querySelectorAll('[data-edit-score]').forEach(b=>b.onclick=()=>portalEdit(false))
  app.querySelector('[data-edit-date]').onclick=()=>portalEdit(true)
  portalCalendar(today,rows)
  portalHistory(rows)
}
function portalCalendar(d,rows){
  const first=new Date(d.getFullYear(),d.getMonth(),1),week=monday(d)
  const cal=app.querySelector('#portal-calendar'),table=app.querySelector('#portal-week')
  let html=`<div class="portal-month"><button aria-label="Tháng trước" data-offset="-1">‹</button>Tháng ${d.getMonth()+1} / ${d.getFullYear()}<button aria-label="Tháng sau" data-offset="1">›</button></div><div class="portal-days"><span></span>${weekday.map(x=>`<span>${x}</span>`).join('')}`
  for(let i=0;i<6;i++){
    const start=plusDays(monday(first),7*i)
    if(start.getMonth()!==d.getMonth()&&i)break
    html+=`<button data-day="${+new Date(Math.max(+first,+start))}" class="${+week===+start?'chosen':''}">Tuần ${i+1}</button>`
    for(let j=0;j<7;j++){
      const day=plusDays(start,j)
      html+=day.getMonth()!==d.getMonth()?'<span></span>':`<button data-day="${+day}" class="${localDay(day)===localDay(d)?'chosen ':''}${onDay(rows,day).length?'submitted':''}">${day.getDate()}</button>`
    }
  }
  cal.innerHTML=html+'</div>'
  cal.onclick=e=>{
    const {offset,day}=e.target.dataset
    if(offset||day)portalCalendar(day?new Date(+day):new Date(first.getFullYear(),first.getMonth()+Number(offset),1),rows)
  }
  const days=weekday.map((_,i)=>plusDays(week,i))
  const line=(date,list)=>`<tr ${date?`class="${localDay(date)===localDay(d)?'current':''}"`:''}><td>${date?`<button data-detail="${+date}">${portalDate(date)}</button>`:'Tổng'}</td>${subjects.map(s=>`<td>${list.filter(r=>r.skill===s).length||'–'}</td>`).join('')}<td>${minutesSpent(list)}m</td></tr>`
  table.innerHTML=`<table><thead><tr>${['Ngày',...subjects,'Thời gian học'].map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>${days.map(date=>line(date,onDay(rows,date))).join('')}${line(null,days.flatMap(date=>onDay(rows,date)))}</tbody></table>`
  table.onclick=e=>{
    if(!e.target.dataset.detail)return
    const date=new Date(+e.target.dataset.detail),items=onDay(rows,date)
    platformDialog(`<h2>${portalDate(date)}</h2>${items.length?historyRows(items):'Chưa có bài nộp trong ngày này.'}`)
  }
}
function portalHistory(rows,skill='Writing',mode=0){
  const box=app.querySelector('.portal-history'),mock=skill==='Mock Test'
  const selected=rows.filter(r=>mock?r.examId?.startsWith('mock'):r.skill===skill)
  const modes=['Theo tên bài']
  if(['Reading','Listening'].includes(skill))modes.push('Theo dạng câu hỏi',skill==='Reading'?'Theo passage':'Theo section')
  const parts={}
  if(mode===2)for(const row of selected){
    const part=tests.find(t=>t.id===row.id)?.part||'Tổng hợp'
    ;(parts[part]??=[]).push(row)
  }
  const groups=mode===1?resultsByFormat(selected):mode===2?parts:{'':selected}
  box.innerHTML=`<div>${['Writing','Speaking','Reading','Listening','Mock Test'].map(s=>`<button data-hskill="${s}" aria-pressed="${skill===s}">${icons[s]||'▤'} ${s}</button>`).join('')}</div><nav>${modes.map((m,i)=>`<button data-mode="${i}" aria-pressed="${mode===i}">${m}</button>`).join('')}</nav>`+
    (selected.length?Object.entries(groups).map(([label,list])=>`${label?`<h3>${esc(label)}</h3>`:''}${historyRows(list)}`).join(''):`<center>📖<p>Bạn chưa nộp bài ${skill} nào.</p><a href="#${mock?'exam-detail/mock-academic':'practice/'+skill}">Luyện đề ngay ›</a></center>`)
  box.onclick=e=>{
    const b=e.target.closest('button')
    if(b?.dataset.hskill)portalHistory(rows,b.dataset.hskill)
    if(b?.dataset.mode)portalHistory(rows,skill,+b.dataset.mode)
  }
}
function portalEdit(dateMode){
  const p=profile(),now=plusDays(new Date(),0),exam=new Date(p.exam+'T00:00:00')
  const start=exam>=now?exam:now
  const options=(min,max,selected,step=1)=>Array.from({length:(max-min)/step+1},(_,i)=>{
    const value=min+i*step
    return `<option ${value===Number(selected)?'selected':''}>${value.toFixed(step===1?0:1)}</option>`
  }).join('')
  const modal=platformDialog(`<form class="portal-edit"><strong>${dateMode?'🗓':'IELTS'}</strong><h2>${dateMode?'Ngày dự thi':'Điểm IELTS mong muốn'}</h2>
    ${dateMode?`<div class="dates"><label>Năm<select name="year">${options(now.getFullYear(),Math.max(now.getFullYear()+10,start.getFullYear()),start.getFullYear())}</select></label><label>Tháng<select name="month"></select></label><label>Ngày<select name="day"></select></label></div>`:
    `<div>${subjects.map(s=>`<label>Điểm ${s}<select name="${s}">${options(0,9,p.goals?.[s]||p.target,.5)}</select></label>`).join('')}</div><p>Overall score <output></output></p>`}
    <footer><button>Lưu thông tin</button></footer></form>`)
  modal.classList.add('portal-modal')
  const form=modal.querySelector('form'),f=form.elements
  function update(){
    if(!dateMode){
      form.querySelector('output').value=(Math.round(subjects.reduce((n,s)=>n+Number(f[s].value),0)/2)/2).toFixed(1)+'/9.0'
      return
    }
    const y=+f.year.value,min=y===now.getFullYear()?now.getMonth()+1:1
    f.month.innerHTML=options(min,12,Math.max(min,+f.month.value||start.getMonth()+1))
    const m=+f.month.value,lo=y===now.getFullYear()&&m===min?now.getDate():1,hi=new Date(y,m,0).getDate()
    f.day.innerHTML=options(lo,hi,Math.min(hi,Math.max(lo,+f.day.value||start.getDate())))
  }
  form.onchange=update
  update()
  form.onsubmit=e=>{
    e.preventDefault()
    if(!studyStore.getItem('stn_profile')){p.hasTarget=false;p.hasExam=false}
    if(dateMode)p.hasExam=true
    else p.hasTarget=true
    if(dateMode)p.exam=[f.year,f.month,f.day].map(x=>x.value.padStart(2,'0')).join('-')
    else{
      p.goals=Object.fromEntries(new FormData(form))
      p.target=form.querySelector('output').value.split('/')[0]
    }
    studyStore.setItem('stn_profile',JSON.stringify(p))
    modal.close()
    renderDashboard()
  }
}

function renderCourses(){
  const courses=[['Listening',24],['Writing',28],['Speaking',24]]
  const syllabus=courses.map(([name,total])=>`<details class="criterion-card"><summary>${name} · ${total} buổi</summary><ol>${Array.from({length:total},(_,i)=>`<li>Buổi ${i+1} · Chờ bài giảng</li>`).join('')}</ol></details>`).join('')
  app.innerHTML=pageHeading('Tự học','Khóa học','Chương trình học theo buổi')+`<section class="section"><div class="container panel">${syllabus}<h2>Giáo trình trung tâm</h2>${['Ngữ pháp','Phát âm'].map(name=>`<details class="criterion-card"><summary>${name}</summary><p>Chưa có bài học.</p></details>`).join('')}</div></section>`
}
