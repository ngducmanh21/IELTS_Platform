import { randomUUID } from 'node:crypto'

export function importService(db){
  db.exec('CREATE TABLE IF NOT EXISTS imports(id TEXT PRIMARY KEY,teacher INTEGER REFERENCES users(id),item TEXT,audio TEXT)')
  return (action,user,data,send,fail)=>{
    if(action==='materials'){
      const items=db.prepare('SELECT item FROM imports ORDER BY rowid').all().map(row=>JSON.parse(row.item))
      return send(200,{items})
    }
    if(action==='material-audio'){
      const row=db.prepare('SELECT audio FROM imports WHERE id=?').get(String(data.id))
      return row?.audio?send(200,{audio:row.audio}):fail(404,'Không có audio.')
    }
    if(user.role!=='teacher')return fail(403,'Chỉ giáo viên được nhập học liệu.')
    const raw=data.material
    if(!raw || typeof raw!=='object')return fail(400,'Tệp JSON chưa đúng cấu trúc.')
    const str=(v,max=3000)=>typeof v==='string'&&v.trim()&&v.length<=max
    const id='import-'+randomUUID()
    let item
    if(raw.skill==='Vocabulary'){
      if(!str(raw.title,150)||!Array.isArray(raw.words)||!raw.words.length||raw.words.length>500||raw.words.some(w=>!str(w?.word,150)||!str(w.meaning)))return fail(400,'Bộ từ cần tên, từ và nghĩa.')
      item={id,skill:raw.skill,title:raw.title,words:raw.words.map(w=>({word:w.word,meaning:w.meaning,example:String(w.example||'').slice(0,1500)}))}
    }else if(raw.skill==='Writing'||raw.skill==='Speaking'){
      const writing=raw.skill==='Writing',part=Number(raw.part)
      if(!str(raw.title,150)||!Number.isInteger(part)||part<1||part>(writing?2:3))return fail(400,'Kiểm tra tên đề và phần thi.')
      if(writing&&!str(raw.prompt,8000))return fail(400,'Thiếu đề Writing.')
      if(!writing&&(!Array.isArray(raw.prompts)||!raw.prompts.length||raw.prompts.length>40||raw.prompts.some(q=>!str(q))))return fail(400,'Thiếu câu hỏi Speaking.')
      item={id,skill:raw.skill,title:raw.title,part,level:'IELTS Academic',source:'Trung tâm',kind:'single',subtitle:'Đề của trung tâm',minutes:writing?(part===1?20:40):5,questionType:writing?'Task '+part:'Speaking Part '+part}
      if(writing)Object.assign(item,{task:part,prompt:raw.prompt,modelEssay:String(raw.modelEssay||'').slice(0,30000)})
      else Object.assign(item,{prompts:raw.prompts,prompt:raw.prompts[0],topic:raw.title})
    }else{
      if(!['Reading','Listening'].includes(raw.skill)||!str(raw.title,150)||!Array.isArray(raw.questions)||!raw.questions.length||raw.questions.length>100)return fail(400,'Cần kỹ năng, tên đề và danh sách câu hỏi.')
      if(raw.skill==='Reading'&&!str(raw.passage,40000))return fail(400,'Thiếu bài đọc.')
      if(raw.skill==='Listening'&&(!/^data:audio\/(mpeg|wav|mp4|ogg);base64,[A-Za-z0-9+/]+=*$/.test(String(data.audio||''))||data.audio.length<40))return fail(400,'Thiếu tệp audio hợp lệ.')
      const questions=[]
      for(const [i,q] of raw.questions.entries()){
        if(!str(q?.q)||!str(q.why)||!['gap','choice','multi'].includes(q.type))return fail(400,'Kiểm tra câu '+(i+1)+' và lời giải.')
        const options=q.options
        const valid=n=>Number.isInteger(n)&&n>=0&&n<options.length
        if(q.type==='gap'?!str(q.answer):!Array.isArray(options)||options.length<2||options.some(o=>!str(o))||(q.type==='choice'?!valid(q.answer):!Array.isArray(q.answer)||q.answer.length!==2||new Set(q.answer).size!==2||!q.answer.every(valid)))return fail(400,'Thiếu hoặc sai đáp án câu '+(i+1)+'.')
        questions.push({q:q.q,type:q.type,why:q.why,answer:q.answer,...(q.type==='gap'?{}:{options}),format:q.type==='gap'?'Short answers':'Multiple choice'})
      }
      item={id,skill:raw.skill,title:raw.title,passage:String(raw.passage||''),audio:String(raw.transcript||''),questions,formats:[...new Set(questions.map(q=>q.format))],part:1,level:'IELTS Academic',source:'Trung tâm',kind:'single',minutes:20,subtitle:'Đề của trung tâm'}
    }
    db.prepare('INSERT INTO imports VALUES(?,?,?,?)').run(id,user.id,JSON.stringify(item),item.skill==='Listening'?data.audio:null)
    return send(201,{id})
  }
}
