const partNames={Reading:'Passage',Listening:'Section',Writing:'Task',Speaking:'Part'}
function testStatus(t){
  if(t.partIds){
    const state=storageRead('stn_full_'+t.id,null)
    return state&&!state.completed?'Phần '+(state.index+1)+' / '+t.partIds.length:''
  }
  const d=readDraft(t.id)
  return d.essay||d.notes||Object.values(d.answers||{}).some(v=>String(v).trim())?'Đang làm':''
}
function bankCard(t,done){
  const status=testStatus(t),full=!!t.partIds
  const label=full?(t.kind==='mock'?'Mock Test':'Full Test'):partNames[t.skill]+' '+t.part
  const tags=full?t.partIds.map(id=>tests.find(x=>x.id===id)).map(x=>partNames[x.skill]+' '+x.part):formatsOf(t)
  const image=t.chart?`<div class="bank-figure">${chartForTest(t)}</div>`:`<img alt="" src="./assets/topics/${catalogTopic(t)}.svg">`
  const action=full?`href="#exam-detail/${t.id}"`:`data-start="${t.id}"`
  const tag=full?'a':'button'
  const amount=full?t.partIds.length+' phần':t.questions?t.questions.length+' câu':t.prompts?t.prompts.length+' câu':(t.part===1?'150':'250')+'+ từ'
  return `<article class="bank-card">
    <${tag} ${action} class="bank-picture" aria-label="Mở ${esc(t.title)}">${image}<em class="bank-preview" aria-hidden="true"><strong>${esc(t.title)}</strong>${[...new Set(tags)].map(v=>esc(writingTypeLabel(v))).join("<br>")}</em><span>${label}</span>${status||done.has(t.id)?`<b>${status||'✓ Đã nộp'}</b>`:''}</${tag}>
    <div class="bank-info"><small>${t.skill==='All'?'4 kỹ năng':t.skill} · ${esc(t.source)}</small>
    <h3><${tag} ${action}>${esc(t.title.replace(/^(Task|Part) \d · /,''))}</${tag}></h3>
    <p>${[...new Set(tags)].slice(0,4).map(v=>esc(writingTypeLabel(v))).join(' · ')}</p>
    <div class="bank-foot"><span>${t.minutes} phút · ${amount}</span>
    <${tag} ${action} class="button-primary">${status?'Tiếp tục':done.has(t.id)?'Làm lại':full?'Xem đề':'Luyện đề'}</${tag}></div>
    ${done.has(t.id)?`<a class="bank-report" href="#${full?'full-result':'review'}/${t.id}">Xem kết quả gần nhất →</a>`:''}</div></article>`
}
function groupedBank(items,done){
  const sources=[...new Set(items.map(t=>t.source))]
  return sources.map(source=>{
    const list=items.filter(t=>t.source===source)
    return `<section class="source-group"><header><h2>${esc(source)}</h2>${catalogProgress(list,done)}</header>
      <div class="bank-grid">${list.map(t=>bankCard(t,done)).join('')}</div>
      ${list.length>3?`<button class="expand-source" aria-expanded="false">Xem thêm ${list.length-3} bài test ⌄</button>`:''}</section>`
  }).join('')
}
function renderCatalog(){
  const all=[...tests.filter(t=>!t.hidden),...FULL_EXAMS].sort((a,b)=>Number(b.source==='STN Originals')-Number(a.source==='STN Originals'))
  const done=new Set(allHistory().flatMap(x=>[x.id,x.examId]))
  const skillItems=all.filter(t=>ui.skill==='All'||t.skill===ui.skill)
  const kinds=[['all','Tất cả'],['single','Bài lẻ'],['full','Full đề'],['mock','Mock Test']]
  const byKind=skillItems.filter(t=>ui.kind==='all'||t.kind===ui.kind)
  const options=(items,label)=>[['All',label],...[...new Set(items.filter(Boolean))].map(x=>[String(x),writingTypeLabel(x)])]
  const sources=options(byKind.map(t=>t.source),'Tất cả nguồn')
  if(!sources.some(([v])=>v===ui.source))ui.source='All'
  const bySource=byKind.filter(t=>ui.source==='All'||t.source===ui.source)
  const parts=options(bySource.map(t=>t.part).sort(),'Tất cả phần')
  if(!parts.some(([v])=>v===ui.part))ui.part='All'
  const byPart=bySource.filter(t=>ui.part==='All'||String(t.part)===ui.part)
  const types=options(byPart.flatMap(formatsOf),'Tất cả dạng')
  if(!types.some(([v])=>v===ui.type))ui.type='All'
  const filtered=byPart.filter(t=>(ui.type==='All'||formatsOf(t).includes(ui.type))&&[t.title,t.topic,t.source,...formatsOf(t)].join(' ').toLowerCase().includes(ui.query.trim().toLowerCase()))
  const status=[['all','Tất cả',()=>true],['unfinished','Chưa làm',t=>!done.has(t.id)&&!testStatus(t)],['active','Đang làm',t=>testStatus(t)],['done','Đã làm',t=>done.has(t.id)]]
  const matches=filtered.filter(status.find(([v])=>v===ui.status)[2])
  const grouped=ui.kind==="full"&&matches.length>0
  const pages=grouped?1:Math.max(1,Math.ceil(matches.length/9))
  ui.page=Math.min(ui.page,pages)
  const visible=matches.slice((ui.page-1)*9,ui.page*9)
  const skill=ui.skill==='All'?'IELTS':ui.skill
  app.innerHTML=`<section class="bank"><div class="container bank-shell">
    <aside class="bank-filters"><div class="panel-title"><h2>Kho đề IELTS</h2><button class="text-button" data-ui="reset-filters">Đặt lại</button></div>
    <div class="bank-skills">${['All',...subjects].map((s,i)=>`<button data-catalog-skill="${s}" aria-pressed="${s===ui.skill}"><span>${['▦','▤','♫','✎','◉'][i]}</span>${i?s:'Tất cả kỹ năng'}<small>${i?all.filter(t=>t.skill===s).length:all.length}</small></button>`).join('')}</div>
    <button class="bank-mobile" aria-expanded="false">Bộ lọc đề ▾</button><div class="bank-controls">
    ${filterSelect('kind','Loại bài',kinds.filter(([v])=>v!=='mock'||ui.skill==='All'))}
    ${filterSelect('source','Nguồn đề',sources)}
    ${parts.length>1?filterSelect('part',partNames[ui.skill]||'Phần thi',parts):''}
    ${types.length>1?filterSelect('type','Dạng câu hỏi',types):''}
    <a href="#models">Bài mẫu Writing</a><a href="#dictation">Nghe chép chính tả</a><a href="#shadowing">Shadowing</a>
    </div></aside>
    <div class="bank-main"><div class="bank-banner"><div><strong>Lộ trình ${skill} của bạn</strong><span>Học theo lịch cá nhân và ôn lại các dạng câu hay sai.</span></div><a class="button-secondary" href="#plan">Practice Plan →</a></div>
    <div class="bank-title"><h1>Luyện đề ${skill}</h1><div><a href="#history">Lịch sử</a><a href="#insights">Thống kê</a><a class="button-primary" href="#exam-detail/mock-academic">Thi thử 4 kỹ năng</a></div></div>
    <div class="catalog-toolbar bank-toolbar"><div class="segment-tabs">${status.map(([v,label])=>`<button data-catalog-status="${v}" class="${ui.status===v?'active':''}">${label}</button>`).join('')}</div>
    <input type="search" class="field-control" id="catalog-search" value="${esc(ui.query)}" placeholder="Tìm tên bài, chủ đề, dạng câu…" aria-label="Tìm đề"></div>
    <div class="bank-progress"><b>${matches.length} bài phù hợp</b>${catalogProgress(filtered,done)}</div>
    ${grouped?groupedBank(matches,done):`<div class="bank-grid">${visible.map(t=>bankCard(t,done)).join('')||'<div class="empty-state"><b>Chưa có bài phù hợp</b><p>Thử đổi kỹ năng hoặc bộ lọc.</p><button data-ui="reset-filters" class="button-secondary">Xóa bộ lọc</button></div>'}</div>`}
    ${pages>1?`<nav class="pagination-controls" aria-label="Phân trang">${[...new Set([1,ui.page-1,ui.page,ui.page+1,pages])].filter(n=>n>=1&&n<=pages).sort((a,b)=>a-b).map((n,i,list)=>`${i&&n-list[i-1]>1?"<span>…</span>":""}<button data-catalog-page="${n}" ${ui.page===n?'aria-current="page" class="active"':''}>${n}</button>`).join('')}</nav>`:''}</div></div></section>`
  app.querySelectorAll('.expand-source').forEach(b=>{
    const label=b.textContent
    b.onclick=()=>{
      const expanded=b.parentElement.classList.toggle('expanded')
      b.setAttribute('aria-expanded',String(expanded))
      b.textContent=expanded?'Thu gọn ⌃':label
    }
  })
  const toggle=app.querySelector('.bank-mobile')
  toggle.onclick=()=>{ui.filtersOpen=!ui.filtersOpen;apply()}
  function apply(){toggle.setAttribute('aria-expanded',String(!!ui.filtersOpen));toggle.nextElementSibling.classList.toggle('open',!!ui.filtersOpen)}
  apply()
}
function modeIllustration(exam){
  return `<svg class="choice-preview" viewBox="0 0 280 145" aria-hidden="true">
  <rect width="280" height="145" rx="8" fill="#182f4c"/><rect x="5" y="5" width="270" height="135" rx="5" fill="white"/>
  <rect x="6" y="6" width="268" height="16" rx="3" fill="${exam?'#edf1f5':'#fff0ee'}"/>
  <rect x="12" y="12" width="57" height="4" rx="2" fill="#172946"/><rect x="124" y="9" width="32" height="9" rx="4" fill="#b71924"/>
  <path d="M140 26V118" stroke="#bac6d4"/>
  ${exam?'':'<rect x="10" y="30" width="16" height="78" rx="5" fill="#ffe5e6"/><path d="M15 42h6m-6 14h6m-6 14h6m-6 14h6" stroke="#ad1220" stroke-width="4"/>'}
  ${Array.from({length:12},(_,i)=>`<rect x="${exam?14:32}" y="${31+i*7}" width="${(exam?118:100)-(i%4===3?37:0)}" height="3" rx="1.5" fill="${!exam&&i===5?'#efc744':'#bbc7d3'}"/>`).join('')}
  ${[0,1,2].map(i=>`<rect x="151" y="${31+i*29}" width="105" height="4" rx="2" fill="#798da5"/>${[0,1,2].map(j=>`<circle cx="${156+j*34}" cy="${45+i*29}" r="4" fill="${i===j?'#b71924':'white'}" stroke="#aabacc"/>`).join('')}`).join('')}
  <path d="M6 120H274" stroke="#d0dbe7"/>${Array.from({length:11},(_,i)=>`<circle cx="${24+i*14}" cy="130" r="4" fill="${i<4?'#b71924':'#dae2eb'}"/>`).join('')}<rect x="232" y="125" width="33" height="10" rx="4" fill="#b71924"/></svg>`
}
function coreOpenModeDialog(id){
  const t=tests.find(t=>t.id===id)
  if(!t)return
  const writing=t.skill==='Writing'
  const modal=platformDialog(`<span class="eyebrow">${t.skill} · ${t.minutes} phút</span><h2>${esc(t.title)}</h2><p>Chọn giao diện làm bài</p>
  <form class="mode-form"><div class="mode-pair">${['practice','exam'].map((mode,i)=>`<label><input type="radio" name="mode" value="${mode}" ${i?'':'checked'}>${modeIllustration(i)}<b>${i?'Thi thử':'Luyện tập'}</b><span>${i?'Đồng hồ đếm ngược, ẩn công cụ hỗ trợ.':writing?'Viết tự do hoặc lập dàn ý theo từng bước.':t.skill==='Speaking'?'Lập dàn ý, ghi âm và nghe lại.':'Ghi chú, tô sáng và tra từ ngay trong bài.'}</span></label>`).join('')}</div>
  ${writing?'<div class="write-choices"><label><input type="radio" name="styleChoice" value="guided" checked> Có hướng dẫn</label><label><input type="radio" name="styleChoice" value="free"> Viết tự do</label></div>':''}
  <button class="button-primary">Bắt đầu làm bài →</button></form>`)
  modal.classList.add('mode-picker')
  const form=modal.querySelector('form')
  form.onchange=()=>{if(writing)form.querySelector('.write-choices').hidden=form.elements.mode.value==='exam'}
  form.onsubmit=e=>{
    e.preventDefault()
    const mode=form.elements.mode.value
    sessionStorage.setItem('stn_mode',mode)
    if(writing)sessionStorage.setItem('stn_writing_mode',mode==='exam'?'free':form.elements.styleChoice.value)
    saveDraft(id,{...readDraft(id),mode,writingMode:sessionStorage.getItem('stn_writing_mode')})
    modal.close()
    location.hash='#test/'+id
  }
}

function refineRoom(){
  const root=app.querySelector('.workspace')
  if(!root)return
  speakingControls()
  writingControls()
  const t=currentTest,ctx=platformFullContext
  const compact=ws.mode==='exam'
  const line=root.querySelector('.ws-topline')
  if(compact){
    const logo=root.querySelector('.ws-brand')
    line.prepend(logo)
    root.querySelector('.ws-header').remove()
    root.querySelector('.ws-title').textContent=t.skill+' · '+t.title
    if(t.questions){
      const offset=ctx?numberOffset(ctx.ex.partIds,ctx.state.index):0
      const start=offset+1,end=offset+(ctx?questionSlots(t.questions):t.questions.length)
      const instruction=t.skill==='Reading'?'Read the text and answer':'Listen and answer'
      root.querySelector('.ws-body').insertAdjacentHTML('beforebegin',`<div class="exam-notice"><b>Part ${t.part}</b> ${instruction} questions ${start}–${end}.</div>`)
    }
  }
  if(t.skill==='Reading'||t.skill==='Writing'){
    const reading=t.skill==='Reading'
    const panels=reading?['Bài đọc','Câu hỏi']:['Đề bài','Bài viết',...(!compact?['Tra từ']:[])]
    const tabs=document.createElement('div')
    tabs.className='pane-tabs'
    tabs.innerHTML=panels.map((name,i)=>`<button type="button" data-pane="${i}">${name}</button>`).join('')
    const show=i=>{
      root.dataset.tab=i
      Array.from(tabs.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))
    }
    tabs.onclick=e=>{if(e.target.dataset.pane!==undefined)show(Number(e.target.dataset.pane))}
    root.querySelector('.ws-body').before(tabs)
    show(0)
    if(reading)root.addEventListener('click',e=>{if(e.target.closest('[data-question]'))show(1)},true)
  }
  const divider=root.querySelector('.pane-divider')
  if(divider){
    divider.textContent='↔'
    divider.ondblclick=()=>{divider.parentElement.style.setProperty('--split','50%');divider.setAttribute('aria-valuenow','50')}
  }
  if(t.skill==='Listening'){
    const player=root.querySelector('.audio-controls')
    const audio=root.querySelector('audio')
    if(!player||!audio)return
    player.insertAdjacentHTML('beforeend',`<label class="player-volume">Âm lượng <input aria-label="Âm lượng" type="range" min="0" max="100" value="${studyStore.getItem('stn_volume')||90}"></label>`)
    const slider=player.querySelector('.player-volume input')
    audio.volume=slider.value/100
    slider.oninput=()=>{audio.volume=slider.value/100;studyStore.setItem('stn_volume',slider.value)}
  }
}
function enhanceFullExam(){
  const bar=app.querySelector('.full-stepbar')
  const {ex,state}=platformFullContext
  bar.querySelectorAll('[data-full-step]').forEach((btn,i)=>{
    const t=tests.find(t=>t.id===ex.partIds[i]),d=readDraft(t.id)
    const count=Object.values(d.answers||{}).filter(x=>String(x).trim()).length
    btn.textContent=`${ex.kind==='mock'?t.skill+' ':''}${partNames[t.skill]} ${t.part}${t.questions?' · '+count+'/'+t.questions.length:d.essay||d.notes?' ✓':''}`
    btn.title=t.title
    if(i===state.index)btn.setAttribute('aria-current','step')
  })
  if(ex.kind==='mock'){
    const indices=mockGroups(ex).get(state.activeSection)
    bar.querySelectorAll('[data-full-step]').forEach(btn=>{if(!indices.includes(Number(btn.dataset.fullStep)))btn.remove()})
    const back=document.createElement('button')
    back.className='button-secondary'
    back.textContent='Về tổng quan Mock Test'
    back.onclick=()=>{persistWorkspace();state.activeSection=null;saveMock(ex,state);route()}
    bar.before(back)
    app.querySelector('#submit-test').textContent=state.index===indices.at(-1)?'Nộp phần '+state.activeSection:'Tiếp theo →'

  }
  const current=bar.querySelector('.active')
  if(current)current.parentNode.scrollLeft=current.offsetLeft-current.parentNode.offsetLeft-12
  app.querySelector('[data-completion="answer-overview"]').textContent=matchMedia('(max-width:700px)').matches?'Tổng quan':'Tổng quan toàn bài'
  const count=app.querySelector('#answer-count')
  if(count){
    const update=()=>{
      const visible=bar.querySelector('.active')
      visible.textContent=visible.textContent.split(' · ')[0]+' · '+count.textContent.split(' ')[0]
    }
    new MutationObserver(update).observe(count,{childList:true,characterData:true,subtree:true})
  }
}
function showAnswerOverview(){
  const ctx=platformFullContext,ids=ctx?ctx.ex.partIds:[currentTest.id]
  let answered=0,total=0,flags=0
  const parts=ids.map((id,part)=>{
    if(ctx?.ex.kind==='mock'&&!mockGroups(ctx.ex).get(ctx.state.activeSection)?.includes(part))return ''
    const t=tests.find(x=>x.id===id),d=readDraft(id),offset=numberOffset(ids,part)
    const items=(t.questions||[]).map((q,i)=>{
      const a=d.answers?.[i],ok=a!==undefined&&String(a).trim()!==''&&(q.type!=='multi'||a.length===(q.requiredChoices||q.answer.length))
      const flag=d.flags?.includes(i)
      total++;if(ok)answered++;if(flag)flags++
      return `<button data-overview-part="${part}" data-overview-question="${i}" data-state="${ok?'filled':'empty'}" data-mark="${flag?'yes':'no'}" class="${ok?'answered':''}">${ctx?questionNumber(t.questions,i,offset):offset+i+1}${flag?' ⚑':''}</button>`
    }).join('')
    return `<section class="overview-part"><h3>${esc(t.title)}</h3>${items?`<div class="overview-grid">${items}</div>`:`<button class="button-secondary" data-overview-part="${part}" data-overview-question="0">${t.skill==='Speaking'?Object.keys(d.clipKeys||{}).length+'/'+t.prompts.length+' câu đã ghi âm':numWords(d.essay)+' từ'} · Mở phần này →</button>`}</section>`
  }).join('')
  const modal=platformDialog(`<span class="eyebrow">${ctx?(ctx.ex.kind==='mock'?'Mock Test':'Full Test'):currentTest.skill}</span><h2>Tổng quan bài làm</h2>${total?`<div class="segment-tabs sheet-filter"><button class="active" data-sheet="all">Tất cả · ${total}</button><button data-sheet="empty">Còn trống · ${total-answered}</button><button data-sheet="flags">Đánh dấu · ${flags}</button></div>`:''}${parts}<p hidden class="no-match">Không có câu phù hợp.</p>`)
  modal.querySelectorAll('[data-sheet]').forEach(btn=>btn.onclick=()=>{
    const mode=btn.dataset.sheet
    modal.querySelectorAll('[data-sheet]').forEach(b=>b.classList.toggle('active',b===btn))
    modal.querySelectorAll('.overview-part').forEach(part=>{
      part.querySelectorAll('[data-state]').forEach(q=>q.hidden=mode==='empty'?q.dataset.state!=='empty':mode==='flags'?q.dataset.mark!=='yes':false)
      part.hidden=!part.querySelector('button:not([hidden])')||mode!=='all'&&!part.querySelector('[data-state]')
    })
    modal.querySelector('.no-match').hidden=!!modal.querySelector('.overview-part:not([hidden])')
  })
}
function studyMenu(){
  const links=[
    ['Học tập',[['home','Giới thiệu'],['practice','Kho đề IELTS'],['dashboard','Tổng quan'],['plan','Practice Plan'],['history','Lịch sử nộp bài'],['insights','Thống kê & câu sai']]],
    ['Luyện đề',[...subjects.map(s=>['practice/'+s,s]),['exam-detail/mock-academic','Mock Test 4 kỹ năng']]],
    ['Công cụ',[['models','Bài mẫu Writing'],['dictation','Dictation'],['shadowing','Shadowing'],['vocabulary','Sổ từ vựng'],['words','Sổ từ rút gọn']]],
    ['Tài khoản',[[school.user?'profile':'auth/login',school.user?'Hồ sơ cá nhân':'Đăng nhập'],['classroom','Lớp học & chấm bài'],['help','Trợ giúp & góp ý']]]]
  const modal=platformDialog(`<h2>Menu học tập</h2><div class="study-menu">${links.map(([title,items])=>`<div><h3>${title}</h3>${items.map(([url,name])=>`<a href="#${url}">${name} <span>›</span></a>`).join('')}</div>`).join('')}</div>`)
  modal.classList.add('study-menu-modal')
  modal.querySelectorAll('a').forEach(a=>a.onclick=()=>modal.close())
}
function installMenu(){installPortal()}

function attachReview(t,actual,answers){
  const paragraphs={
    'listening-torch':[1,2,3],
    'listening-form':[4,4,5],
    'listening-table':[1,2,5],
    'stn-reading-1':[0,0,null,1,1,1,2,2,2,3,3,3,3],
    'stn-reading-2':[0,1,2,3,4,0,1,3,2,2,3,2,4],
    'stn-reading-3':[0,5,null,2,3,1,2,4,0,3,4,5,5,5],
    'stn-listening-1':[1,3,4,6,7,9,10,12,13,14],
    'stn-listening-2':[1,2,4,7,8,9,10,11,12,15],
    'stn-listening-3':[1,3,5,6,7,9,10,11,12,15],
    'stn-listening-4':[1,2,3,4,5,6,7,8,9,12]
  }
  const reading=t.skill==='Reading'
  const text=app.querySelector('#review-source-text')
  const chunks=(t.passage||t.audio).split(reading?/\n\n/:/(?<=[.!?]) +/)
  text.innerHTML=chunks.map(v=>`<span>${esc(v)}</span>`).join(reading?'\n\n':' ')
  const nav=app.querySelector('.review-question-nav')
  const cards=Array.from(app.querySelectorAll('.review-card'))
  const key='stn_review_flags_'+t.id+'_'+(actual?.at||0)
  const flags=new Set(storageRead(key,actual?.flags||[]))
  const empty=i=>!String(answers[i]??'').trim()
  const modes=[['all','Tất cả',()=>true],['wrong','Sai',i=>!empty(i)&&!answerCorrect(t.questions[i],answers[i])],['empty','Bỏ trống',empty],['flag','Đánh dấu',i=>flags.has(i)]]
  modes.splice(1,0,['correct','Đúng',i=>!empty(i)&&answerCorrect(t.questions[i],answers[i])])
  const toolbar=document.createElement('div')
  toolbar.className='review-switch'
  nav.before(toolbar)
  let filter='all'
  const redraw=()=>{
    const match=modes.find(m=>m[0]===filter)[2]
    toolbar.innerHTML=modes.map(([id,name,pred])=>`<button data-filter="${id}" aria-pressed="${filter===id}">${name} · ${cards.filter((_,i)=>pred(i)).length}</button>`).join('')
    cards.forEach((card,i)=>{
      card.hidden=nav.children[i].hidden=!match(i)
      nav.children[i].classList.toggle('saved-flag',flags.has(i))
      const button=card.querySelector('.save-review')
      button.textContent=flags.has(i)?'⚑ Đã đánh dấu':'⚐ Đánh dấu'
      button.setAttribute('aria-pressed',String(flags.has(i)))
    })
    app.querySelector('.review-empty').hidden=cards.some(c=>!c.hidden)
  }
  cards[0].before(Object.assign(document.createElement('p'),{className:'review-empty',textContent:'Không có câu nào trong nhóm này.'}))
  cards.forEach((card,i)=>{
    const b=document.createElement('button')
    b.className='save-review text-button'
    b.onclick=()=>{
      if(flags.has(i))flags.delete(i);else flags.add(i)
      studyStore.setItem(key,JSON.stringify([...flags]))
      redraw()
    }
    card.prepend(b)
    const find=card.querySelector('[data-locate-answer]')
    find.removeAttribute('data-locate-answer')
    const index=paragraphs[t.id]?.[i]
    const chunk=text.children[index]
    if(index===null){find.replaceWith('Đề không nêu thông tin này.');return}
    find.textContent=chunk?(reading?'Xem đoạn liên quan':'Xem câu trong transcript'):'Xem nội dung gốc'
    find.onclick=()=>{
      Array.from(text.children).forEach(node=>node.classList.toggle('found-line',node===chunk))
      const destination=chunk||text
      destination.scrollIntoView({block:'center',behavior:'smooth'})
      const back=app.querySelector('.back-to-answer')
      back.hidden=false
      back.textContent='Quay lại câu '+(i+1)+' ↓'
      back.onclick=()=>card.scrollIntoView({block:'center',behavior:'smooth'})
    }
  })
  toolbar.onclick=e=>{if(e.target.dataset.filter){filter=e.target.dataset.filter;redraw()}}
  redraw()
}
function renderPreflight(id){
  const ex=FULL_EXAMS.find(x=>x.id===id)
  const skills=new Set(ex.partIds.map(pid=>tests.find(t=>t.id===pid).skill))
  const listen=skills.has('Listening')||skills.has('Speaking')
  const modal=platformDialog(`<span class="eyebrow">Kiểm tra trước khi thi</span><h2>${esc(ex.title)}</h2>
  <div class="preflight-meta"><span>${ex.minutes} phút</span><span>${ex.partIds.length} phần</span><span>${skills.size} kỹ năng</span></div>
  <ol class="preflight-list"><li>Kiểm tra tên bài và thời gian trước khi bắt đầu.</li><li>Đáp án được lưu khi bạn làm bài. Mở Tổng quan để xem lại câu còn trống.</li><li>Chỉ xác nhận nộp khi bạn đã kiểm tra tất cả các phần.</li></ol>
  ${listen?'<button class="button-secondary" data-completion="check-sound">▶ Nghe thử âm thanh</button><p id="sound-check-status" role="status">Kiểm tra tai nghe và điều chỉnh âm lượng.</p>':''}
  ${skills.has('Speaking')?'<p class="notice-box">Bạn cần micrô để ghi âm. Trình duyệt sẽ hỏi quyền khi bạn bấm ghi.</p>':''}
  <label class="preflight-ready"><input type="checkbox" id="preflight-ready"> Tôi đã sẵn sàng.</label><p id="preflight-error" class="form-error" role="alert"></p><button class="button-primary" data-preflight-start="${id}">Vào phòng thi</button>`)
  modal.addEventListener('close',()=>completionAudio?.pause(),{once:true})
}

function showRecordingReview(){
  const d=readDraft(currentTest.id),index=ws.speakingIndex
  const player=document.querySelector('#playback')
  const src=player&&!player.hidden&&player.src.startsWith('blob:')?player.src:null
  platformDialog(`<span class="eyebrow">Speaking · Câu ${index+1}/${currentTest.prompts.length}</span><h2>${esc(currentTest.prompts[index])}</h2>${src?`<audio class="review-playback" controls src="${esc(src)}"></audio>`:'<p class="notice-box">Chưa có bản ghi cho câu này. Bạn vẫn có thể nhập lời nói để ôn tập.</p>'}
    <label class="field-label" for="transcript-edit">Bản chép lời của bạn</label>
    <textarea id="transcript-edit" class="field-control" rows="6" placeholder="Nghe lại và nhập những gì bạn đã nói…">${esc(d.transcripts?.[index]??(index===0?d.transcript:'')??'')}</textarea>
    <div class="hero-actions"><button class="button-secondary" data-close-modal>Quay lại</button><button class="button-primary" data-completion="save-transcript">Lưu lời nói</button></div>`)
}
function speakingControls(){
  const select=app.querySelector('#speaking-question')
  if(!select)return
  const controls=document.createElement('div')
  controls.className='speak-controls'
  controls.innerHTML='<button aria-label="Câu nói trước">←</button><b></b><button aria-label="Câu nói tiếp theo">→</button>'
  select.closest('.speaking-topic').after(controls)
  const [left,status,right]=controls.children
  const refresh=()=>{
    const index=select.selectedIndex
    left.disabled=index===0
    right.disabled=index===select.options.length-1
    status.textContent=`Part ${currentTest.part} · Câu ${index+1}/${select.options.length}`
  }
  function move(delta){
    select.selectedIndex+=delta
    select.dispatchEvent(new Event('change',{bubbles:true}))
  }
  left.onclick=()=>move(-1)
  right.onclick=()=>move(1)
  select.addEventListener('change',refresh)
  refresh()
}
function writingControls(){
  const editor=app.querySelector('.writing-editor')
  if(!editor)return
  const target=currentTest.task===1?150:250
  const meter=document.createElement('div')
  meter.className='writing-meter'
  meter.innerHTML=`<progress max="${target}"></progress><span></span>`
  editor.querySelector('.editor-top').after(meter)
  const update=()=>{
    const count=numWords([...editor.querySelectorAll('[data-writing-section]')].map(f=>f.value).join(' '))
    meter.querySelector('progress').value=count
    meter.querySelector('span').textContent=count<target?`Còn ${target-count} từ để đạt ${target}`:`✓ Đủ ${target} từ tối thiểu`
  }
  editor.addEventListener('input',update)
  editor.addEventListener('change',e=>{
    const input=e.target.closest('#writing-builder-panel input[type=checkbox]')
    if(!input)return
    const draft=readDraft(currentTest.id)
    const checks=draft.checks||{}
    checks[input.parentElement.textContent.trim()]=input.checked
    saveDraft(currentTest.id,{...draft,checks})
  })
  const panel=editor.querySelector('#writing-builder-panel')
  if(panel){
    const restore=()=>{
      const draft=readDraft(currentTest.id)
      panel.querySelectorAll('input[type=checkbox]').forEach(input=>input.checked=!!draft.checks?.[input.parentElement.textContent.trim()])
    }
    new MutationObserver(restore).observe(panel,{childList:true})
    restore()
  }
  update()
}
