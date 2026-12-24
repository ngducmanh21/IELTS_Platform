export default function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  return res.status(410).json({error:'Hãy tải lại trang để nộp bài theo lượt thi.'})
}
