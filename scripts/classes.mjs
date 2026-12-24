import { randomBytes, scryptSync } from 'node:crypto'

export function classService(db){
  db.exec(`CREATE TABLE IF NOT EXISTS classes(id INTEGER PRIMARY KEY, teacher INTEGER REFERENCES users(id), name TEXT, code TEXT UNIQUE);
    CREATE TABLE IF NOT EXISTS members(class INTEGER REFERENCES classes(id), student INTEGER REFERENCES users(id), PRIMARY KEY(class,student));
    CREATE TABLE IF NOT EXISTS assignments(id INTEGER PRIMARY KEY,class INTEGER REFERENCES classes(id),lesson TEXT,title TEXT,due INTEGER);
    CREATE TABLE IF NOT EXISTS recipients(assignment INTEGER REFERENCES assignments(id),student INTEGER REFERENCES users(id),review INTEGER REFERENCES reviews(id),PRIMARY KEY(assignment,student));`)
  db.exec('CREATE TABLE IF NOT EXISTS assignment_audio(review INTEGER REFERENCES reviews(id) ON DELETE CASCADE,question INTEGER,content BLOB,mime TEXT,PRIMARY KEY(review,question))')
  const query=(sql,...args)=>db.prepare(sql).all(...args)
  const run=(sql,...args)=>db.prepare(sql).run(...args)
  const inClass=(id,teacher,student)=>query('SELECT 1 FROM members m JOIN classes c ON c.id=m.class WHERE c.id=? AND c.teacher=? AND m.student=?',id,teacher,student).length
  return function(action,user,data,send,fail){
    const teacher=user.role==='teacher'
    if(action==='classes'){
      const classes=teacher?query('SELECT * FROM classes WHERE teacher=?',user.id):query('SELECT c.* FROM classes c JOIN members m ON c.id=m.class WHERE m.student=?',user.id)
      for(const c of classes){
        c.members=teacher?query('SELECT u.id,u.name FROM users u JOIN members m ON u.id=m.student WHERE m.class=? ORDER BY u.name',c.id):[]
        c.work=query(`SELECT a.*,r.student,u.name studentName,r.review,v.created,v.graded FROM assignments a JOIN recipients r ON r.assignment=a.id JOIN users u ON u.id=r.student LEFT JOIN reviews v ON v.id=r.review WHERE a.class=? AND (? OR r.student=?) ORDER BY a.due,r.student`,c.id,Number(teacher),user.id)
      }
      return send(200,{classes})
    }
    if(action==='create-class'&&teacher){
      const name=String(data.name||'').trim()
      if(!name||name.length>100)return fail(400,'Kiểm tra tên lớp.')
      run('INSERT INTO classes(teacher,name,code) VALUES(?,?,?)',user.id,name,randomBytes(6).toString('hex'))
      return send(201)
    }
    if(action==='join-class'&&!teacher){
      const c=query('SELECT id FROM classes WHERE code=?',String(data.code||'').trim().toLowerCase())[0]
      if(!c)return fail(404,'Không tìm thấy lớp với mã này.')
      run('INSERT OR IGNORE INTO members VALUES(?,?)',c.id,user.id)
      return send(200)
    }
    if(action==='assign'&&teacher){
      const id=Number(data.class),due=Number(data.due),lesson=String(data.lesson||''),title=String(data.title||'').trim()
      if(!query('SELECT id FROM classes WHERE id=? AND teacher=?',id,user.id).length)return fail(403,'Không có quyền giao bài.')
      if(!/^[a-zA-Z0-9_-]{1,200}$/.test(lesson)||!title||title.length>200||!Number.isSafeInteger(due)||due<=Date.now())return fail(400,'Kiểm tra đề và hạn nộp.')
      const students=query('SELECT student FROM members WHERE class=? AND (?=0 OR student=?)',id,Number(data.student||0),Number(data.student||0))
      if(!students.length)return fail(400,'Chọn học viên trong lớp.')
      db.exec('BEGIN')
      try{
        const task=run('INSERT INTO assignments(class,lesson,title,due) VALUES(?,?,?,?)',id,lesson,title,due)
        for(const row of students)run('INSERT INTO recipients(assignment,student) VALUES(?,?)',task.lastInsertRowid,row.student)
        db.exec('COMMIT')
      }catch(error){db.exec('ROLLBACK');throw error}
      return send(201)
    }
    if(action==='submit-assignment'&&!teacher){
      const task=query('SELECT a.*,c.teacher,r.review FROM recipients r JOIN assignments a ON a.id=r.assignment JOIN classes c ON c.id=a.class WHERE a.id=? AND r.student=?',Number(data.id),user.id)[0]
      if(!task)return fail(403,'Bài tập chưa được giao cho bạn.')
      if(task.review)return send(200)
      const content=String(data.content||'').trim()
      const clips=data.clips??[]
      if(!Array.isArray(clips)||clips.length>40)return fail(400,'Danh sách bản ghi không hợp lệ.')
      const files=[]
      const positions=new Set()
      for(const entry of clips){
        if(!Number.isInteger(entry?.question)||entry.question<0||entry.question>=40||positions.has(entry.question)||typeof entry.key!=='string'||!entry.key.startsWith(task.lesson+'-'+entry.question+'-')&&entry.key!==task.lesson+'-'+entry.question)return fail(400,'Bản ghi không thuộc câu đã chọn.')
        positions.add(entry.question)
        const file=query('SELECT content,mime FROM recordings WHERE uid=? AND clip=?',user.id,entry.key)[0]
        if(!file)return fail(400,'Chưa lưu được bản ghi. Hãy thử lại.')
        files.push({...file,question:entry.question})
      }
      if((!content&&!files.length)||content.length>30000)return fail(400,'Nội dung cần từ 1 đến 30.000 ký tự.')
      db.exec('BEGIN')
      try{
        const review=run('INSERT INTO reviews(student,teacher,lesson,title,content,created) VALUES(?,?,?,?,?,?)',user.id,task.teacher,task.lesson,task.title,content,Date.now())
        for(const file of files)run('INSERT INTO assignment_audio VALUES(?,?,?,?)',review.lastInsertRowid,file.question,file.content,file.mime)
        run('UPDATE recipients SET review=? WHERE assignment=? AND student=?',review.lastInsertRowid,task.id,user.id)
        db.exec('COMMIT')
      }catch(error){db.exec('ROLLBACK');throw error}
      return send(201)
    }
    if(action==='reset-student'&&teacher){
      const student=Number(data.student)
      if(!inClass(Number(data.class),user.id,student))return fail(403,'Học viên ngoài lớp.')
      const password=String(data.password||'')
      if(password.length<10||password.length>200)return fail(400,'Mật khẩu cần từ 10 đến 200 ký tự.')
      const salt=randomBytes(32).toString('hex'),secret=scryptSync(password,salt,64,{N:32768,maxmem:67108864})
      db.exec('BEGIN')
      try{run("UPDATE users SET salt=?,secret=? WHERE id=? AND role='student'",salt,secret,student);run('DELETE FROM sessions WHERE uid=?',student);db.exec('COMMIT')}
      catch(error){db.exec('ROLLBACK');throw error}
      return send(200)
    }
    return fail(403,'Không có quyền thực hiện.')
  }
}
