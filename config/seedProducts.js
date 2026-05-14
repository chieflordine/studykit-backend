// =========================================
// StudyKit — config/seedProducts.js
// Initial product data seeded into MongoDB
// =========================================
module.exports = [
  {
    id:1, name:"Semester Master Planner", category:"Study Planners",
    desc:"Plan your entire semester week by week with class schedules, goals & deadlines.",
    fullDesc:"The ultimate semester planner to help you stay on top of every class, deadline, and goal from day one to finals week.",
    price:8.99, oldPrice:null, badge:"hot", bg:"bg1", icon:"📅", tool:"tool-planner.html",
    formats:["PDF","Notion","Google Docs"], downloads:230,
    features:["Weekly & monthly layout","Class schedule tracker","Goal-setting section","Exam countdown","Grade tracking"],
    included:["12-page weekly planner PDF","Monthly overview sheets","Semester goals worksheet","Exam prep countdown","Habit tracker bonus page"],
    whoFor:["University students","Anyone juggling multiple subjects","First-year students"],
    previews:["📅","📋","🗓️","✅"]
  },
  {
    id:2, name:"Cornell Note Bundle", category:"Note Templates",
    desc:"5 beautifully designed note templates for every type of lecture or class.",
    fullDesc:"5 professionally designed note templates using the Cornell method — the most effective note-taking system backed by research.",
    price:5.99, oldPrice:null, badge:"new", bg:"bg2", icon:"📓", tool:"tool-notes.html",
    formats:["PDF","Word","Google Docs"], downloads:118,
    features:["5 distinct layouts","Cornell + summary method","Space for key questions","Color-coded sections","Works for all subjects"],
    included:["Cornell classic template","Lecture outline format","Mind map note sheet","Q&A study template","Blank grid template"],
    whoFor:["Students who want better retention","Anyone who struggles with revision","Lecture-heavy courses"],
    previews:["📓","✏️","📝","🗒️"]
  },
  {
    id:3, name:"Exam Flashcard Kit", category:"Flashcard Kits",
    desc:"Printable & digital flashcard templates — blank, lined, and image-ready.",
    fullDesc:"Printable and digital flashcard templates for any subject. Blank, lined, and image-ready cards to help you memorize faster.",
    price:6.99, oldPrice:9.99, badge:"sale", bg:"bg3", icon:"🃏", tool:"tool-flashcards.html",
    formats:["PDF","Anki Deck","Notion"], downloads:175,
    features:["3 card sizes","Blank, lined & image-slot versions","Color-coded by subject","Anki-ready","Print-ready PDF"],
    included:["Small flashcard set","Large flashcard set (A5)","Digital Anki deck","Subject divider cards","Study schedule bonus"],
    whoFor:["Students preparing for exams","Anyone learning a language","Medical & law students"],
    previews:["🃏","📚","🎯","🧠"]
  },
  {
    id:4, name:"Weekly Study Planner", category:"Study Planners",
    desc:"Simple, distraction-free weekly layout with a habit tracker and focus timer.",
    fullDesc:"A clean, distraction-free weekly planner with a built-in habit tracker and Pomodoro focus timer log.",
    price:4.99, oldPrice:null, badge:null, bg:"bg4", icon:"✅", tool:"tool-weekly.html",
    formats:["PDF","Notion"], downloads:92,
    features:["7-day weekly layout","Daily habit tracker","Pomodoro session log","Priority task section","Weekly reflection"],
    included:["Weekly planner PDF (52 weeks)","Habit tracker grid","Pomodoro session log","Priority matrix","Notion dashboard"],
    whoFor:["Students with busy schedules","Productivity enthusiasts","Pomodoro technique users"],
    previews:["✅","📅","⏱️","🎯"]
  },
  {
    id:5, name:"GPA Goal Tracker", category:"Grade Calculators",
    desc:"Set your target GPA and track every assignment, quiz and exam toward it.",
    fullDesc:"Set your target GPA and track every assignment, quiz, and exam toward it. See exactly what grades you need.",
    price:3.99, oldPrice:null, badge:"new", bg:"bg5", icon:"📊", tool:"tool-gpa.html",
    formats:["Excel","Google Sheets","PDF"], downloads:54,
    features:["Target GPA calculator","Per-subject grade tracker","Assignment weight calculator","Visual progress","End-of-term projection"],
    included:["GPA tracker spreadsheet","Per-subject breakdown","Assignment weight formula","Grade projection calculator","Printable PDF summary"],
    whoFor:["Students with GPA goals","Scholarship applicants","Pre-med & pre-law students"],
    previews:["📊","🎯","📈","✏️"]
  },
  {
    id:6, name:"Exam Countdown Kit", category:"Exam Countdown",
    desc:"Countdown-style planner to break down exam prep over days or weeks.",
    fullDesc:"Break down your exam prep into manageable daily tasks. Whether you have 30 days or 7, this kit helps you walk in confident.",
    price:5.49, oldPrice:7.99, badge:"sale", bg:"bg6", icon:"⏱️", tool:"tool-countdown.html",
    formats:["PDF","Notion","Google Docs"], downloads:110,
    features:["30/14/7-day countdown plans","Daily topic checklist","Past paper tracker","Revision schedule","Exam day checklist"],
    included:["30-day countdown planner","14-day intensive plan","7-day final week plan","Topic mastery tracker","Exam day checklist"],
    whoFor:["Students with upcoming exams","Anyone who procrastinates revision","Last-minute revisers"],
    previews:["⏱️","📋","🗓️","✅"]
  }
];