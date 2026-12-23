const UI_MOCK = {
  sources:['STN Practice','STN Academic','STN Mock Test'],
  topics:['Education','Environment','Community','Technology','Travel'],
  words:[
    {word:'vivid',meaning:'sống động, rõ nét',definition:'Producing clear and strong images in the mind.',example:'A vivid image can make a word easier to remember.',translation:'Một hình ảnh sống động có thể giúp bạn nhớ từ dễ hơn.'},
    {word:'sustainable',meaning:'bền vững',definition:'Able to continue without exhausting resources.',example:'The city is investing in sustainable transport.',translation:'Thành phố đang đầu tư vào giao thông bền vững.'},
    {word:'efficient',meaning:'hiệu quả',definition:'Working well without wasting time or energy.',example:'A short daily routine can be more efficient.',translation:'Một thói quen ngắn mỗi ngày có thể hiệu quả hơn.'},
    {word:'recall',meaning:'nhớ lại',definition:'To bring information back into your memory.',example:'Try to recall the word before checking the answer.',translation:'Hãy thử nhớ lại từ trước khi xem đáp án.'},
    {word:'resources',meaning:'nguồn lực, tài nguyên',definition:'Supplies used to achieve a purpose.',example:'Libraries provide valuable learning resources.',translation:'Thư viện cung cấp những tài nguyên học tập giá trị.'},
    {word:'familiar',meaning:'quen thuộc',definition:'Well known to you.',example:'Connect new vocabulary with familiar places.',translation:'Kết nối từ mới với các địa điểm quen thuộc.'},
    {word:'pedestrian',meaning:'người đi bộ',definition:'A person travelling on foot.',example:'This street is a pedestrian area.',translation:'Con phố này là khu vực dành cho người đi bộ.'},
    {word:'intervals',meaning:'các khoảng thời gian',definition:'Periods between events.',example:'Review the words at regular intervals.',translation:'Ôn các từ ở những khoảng thời gian đều đặn.'}
  ],
  dictation:[
    ['Welcome to our community library.','Chào mừng bạn đến với thư viện cộng đồng.'],
    ['We are open every weekday.','Chúng tôi mở cửa vào tất cả các ngày trong tuần.'],
    ['Please bring a photo ID.','Vui lòng mang theo giấy tờ có ảnh.'],
    ['The conversation club meets on Thursday.','Câu lạc bộ hội thoại gặp nhau vào thứ Năm.'],
    ['You do not need to register.','Bạn không cần đăng ký.'],
    ['Please arrive ten minutes early.','Vui lòng đến sớm mười phút.'],
    ['The train leaves at eight fifteen.','Tàu khởi hành lúc tám giờ mười lăm.'],
    ['Breakfast is included in the price.','Bữa sáng đã được bao gồm trong giá.'],
    ['We can visit the museum after lunch.','Chúng ta có thể đến bảo tàng sau bữa trưa.'],
    ['A little practice every day makes a difference.','Luyện tập một chút mỗi ngày sẽ tạo nên sự khác biệt.']
  ],
  sampleEssay:'The chart compares the number of visits to a community library by three age groups in 2020 and 2025. Overall, library visits increased in all three groups. Adults aged 18–59 remained the largest group, while the figures for younger and older visitors also rose.\n\nIn 2020, adults recorded 40 thousand visits, compared with 20 thousand for people under 18. By 2025, these figures had reached 55 thousand and 35 thousand respectively. Both groups therefore experienced an increase of 15 thousand visits.\n\nThe group aged 60 and over made the fewest visits in each year. However, their number doubled from 15 thousand to 30 thousand. Although this group remained smaller than the others, its proportional growth was the strongest.\n\nTaken together, the figures indicate a broad increase in library use across the community. The overall number of visits rose from 75 thousand to 120 thousand over the five-year period.',
  draftEssay:'The chart illustrate the number of visits to a library in two different years. Overall, visits increased in every age group, and adults had the most visits.\n\nIn 2020, adults made 40 thousand visits. This number increased to 55 thousand in 2025. Young people also increased from 20 to 35 thousand. The older group was more lower, at 15 thousand in 2020, but reached 30 thousand five years later.\n\nIt is clear that the library became more popular. There are many reasons for this growth, such as better services and more interesting books.',
  criteria:{
    Writing:[['TA','Task Achievement','Đáp ứng yêu cầu đề bài',6.5],['CC','Coherence & Cohesion','Mạch lạc và liên kết',6],['LR','Lexical Resource','Từ vựng',6.5],['GR','Grammatical Range','Ngữ pháp',6]],
    Speaking:[['FC','Fluency & Coherence','Trôi chảy và mạch lạc',6.5],['LR','Lexical Resource','Từ vựng',6],['GR','Grammatical Range','Ngữ pháp',6],['PR','Pronunciation','Phát âm',6.5]]
  },
  corrections:[
    {code:'GR',before:'The chart illustrate',after:'The chart illustrates',why:'Chủ ngữ “The chart” là số ít nên động từ cần thêm -s.'},
    {code:'LR',before:'more lower',after:'lower',why:'“Lower” đã là dạng so sánh hơn, không dùng thêm “more”.'},
    {code:'TA',before:'There are many reasons for this growth, such as better services and more interesting books.',after:'Total visits rose from 75 thousand to 120 thousand.',why:'Task 1 yêu cầu mô tả dữ liệu được cung cấp, tránh suy đoán nguyên nhân.'},
    {code:'CC',before:'Young people also increased',after:'The number of visits by younger people also increased',why:'Nêu rõ đối tượng tăng là số lượt ghé thư viện, giúp câu văn rõ nghĩa.'}
  ],
  comments:[{name:'Mai Anh',text:'Mình thấy chia bài viết theo từng đoạn dễ theo dõi hơn.',time:'2 giờ trước'},{name:'Minh Khoa',text:'Nên xem lại câu sai rồi làm lại một lần để nhớ cách xử lý.',time:'Hôm qua'}],
  notifications:[{title:'Kế hoạch tuần này đã sẵn sàng',text:'Một buổi Reading và một buổi Listening đang chờ bạn.',route:'plan'},{title:'Đến giờ ôn 8 từ vựng',text:'Ôn nhanh những từ đã gặp trong bài luyện.',route:'vocabulary'},{title:'Bài chấm Writing minh họa',text:'Khám phá nhận xét theo bốn tiêu chí.',route:'review/writing-learning'}]
};
let FULL_EXAMS=[];
function initializeMockTests(){
  tests.forEach((t,i)=>Object.assign(t,{source:i%2?'STN Academic':'STN Practice',topic:UI_MOCK.topics[i%5],part:t.skill==='Reading'||t.skill==='Listening'?1:t.skill==='Writing'?(t.task||2):t.id==='speaking-hometown'?1:2,kind:'single',questionType:t.questions?'Multiple choice':t.skill==='Writing'?(t.task===1?'Bar chart':'Opinion essay'):'Speaking topic',cover:['book','city','headphones','travel','chart','park','mic','skills'][i]}));
  const memory=tests[0],cities=tests[1],listen=tests[2];
  const advanced=[
    {id:'reading-headings',title:'Memory strategies · Matching headings',questionType:'Matching headings',skill:'Reading',base:memory,questions:[{type:'matching',q:'Paragraph 1',options:['Connecting words with meaning','Using familiar places','Reviewing over time','Combining methods with practice'],answer:0,why:'The opening paragraph introduces meaningful connections.'},{type:'matching',q:'Paragraph 2',options:['Connecting words with meaning','Using familiar places','Reviewing over time','Combining methods with practice'],answer:1,why:'Paragraph 2 explains the memory palace.'},{type:'matching',q:'Paragraph 3',options:['Connecting words with meaning','Using familiar places','Reviewing over time','Combining methods with practice'],answer:2,why:'Paragraph 3 introduces spaced review.'}]},
    {id:'reading-features',title:'Greener cities · Matching information',questionType:'Matching information',skill:'Reading',base:cities,questions:[{type:'matching',q:'Which paragraph explains why cities retain heat?',options:['A','B','C','D'],answer:0,why:'Paragraph A explains heat absorption by concrete and asphalt.'},{type:'matching',q:'Which paragraph discusses fair distribution of resources?',options:['A','B','C','D'],answer:2,why:'Paragraph C discusses using data to prioritise neighbourhoods.'},{type:'multi',q:'Choose TWO cooling measures mentioned in the passage.',options:['Reflective roofs','Removing every road','Trees','Closing libraries'],answer:[0,2],why:'Trees and reflective roofs are both mentioned.'}]},
    {id:'listening-map',title:'Community centre · Map labelling',questionType:'Map labelling',skill:'Listening',base:listen,map:true,questions:[{type:'matching',q:'Reception',options:['A · Entrance','B · Main hall','C · Garden','D · Café'],answer:0,why:'On the demonstration plan, reception is by the entrance.'},{type:'matching',q:'Conversation club',options:['A · Entrance','B · Main hall','C · Garden','D · Café'],answer:1,why:'The main hall hosts group activities in this sample.'},{type:'multi',q:'Which TWO documents are mentioned in the library announcement?',options:['Photo ID','Proof of address','School report','Train ticket'],answer:[0,1],why:'The announcement asks for photo ID and proof of address.'}]},
    {id:'listening-table',title:'Library information · Table completion',questionType:'Table completion',skill:'Listening',base:listen,table:true,questions:[{type:'gap',q:'Weekday closing time (hour)',answer:'6',accept:['six'],why:'The library closes at six.'},{type:'gap',q:'Saturday closing time (hour)',answer:'4',accept:['four'],why:'The library closes at four on Saturday.'},{type:'gap',q:'Conversation club room',answer:'3',accept:['three'],why:'The club meets in Room Three.'}]}
  ];
  for(const x of advanced){const {base,...rest}=x;tests.push({...structuredClone(base),...rest,source:'STN Academic',kind:'single',level:'B2–C1',minutes:20})}
  for(const [type,title] of [['line','Transport choices over time'],['pie','Household spending'],['table','Library visits by age'],['process','Recycling paper'],['map','A community centre layout']]){tests.push({...structuredClone(tests.find(t=>t.id==='writing-learning')),id:'writing-'+type,title:'Task 1 · '+title,chartType:type,prompt:({line:'The line graph shows changes in the use of public transport and private cars between 2020 and 2025. Summarise the main features and make comparisons where relevant.',pie:'The pie chart shows the proportion of household spending in four categories. Summarise the information and make comparisons where relevant.',table:'The table shows library visits by age group in 2020 and 2025. Summarise the main features and compare the figures.',process:'The diagram shows the stages in paper recycling. Summarise the process by describing the main stages.',map:'The plan shows the layout of a community centre. Describe the main features and locations.'})[type],source:'STN Academic',questionType:type,topic:'Community'})}
  tests.push({...structuredClone(tests.find(t=>t.id==='speaking-skill')),id:'speaking-part3',title:'Part 3 · Learning and society',part:3,prompts:['Why do people need to keep learning throughout life?','Should schools focus more on practical skills?','How has technology changed the way people learn?'],source:'STN Academic'});
  installOriginals();
  tests.push(...youpassReceptive);
  for(const [title,subtitle,prompt,modelEssay,modelSource] of youpassWriting){
    tests.push({id:'youpass-writing-'+title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''),skill:'Writing',part:2,task:2,minutes:40,level:'IELTS Academic',title,subtitle,prompt,modelEssay,modelSource,source:'YouPass',instructions:'Viết ít nhất 250 từ.'})
  }
  for(const {title,questions} of youpassSpeaking){
    tests.push({id:'youpass-speaking-'+questions[0].url.split('/').pop(),skill:'Speaking',part:1,title,subtitle:'Speaking Part 1',level:'IELTS Academic',source:'YouPass',minutes:Math.max(3,questions.length),prompts:questions.map(q=>q.prompt),promptLinks:questions.map(q=>q.url)})
  }
  tests.push({
    id:'youpass-writing-fire-escape',skill:'Writing',part:1,task:1,minutes:20,level:'IELTS Academic',title:'Fire exit plan in a college accommodation',subtitle:'Map',source:'YouPass',chart:true,chartType:'map',chartImage:'./assets/youpass-fire-escape.avif',
    prompt:'The diagram shows the fire escape plan for a student accommodation in the second floor of a college. Summarise the information by selecting and reporting the main features, and make comparisons where appropriate.',
    instructions:'Viết ít nhất 150 từ.',modelSource:'https://e-learning.youpass.vn/practice/writing-task-1/14076',
    modelEssay:[
      'The diagram illustrates the fire evacuation arrangements for a student residence on the second floor of a college.',
      'Overall, the plan features seven bedrooms arranged around one central corridor and two staircases on the left and at the top of the building. In case of a fire, residents are divided between two evacuation routes, one via each staircase, and each route leads to its own meeting point outside.',
      'Regarding the left side of the college accommodation, bedrooms 1 and 2 are adjacent to each other in the top-left corner and open onto the corridor, from where students are directed towards the staircase in the lower-left part of the building. In contrast, bedroom 3 occupies the lower-left section of the building, with its doorway located close to the same staircase, providing its occupants with relatively direct access to the exit. These stairs lead out to meeting point 1, which is situated just outside the accommodation.',
      'As for the remaining part of the building, located along its right side are bedrooms 4 and 5. Their doors on the left-hand wall open onto the corridor, from where occupants make their way to the staircase at the top of the building. Similarly, students in bedrooms 6 and 7, which lie side by sidealong the bottom-right section, are expected to exit upwards into the central area, which also connects to the same staircase. Additionally, there is an arrow leading from the lift, situated in the upper-middle part of the corridor, to the top stairs, which suggests that anyone in it during an emergency is directed to leave the lift and evacuate via this exit. People who leave via this route then gather at the designated meeting point 2, lying just outside the top of the building.'
    ].join('\n\n')
  })
  tests.push({
  "id": "youpass-writing-cinema-trends",
  "skill": "Writing",
  "part": 1,
  "task": 1,
  "minutes": 20,
  "level": "IELTS Academic",
  "title": "Going to the cinema",
  "subtitle": "Line graph",
  "source": "YouPass",
  "chart": true,
  "chartType": "line",
  "chartImage": "./assets/youpass-cinema-trends.avif",
  "instructions": "Viết ít nhất 150 từ.",
  "modelSource": "https://e-learning.youpass.vn/practice/writing-with-ai/3159/result?answerId=21744159&sample=true",
  "prompt": "The graph shows the percentage of people visiting the cinema once a month or more between 1984 and 2003 (4 age groups). Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
  "modelEssay": "The line graph gives information about the proportion of people of different age groups going to the movies at least one time per month from 1984 to 2003.\n\nOverall, it is clear that the popularity of going to the cinema went up during the period shown among all four age brackets, with the 15-24 group doing so the most, while those above 35 years old had the least interest.\n\nLooking at younger individuals, in 1984, around 18% of those from 15 to 24 had the habit of visiting the cinema, far higher than the youngest group, 7-14, at 10%. An upward trend was recorded for the former group, with its figures rising to around 32% in 1992, before fluctuating and peaking at approximately 57% in 2003. A similar increasing tendency was seen in the 7-14 age bracket, as the numbers rose to 18% in 1992, continued climbing to reach 30% in 2003.\n\nRegarding the other groups, there were around 4% of 25-to-35-year-olds and 1% of people older than that going to the cinema at least once a month in 1984. The younger bracket's numbers increased significantly to a quarter (25%) in 2003, despite some fluctuations from 1996 to 2000, while those for the older group did so far less significantly, rising to only about 12% in 2003."
})
  const speakingMockParts = ['speaking-hometown','speaking-skill','speaking-part3'].map((source,index)=>{
    const part=structuredClone(tests.find(t=>t.id===source))
    part.sampleExt='wav'
    part.id='mock-speaking-part-'+(index+1)
    if(index===0)part.prompts.push('How do you usually travel around your town?', 'Where do you like to spend weekends?', 'What would you change about your neighbourhood?', 'What do you usually do in the morning?', 'Do you prefer studying alone?', 'Where do you concentrate best?', 'What do you enjoy reading?', 'How do you choose a book?', 'Do you ever recommend books to friends?')
    if(index===1)part.prompts=part.prompts.slice(0,1)
    if(index===2)part.prompts.push('What can communities do to help adults learn new skills?')
    tests.push(part)
    return part.id
  })
  FULL_EXAMS.push({id:'full-writing',title:'IELTS Academic Writing · Full Test',skill:'Writing',partIds:['writing-learning','writing-cities'],questions:2,minutes:60,source:'STN Mock Test',kind:'full'},{id:'full-speaking',title:'IELTS Speaking · Parts 1–2–3',skill:'Speaking',partIds:['speaking-hometown','speaking-skill','speaking-part3'],questions:3,minutes:15,source:'STN Mock Test',kind:'full'},{id:'mock-academic',title:'IELTS Academic · Mock Test 01',skill:'All',partIds:[...FULL_EXAMS.find(x=>x.id==='full-reading').partIds,...FULL_EXAMS.find(x=>x.id==='full-listening').partIds,'writing-learning','writing-cities',...speakingMockParts],questions:4,minutes:165,source:'STN Mock Test',kind:'mock'});
}
