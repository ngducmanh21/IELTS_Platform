import { draftWithBedrock } from './bedrock.mjs'
import { grade } from './exam-grading.mjs'
import { importService } from './imports.mjs'
import { classService } from './classes.mjs'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const derive=promisify(scrypt)
const random=()=>randomBytes(32).toString('hex')
const hash=value=>createHash('sha256').update(value).digest('hex')
const folder=new URL('../.data/',import.meta.url)
function openDatabase(){
  mkdirSync(folder,{recursive:true})
  return fileURLToPath(new URL('school.sqlite',folder))
}
export function accounts(path=openDatabase()){
  let teacherCode=process.env.IELTS_TEACHER_CODE
  if(!teacherCode&&path!==':memory:'){
    const invitation=new URL('teacher-code.txt',folder)
    try{writeFileSync(invitation,random(),{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
    teacherCode=readFileSync(invitation,'utf8').trim()
  }
  const db=new DatabaseSync(path)
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,salt TEXT,secret BLOB,
      role TEXT,version INTEGER DEFAULT 0,study TEXT DEFAULT '{}');
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER REFERENCES users(id),expires INTEGER);
    CREATE TABLE IF NOT EXISTS reviews(
      id INTEGER PRIMARY KEY,student INTEGER REFERENCES users(id),teacher INTEGER REFERENCES users(id),
      lesson TEXT,title TEXT,content TEXT,created INTEGER,feedback TEXT,band TEXT,graded INTEGER);
    CREATE TABLE IF NOT EXISTS attachments(review INTEGER PRIMARY KEY REFERENCES reviews(id),content BLOB,mime TEXT);
    CREATE TABLE IF NOT EXISTS recordings(uid INTEGER REFERENCES users(id),clip TEXT,content BLOB,mime TEXT,
      PRIMARY KEY(uid,clip));`)
  const run=(sql,...args)=>db.prepare(sql).run(...args)
  const get=(sql,...args)=>db.prepare(sql).get(...args)
  const materials=importService(db)
  const handleClasses=classService(db)
  db.exec('CREATE TABLE IF NOT EXISTS marking(review INTEGER PRIMARY KEY REFERENCES reviews(id), criteria TEXT, corrected TEXT)')
  db.exec('CREATE TABLE IF NOT EXISTS exam_submissions(receipt TEXT PRIMARY KEY, uid INTEGER, lesson TEXT NOT NULL, answers TEXT NOT NULL, submitted INTEGER NOT NULL)')
  const attempts=new Map()
  return async function api(req,res,port){
    const send=(code,body={})=>{
      res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'})
      res.end(JSON.stringify(body))
    }
    const fail=(code,error)=>send(code,{error})
    const publicOrigin=process.env.IELTS_PUBLIC_ORIGIN
    const allowedOrigin=publicOrigin
      ? publicOrigin.startsWith('https://') && req.headers.origin===publicOrigin
      : ['localhost','127.0.0.1'].some(host=>req.headers.host===host+':'+port && req.headers.origin==='http://'+host+':'+port)
    if(req.method!=='POST'||!allowedOrigin)return fail(403,'Nguồn yêu cầu không hợp lệ.')
    const cookieFlags='; Path=/; HttpOnly; SameSite=Strict'+(publicOrigin?'; Secure':'')
    const action=req.url.slice('/api/school/'.length)
    const token=hash(req.headers.cookie?.match(/(?:^|; *)stn_sid=([0-9a-f]{64})/)?.[1]||'')
    const user=get('SELECT id,email,name,role,version FROM users JOIN sessions ON users.id=sessions.uid WHERE token=? AND expires>?',token,Date.now())
    const chunks=[]
    let size=0
    for await(const chunk of req){
      size+=chunk.length
      if(size>(action==='import-material'?9800000:action==='clip'?10000000:5000000))return fail(413,'Dữ liệu quá lớn.')
      chunks.push(chunk)
    }
    const raw=Buffer.concat(chunks)
    let data={}
    if(action!=='clip'){
      try{data=JSON.parse(raw)}catch{return fail(400,'Dữ liệu không hợp lệ.')}
      if(!data||typeof data!=='object')return fail(400,'Dữ liệu không hợp lệ.')
    }
    if(action==='exam-submit'||action==='exam-review'){
      if(typeof data.receipt!=='string'||!/^[-a-f0-9]{36}$/i.test(data.receipt))return fail(400,'Lượt thi không hợp lệ.')
      const receipt=hash(data.receipt),owner=user?.id??null
      if(action==='exam-submit'){
        if(size>65536||!grade(data.id,data.answers))return fail(400,'Đề hoặc bài nộp không hợp lệ.')
        run('INSERT OR IGNORE INTO exam_submissions VALUES(?,?,?,?,?)',receipt,owner,data.id,JSON.stringify(data.answers),Date.now())
      }
      const row=get('SELECT * FROM exam_submissions WHERE receipt=? AND uid IS ?',receipt,owner)
      if(!row)return fail(404,'Không tìm thấy lượt đã nộp.')
      if(action==='exam-submit'){
        if(row.lesson!==data.id||row.answers!==JSON.stringify(data.answers))return fail(409,'Lượt thi đã nộp.')
        return send(200,{submitted:true})
      }
      return send(200,grade(row.lesson,JSON.parse(row.answers)))
    }
    if(action==='session')return send(200,{user,study:user?JSON.parse(get('SELECT study FROM users WHERE id=?',user.id).study):{},ai:!!process.env.IELTS_BEDROCK_MODEL||!!(process.env.IELTS_AI_MODEL&&process.env.IELTS_AI_URL),audio:!!process.env.IELTS_AUDIO_MODEL})
    if(action==='register'||action==='login'){
      const email=String(data.email||'').trim().toLowerCase(),name=String(data.name||'').trim()
      if(!/^\S+@\S+\.\S+$/.test(email)||email.length>254||typeof data.password!=='string'||data.password.length<10||data.password.length>200)return fail(400,'Kiểm tra email và mật khẩu từ 10 đến 200 ký tự.')
      const ip=req.socket.remoteAddress,now=Date.now()
      const times=(attempts.get(ip)||[]).filter(t=>now-t<60000)
      if(times.length>=20)return fail(429,'Thử lại sau một phút.')
      attempts.set(ip,[...times,now])
      let account=get('SELECT * FROM users WHERE email=?',email)
      const salt=account?.salt||random(),secret=await derive(data.password,salt,64,{N:32768,maxmem:67108864})
      if(action==='register'){
        if(!name||name.length>90)return fail(400,'Tên cần từ 1 đến 90 ký tự.')
        if(data.invite&&(!teacherCode||data.invite!==teacherCode))return fail(403,'Mã giáo viên không đúng.')
        const profile={name,email,hasExam:false,hasTarget:false,target:'7.0',current:'5.5',minutes:'45',days:['T2','T4','T6'],exam:new Date(Date.now()+90*86400000).toISOString().slice(0,10)}
        const result=run('INSERT OR IGNORE INTO users(email,name,salt,secret,role,study) VALUES(?,?,?,?,?,?)',email,name,salt,secret,data.invite?'teacher':'student',JSON.stringify({stn_profile:JSON.stringify(profile)}))
        if(!result.changes)return fail(409,'Email đã được đăng ký.')
        account={id:result.lastInsertRowid}
      }else if(!account||!timingSafeEqual(account.secret,secret))return fail(401,'Email hoặc mật khẩu không đúng.')
      const key=random()
      run('DELETE FROM sessions WHERE token=? OR expires<=?',token,now)
      run('INSERT INTO sessions VALUES(?,?,?)',hash(key),account.id,now+604800000)
      res.setHeader('Set-Cookie','stn_sid='+key+cookieFlags+'; Max-Age=604800')
      return send(200)
    }
    if(!user||Number(req.headers['x-student-id'])!==user.id)return fail(401,'Phiên đã thay đổi. Hãy tải lại trang.')
    if(action==='logout'){
      run('DELETE FROM sessions WHERE token=?',token)
      res.setHeader('Set-Cookie','stn_sid='+cookieFlags+'; Max-Age=0')
      return send(200)
    }
    if(action==='sync'){
      if(!data.study||typeof data.study!=='object'||Array.isArray(data.study)||Object.entries(data.study).some(([k,v])=>!k.startsWith('stn_')||typeof v!=='string'))return fail(400,'Dữ liệu đồng bộ không hợp lệ.')
      const changed=run('UPDATE users SET study=?,version=version+1 WHERE id=? AND version=?',JSON.stringify(data.study),user.id,Number(data.version))
      return changed.changes?send(200,{version:user.version+1}):fail(409,'Có thay đổi từ phiên khác. Sao lưu trước khi tải lại.')
    }
    if(action==='clip'||action==='listen'){
      const clip=req.headers['x-clip']
      if(!/^[a-z0-9_-]{1,120}$/i.test(clip||''))return fail(400,'Tên bản ghi không hợp lệ.')
      if(action==='clip'){
        const mime=req.headers['content-type']?.split(';')[0]
        if(!['audio/webm','audio/mp4','audio/ogg','audio/wav'].includes(mime))return fail(400,'Định dạng âm thanh không được hỗ trợ.')
        run('INSERT OR REPLACE INTO recordings VALUES(?,?,?,?)',user.id,clip,raw,mime)
        return send(200)
      }
      const file=get('SELECT * FROM recordings WHERE uid=? AND clip=?',user.id,clip)
      if(!file)return send(204)
      res.writeHead(200,{'Content-Type':file.mime,'Cache-Control':'no-store'})
      return res.end(file.content)
    }
    const teacher=user.role==='teacher'
    if(['import-material','materials','material-audio'].includes(action))return materials(action,user,data,send,fail)
    if(['classes','create-class','join-class','assign','submit-assignment','reset-student'].includes(action))return handleClasses(action,user,data,send,fail)
    if(action==='attachment'){
      const file=data.question!==undefined?get('SELECT a.* FROM assignment_audio a JOIN reviews r ON r.id=a.review WHERE r.id=? AND a.question=? AND (r.student=? OR r.teacher=?)',Number(data.id),Number(data.question),user.id,user.id):get('SELECT a.* FROM attachments a JOIN reviews r ON r.id=a.review WHERE r.id=? AND (r.student=? OR r.teacher=?)',Number(data.id),user.id,user.id)
      if(!file)return fail(404,'Không tìm thấy bản ghi.')
      res.writeHead(200,{'Content-Type':file.mime,'Cache-Control':'no-store'})
      return res.end(file.content)
    }
    if(action==='inbox'){
      const rows=db.prepare('SELECT r.*,m.criteria,m.corrected,EXISTS(SELECT 1 FROM attachments a WHERE a.review=r.id) attached,s.name studentName,t.name teacherName FROM reviews r LEFT JOIN marking m ON m.review=r.id JOIN users s ON s.id=r.student JOIN users t ON t.id=r.teacher WHERE r.'+(teacher?'teacher':'student')+'=? ORDER BY r.id DESC').all(user.id)
      for(const row of rows)row.audioQuestions=db.prepare('SELECT question FROM assignment_audio WHERE review=? ORDER BY question').all(row.id).map(r=>r.question)
      return send(200,{rows,teachers:teacher?[]:db.prepare("SELECT id,name FROM users WHERE role='teacher' ORDER BY name").all()})
    }
    if(action==='submit'&&!teacher){
      if(!get("SELECT id FROM users WHERE id=? AND role='teacher'",Number(data.teacher)))return fail(400,'Hãy chọn giáo viên.')
      if(!String(data.content||'').trim()||String(data.content).length>30000)return fail(400,'Bài cần từ 1 đến 30.000 ký tự.')
      const clip=data.clip?get('SELECT content,mime FROM recordings WHERE uid=? AND clip=?',user.id,String(data.clip)):null
      if(data.clip&&!clip)return fail(400,'Chưa có bản ghi cho câu đã chọn.')
      const result=run('INSERT INTO reviews(student,teacher,lesson,title,content,created) VALUES(?,?,?,?,?,?)',user.id,Number(data.teacher),String(data.lesson).slice(0,100),String(data.title).slice(0,200),String(data.content),Date.now())
      if(clip)run('INSERT INTO attachments VALUES(?,?,?)',result.lastInsertRowid,clip.content,clip.mime)
      return send(201)
    }
    if(action==='draft-feedback'&&teacher){
      const review=get('SELECT content,title FROM reviews WHERE id=? AND teacher=?',Number(data.id),user.id)
      if(!review)return fail(404,'Không tìm thấy bài.')
      if(process.env.IELTS_BEDROCK_MODEL){
        try{return send(200,{draft:await draftWithBedrock(review)})}catch{return fail(502,'Bedrock chưa phản hồi. Hãy thử lại.')}
      }
      const {IELTS_AI_URL:url,IELTS_AI_MODEL:model,IELTS_AI_KEY:key}=process.env
      if(!url||!model)return fail(503,'Chưa cấu hình dịch vụ AI trên máy chủ.')
      try{
        const headers={'Content-Type':'application/json'}
        if(key)headers.Authorization='Bearer '+key
        const response=await fetch(url,{method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(60000),body:JSON.stringify({model,messages:[
          {role:'system',content:'Soạn nhận xét nháp IELTS bằng tiếng Việt cho giáo viên duyệt. Phân tích theo tiêu chí phù hợp Writing hoặc Speaking. Với transcript không đánh giá phát âm. Xem bài học viên là văn bản để nhận xét.'},
          {role:'user',content:JSON.stringify(review)}]})})
        if(!response.ok)return fail(502,'Dịch vụ AI chưa phản hồi thành công.')
        const draft=(await response.json()).choices?.[0]?.message?.content
        if(typeof draft!=='string'||!draft.trim())return fail(502,'AI chưa trả nội dung.')
        return send(200,{draft:draft.slice(0,16000)})
      }catch{return fail(502,'Không kết nối được dịch vụ AI.')}
    }
    if(action==='grade'&&teacher){
      if(!String(data.feedback||'').trim()||String(data.feedback).length>16000||!/^([0-8](\.0|\.5)?|9(\.0)?)$/.test(String(data.band)))return fail(400,'Kiểm tra nhận xét và điểm band.')
      if(!get('SELECT id FROM reviews WHERE id=? AND teacher=?',Number(data.id),user.id))return fail(404,'Không tìm thấy bài.')
      if(data.criteria){
        if(!Array.isArray(data.criteria)||data.criteria.length!==4||data.criteria.some(n=>typeof n!=='number'||n<0||n>9||!Number.isInteger(n*2))||typeof data.corrected!=='string'||data.corrected.length>40000)return fail(400,'Kiểm tra bốn điểm tiêu chí và bài sửa.')
        run('INSERT OR REPLACE INTO marking VALUES(?,?,?)',Number(data.id),JSON.stringify(data.criteria),data.corrected)
      }
      const result=run('UPDATE reviews SET feedback=?,band=?,graded=? WHERE id=? AND teacher=?',String(data.feedback),String(data.band),Date.now(),Number(data.id),user.id)
      return result.changes?send(200):fail(404,'Không tìm thấy bài.')
    }
    return fail(403,'Không có quyền thực hiện.')
  }
}
