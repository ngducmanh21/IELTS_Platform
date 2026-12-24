function installOriginals(){
  tests.push(...originalBank)
  for(const skill of ['Reading','Listening']){
    const parts=originalBank.filter(t=>t.skill===skill).map(t=>{
      const omit={'stn-reading-2':[9,10],'stn-listening-2':[9]}[t.id]
      if(!omit)return t
      const questions=t.questions.filter((_,i)=>!omit.includes(i)).map(q=>({...q}))
      const variant={...t,id:t.id+'-exam',questions,formats:[...new Set(questions.map(q=>q.format))],hidden:true}
      tests.push(variant)
      return variant
    })
    FULL_EXAMS.push({id:'full-'+skill.toLowerCase(),title:`IELTS Academic ${skill} · Full Test`,skill,
      partIds:parts.map(t=>t.id),questions:40,minutes:skill==='Reading'?60:30,source:'STN Originals',kind:'full'})
  }
  const essays=[
    ['Opinion essay','Public libraries','Public libraries should spend more on digital resources than on printed books. To what extent do you agree or disagree?'],
    ['Discussion','Working from home','Some people think working from home benefits families. Others argue that it makes family life harder. Discuss both views and give your opinion.'],
    ['Problems and solutions','Food waste','Large quantities of food are thrown away by households. What problems does this cause and what measures can reduce waste?'],
    ['Two-part question','Local history','More people are researching the history of their neighbourhood. Why is this happening? How can residents find reliable information?'],
    ['Advantages and disadvantages','A year before university','Some school leavers work for a year before going to university. Do the advantages outweigh the disadvantages?'],
    ['Positive or negative development','Cashless payments','In some cities, shops increasingly accept only electronic payments. Is this a positive or negative development?']
  ]
  essays.forEach(([questionType,title,prompt],i)=>tests.push({id:'stn-essay-'+i,title:'Task 2 · '+title,questionType,prompt,
    skill:'Writing',task:2,part:2,source:'STN Originals',minutes:40,level:'B2–C1',kind:'single'}))
  tests.find(t=>t.id==='writing-cities').questionType='Advantages and disadvantages'
  tests.find(t=>t.id==='writing-cities').minutes=40
  addProductiveTests()
}
function formatsOf(test){return test.formats||[test.questionType]}
function audioPath(t){if(t.id.startsWith("import-"))return "";return `./assets/audio/${t.audioFile||t.id}.${t.audioExt||'mp3'}`}
function questionSlots(questions){return (questions||[]).reduce((n,q)=>n+(q.requiredChoices||1),0)}
function questionNumber(questions,index,offset=0){
  const start=offset+1+questionSlots(questions.slice(0,index)),width=questions[index]?.requiredChoices||1
  return width===1?String(start):start+'–'+(start+width-1)
}
function numberOffset(ids,index){
  const skill=tests.find(t=>t.id===ids[index]).skill
  return ids.slice(0,index).reduce((n,id)=>n+questionSlots(tests.find(t=>t.id===id&&t.skill===skill)?.questions),0)
}
function groupedQuestions(t,d){
  const ctx=platformFullContext,offset=ctx?numberOffset(ctx.ex.partIds,ctx.state.index):0
  const groups=t.questions.map((q,i)=>{
    const n=ctx?questionNumber(t.questions,i,offset):offset+i+1
    const answer=d.answers?.[i],flag=d.flags?.includes(i)
    let heading=''
    if(q.format!==t.questions[i-1]?.format){
      const lastIndex=t.questions.findLastIndex(x=>x.format===q.format),last=offset+(ctx?questionSlots(t.questions.slice(0,lastIndex+1)):lastIndex+1)
      const instruction=q.type==='gap'?'Write NO MORE THAN TWO WORDS AND/OR A NUMBER.':q.type==='multi'?'Choose TWO answers.':q.type==='matching'?'Choose the matching option for each item.':'Choose ONE answer.'
      heading=`<header class="exam-group"><b>${n===last?'Question '+n:`Questions ${n}–${last}`} · ${esc(q.format)}</b><p>${instruction}</p></header>`
      if(q.format==='Map labelling')heading+='<figure class="exam-map" aria-label="Nature reserve plan"><b>A</b><span>↑ North</span><b>B</b><span></span><b>C</b><span></span><b>D</b><span>Entrance</span><b>E</b></figure>'
    }
    const choices=q.type==='gap'?`<input class="gap-answer" data-gap="${i}" aria-label="Answer ${n}" autocomplete="off" value="${esc(answer??'')}">`
      :['matching information','map labelling','diagram labelling'].includes(q.format?.toLowerCase())&&q.type==='matching'?`<div class="matching-options" role="radiogroup" aria-label="Đoạn văn cho câu ${n}">${q.options.map((option,index)=>`<label><input type="radio" name="match-${i}" data-advanced-answer="${i}" value="${index}" ${String(answer)===String(index)?'checked':''}>${esc(option)}</label>`).join('')}</div>`
      :q.type==='matching'?`<select class="field-control match-answer" data-advanced-answer="${i}" aria-label="Answer ${n}"><option value="">Select</option>${q.options.map((o,j)=>`<option value="${j}" ${String(answer)===String(j)?'selected':''}>${esc(o)}</option>`).join('')}</select>`
      :`<div class="option-list">${q.options.map((o,j)=>`<label class="option"><input ${q.type==='multi'?`type="checkbox" data-multi-answer="${i}" ${answer?.includes(j)?'checked':''}`:`type="radio" name="q${i}" ${String(answer)===String(j)?'checked':''}`} value="${j}"><span>${esc(o)}</span></label>`).join('')}</div>`
    return `${heading}<section class="ws-question" id="q-${i}"><span class="question-number">${n}</span><div class="question-content">${annotatable('question-'+i,q.q)}${choices}</div><button class="flag-button ${flag?'flagged':''}" data-flag="${i}" aria-label="Đánh dấu câu ${n}">⚑</button></section>`
  })
  return `<div class="question-section"><h2>Questions ${offset+1}–${offset+t.questions.length}</h2>${groups.join('')}</div>`
}
function wireExamNavigation(){
  const palette=[...document.querySelectorAll('[data-question]')]
  if(!palette.length)return
  const controls=document.createElement('div')
  controls.className='exam-arrows'
  controls.innerHTML='<button aria-label="Câu trước">←</button><button aria-label="Câu tiếp">→</button>'
  document.querySelector('.question-palette').after(controls)
  const [left,right]=controls.children
  const mark=i=>{
    ws.activeQuestion=i
    palette.forEach((b,j)=>b.classList.toggle('current-question',j===i))
    left.disabled=i===0
    right.disabled=i===palette.length-1
    const p=palette[i],parent=p.parentElement
    parent.scrollLeft=p.offsetLeft-parent.offsetLeft-parent.clientWidth/2
  }
  palette.forEach((p,i)=>{
    p.onclick=()=>mark(i)
    const row=document.querySelector('#q-'+i)
    if(row){
      row.onfocusin=()=>mark(i)
      const flag=row.querySelector('[data-flag]')
      p.classList.toggle('marked-question',!!flag?.classList.contains('flagged'))
      flag?.addEventListener('click',()=>setTimeout(()=>p.classList.toggle('marked-question',flag.classList.contains('flagged'))))
    }
  })
  left.onclick=()=>palette[ws.activeQuestion-1]?.click()
  right.onclick=()=>palette[ws.activeQuestion+1]?.click()
  mark(0)
}
function fullDraftKey(exam,id){return 'stn_draft_'+exam+'__'+id}
function examPoints(question,value){
  if(question.answer===undefined)return 0
  if(question.type!=='multi')return Number(answerCorrect(question,value))
  if(!Array.isArray(value)||value.length>question.answer.length)return 0
  const selected=new Set(value.filter(v=>v!==null&&v!=='').map(Number))
  return question.answer.filter(index=>selected.has(index)).length
}
function fullAttempt(ex,id,at=Date.now()){
  const t=tests.find(x=>x.id===id),draft=readDraft(id),answers=draft.answers||{}
  return {id,clipKeys:t.skill==="Speaking"?draft.clipKeys||{}:undefined,transcripts:draft.transcripts,flags:draft.flags||[],examId:ex.id,title:t.title,skill:t.skill,answers,essay:draft.essay||'',notes:draft.notes||'',
    score:t.serverGraded?null:t.questions?t.questions.reduce((sum,q,j)=>sum+examPoints(q,answers[j]),0):null,
    total:t.questions?.reduce((sum,q)=>sum+(q.type==="multi"?(q.requiredChoices||q.answer.length):1),0)||null,elapsed:draft.elapsed||0,at}
}

function mixedChart(){
  return `<div class="writing-chart"><h3>City cycling programme</h3><p>Annual trips (thousands)</p><svg viewBox="0 0 320 158" role="img" aria-label="Annual trips in thousands">${[18,24,21,36].map((v,i)=>`<rect x="${26+i*76}" y="${128-v*3}" width="40" height="${v*3}" rx="4" fill="#28456c"/><text x="${46+i*76}" y="${123-v*3}" text-anchor="middle">${v}</text><text x="${46+i*76}" y="148" text-anchor="middle">${2021+i}</text>`).join('')}</svg>
  <p>Share of trips by purpose</p><div class="pro-scroll"><table><thead><tr><th>Year</th><th>Work</th><th>Study</th><th>Leisure</th></tr></thead><tbody><tr><td>2021</td><td>35%</td><td>25%</td><td>40%</td></tr><tr><td>2024</td><td>50%</td><td>20%</td><td>30%</td></tr></tbody></table></div></div>`
}
function addProductiveTests(){
  tests.push(...speakingBank)
  tests.push({...tests.find(t=>t.id==='writing-learning'),id:'writing-mixed',title:'Task 1 · City cycling programme',
    questionType:'Mixed Graph',chartType:'mixed',source:'STN Originals',
    prompt:'The bar chart shows the number of trips made using a city cycling programme between 2021 and 2024. The table compares the purposes of these trips in 2021 and 2024. Summarise the information and make comparisons where relevant.'})
  const exam=(id,title,skill,partIds,minutes)=>FULL_EXAMS.push({id,title,skill,partIds,questions:partIds.length,minutes,source:'STN Originals',kind:'full'})
  for(const part of speakingBank.filter(t=>t.part===1)){
    exam('full-'+part.id,'Speaking · '+part.topic,'Speaking',speakingBank.filter(x=>x.topic===part.topic).map(x=>x.id),15)
  }
  ;['line','pie','table','process','map','mixed'].forEach((type,i)=>{
    exam('full-writing-'+type,'Writing · '+tests.find(t=>t.id==='writing-'+type).title+' & '+tests.find(t=>t.id==='stn-essay-'+i).questionType,'Writing',['writing-'+type,'stn-essay-'+i],60)
  })
}

function catalogProgress(items,done){
  const total=items.length,count=items.filter(t=>done.has(t.id)).length
  return `<div class="source-progress"><span>Hoàn thành <b>${count}/${total}</b></span><progress max="${total||1}" value="${count}" aria-label="Tiến độ bộ lọc"></progress></div>`
}
function catalogReview(t,done){
  if(t.kind!=='single'){
    const state=storageRead('stn_full_'+t.id,null)
    if(state?.completed)return `<a href="#full-result/${t.id}">Xem kết quả</a>`
    return state?`<a href="#exam-detail/${t.id}">Tiếp tục phần ${state.index+1}</a>`:''
  }
  if(done.has(t.id))return `<a href="#review/${t.id}">Xem bài đã nộp</a>`
  const d=readDraft(t.id)
  return d.essay||d.notes||Object.keys(d.answers||{}).length?'<span class="chip">Đang làm</span>':''
}
function resultsByFormat(rows){
  const groups={}
  for(const row of rows){
    const t=tests.find(t=>t.id===row.id)
    if(!t)continue
    const add=(format,entry)=>{
      const key=t.skill+' · '+format
      if(!groups[key])groups[key]=[]
      groups[key].push(entry)
    }
    if(!t.formats){add(t.questionType||'Tổng hợp',row);continue}
    for(const format of t.formats){
      const indices=t.questions.flatMap((q,i)=>q.format===format?[i]:[])
      const questions=indices.map(i=>({...t.questions[i],...row.feedback?.[i]}))
      const total=questions.reduce((sum,q)=>sum+(q.type==='multi'?(q.requiredChoices||q.answer?.length||2):1),0)
      const score=questions.reduce((sum,q,j)=>sum+examPoints(q,row.answers?.[indices[j]]),0)
      add(format,{...row,total,score})
    }
  }
  return groups
}
function estimatedAcademicBand(skill, correct, total){
  if(total!==40 || !['Reading','Listening'].includes(skill))return ''
  const thresholds=skill==='Reading'?[39,37,35,33,30,27,23,19,15,13,10,8,6,4,2,1]:[39,37,35,32,30,26,23,18,16,13,11,8,6,4,2,1]
  const index=thresholds.findIndex(min=>correct>=min)
  return 'Band ước tính '+(index<0?0:9-index/2).toFixed(1)
}
function examSummary(state){
  const results=Object.values(state.results)
  if(!results.length)return ''
  return `<div class="panel"><div class="panel-title"><h2>Kết quả theo kỹ năng</h2><a href="#insights">Phân tích dạng bài</a></div><div class="band-grid">${subjects.map(skill=>{
    const parts=results.filter(r=>r.skill===skill)
    if(!parts.length)return ''
    const total=parts.reduce((n,r)=>n+(r.total||0),0),correct=parts.reduce((n,r)=>n+(r.score||0),0)
    const recordings=skill==='Speaking'&&parts.every(r=>r.clipKeys)?parts.reduce((n,r)=>n+Object.values(r.clipKeys).filter(Boolean).length,0):null
    return `<div><span>${skill}</span><b>${total?correct+'/'+total:parts.length+' phần'}</b><small>${total?(estimatedAcademicBand(skill,correct,total)||'Chính xác '+accuracy(parts)):recordings===null?'Đã lưu bài':recordings+' bản ghi đã lưu'}</small></div>`
  }).join('')}</div></div>`
}
// Validate before the shared change handler persists the selection.
document.addEventListener('change', event => {
  const input = event.target.closest('input[data-multi-answer]')
  if (!input?.checked || !currentTest) return
  const index = Number(input.dataset.multiAnswer)
  const slots=currentTest.questions?.[index]?.requiredChoices
  const answer = slots?Array(slots):currentTest.questions?.[index]?.answer
  if (!Array.isArray(answer)) return
  const selected = app.querySelectorAll(`input[data-multi-answer="${index}"]:checked`)
  if (selected.length <= answer.length) return
  input.checked = false
  toast(`Câu này yêu cầu ${answer.length} đáp án. Bỏ chọn một phương án để đổi lựa chọn.`)
}, true)
async function markExam(id,answers){
  const draft=readDraft(id)
  const receipt=draft.examReceipt||crypto.randomUUID()
  if(!draft.examReceipt){draft.examReceipt=receipt;saveDraft(id,draft)}
  await schoolRequest('exam-submit',{id,answers,receipt})
  return schoolRequest('exam-review',{receipt})
}
async function markResults(results){
  await Promise.all(results.filter(r=>tests.find(t=>t.id===r.id)?.serverGraded).map(async r=>Object.assign(r,await markExam(r.id,r.answers))))
}
