let schedules = JSON.parse(localStorage.getItem("schedules")) || [];
let currentDate = new Date();

// 保存
function save() {
  localStorage.setItem("schedules", JSON.stringify(schedules));
}

// 日付
function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// 曜日
function getDayOfWeek(dateStr) {
  const days = ["日","月","火","水","木","金","土"];
  return days[new Date(dateStr).getDay()];
}

// 上書き
function upsertSchedule(newItem) {
  schedules = schedules.filter(s =>
    !(s.date === newItem.date && s.type === newItem.type)
  );
  schedules.push(newItem);
}

// =====================
// 月変更
// =====================
function changeMonth(offset) {
  currentDate.setMonth(currentDate.getMonth() + offset);
  renderAll();
}

function renderMonthLabel() {
  document.getElementById("monthLabel").textContent =
    `${currentDate.getFullYear()}年 ${currentDate.getMonth()+1}月`;
}

// =====================
// 前日・当日・翌日
// =====================
function renderHighlight() {
  const highlight = document.getElementById("highlight");
  highlight.innerHTML = "";

  const today = new Date();
  today.setHours(0,0,0,0);

  const dates = [
    { label: "前日", offset: -1 },
    { label: "当日", offset: 0 },
    { label: "翌日", offset: 1 }
  ];

  dates.forEach(d => {
    let target = new Date(today);
    target.setDate(today.getDate() + d.offset);

    let dateStr = formatDate(target);
    const items = schedules.filter(s => s.date === dateStr);

    let text = "OFF";

    if (items.length > 0) {
      text = items.map(item => {
        let t = item.start && item.end ? `${item.start}～${item.end} ` : "";
        let p = item.place ? ` @${item.place}` : "";
        return t + (item.text || "") + p;
      }).join(" / ");
    }

    let div = document.createElement("div");
    div.className = "highlight-item";
    div.textContent = `【${d.label}】 ${dateStr} ${text}`;

    highlight.appendChild(div);
  });
}

// =====================
// カレンダー
// =====================
function renderCalendar() {
  const tbody = document.getElementById("calendar-body");
  tbody.innerHTML = "";

  const showPast = document.getElementById("togglePast").checked;
  const today = new Date();
  today.setHours(0,0,0,0);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const lastDate = new Date(year, month + 1, 0).getDate();

  for (let date = 1; date <= lastDate; date++) {
    const fullDate = `${year}-${String(month+1).padStart(2,'0')}-${String(date).padStart(2,'0')}`;
    const itemDate = new Date(fullDate);

    if (!showPast && itemDate < today) continue;

    let tr = document.createElement("tr");

    let tdDate = document.createElement("td");
    tdDate.innerHTML = `${date}日<br><span class="day">(${getDayOfWeek(fullDate)})</span>`;
    tr.appendChild(tdDate);

    const daySchedules = schedules.filter(s => s.date === fullDate);

    let time = [];
    let content = [];
    let event = [];
    let place = [];

    daySchedules.forEach(item => {
      if (item.start && item.end) time.push(`${item.start}～${item.end}`);
      if (item.type === "event") event.push(item.text || "");
      else if (item.text) content.push(item.text);
      if (["match","tournament"].includes(item.type) && item.place) place.push(item.place);
    });

    function cell(arr, fallback="-") {
      let td = document.createElement("td");
      td.innerHTML = arr.length ? arr.join("<br>") : fallback;
      return td;
    }

    tr.appendChild(cell(time));
    tr.appendChild(cell(content,"OFF"));
    tr.appendChild(cell(event));
    tr.appendChild(cell(place));

    let tdBtn = document.createElement("td");

    const types = [
      { label:"練習",value:"practice"},
      { label:"試合",value:"match"},
      { label:"大会",value:"tournament"},
      { label:"OFF",value:"off"},
      { label:"行事",value:"event"}
    ];

    types.forEach(t=>{
      let btn=document.createElement("button");
      btn.textContent=t.label;

      btn.onclick=()=>{
        let text="";

        if(t.value==="practice") text="練習";
        else if(["match","tournament","event"].includes(t.value)){
          text=prompt("内容入力");
          if(text===null)return;
        }

        let start="",end="";
        if(!["off","event"].includes(t.value)){
          start=prompt("開始時刻")||"";
          end=prompt("終了時刻")||"";
        }

        let place="";
        if(["match","tournament"].includes(t.value)){
          place=prompt("場所")||"";
        }

        upsertSchedule({date:fullDate,type:t.value,text,start,end,place});
        save();
        renderAll();
      };

      tdBtn.appendChild(btn);
    });

    let delBtn=document.createElement("button");
    delBtn.textContent="削除";
    delBtn.onclick=()=>{
      schedules=schedules.filter(s=>s.date!==fullDate);
      save();
      renderAll();
    };

    tdBtn.appendChild(delBtn);

    tr.appendChild(tdBtn);
    tbody.appendChild(tr);
  }
}

// =====================
// 一覧
// =====================
function renderLists() {
  const map={
    off:"offList",
    practice:"practiceList",
    match:"matchList",
    tournament:"tournamentList",
    event:"eventList"
  };

  Object.values(map).forEach(id=>document.getElementById(id).innerHTML="");

  const sorted=[...schedules].sort((a,b)=>
    new Date(a.date+(a.start||""))-new Date(b.date+(b.start||""))
  );

  sorted.forEach(item=>{
    const li=document.createElement("li");
    let t=item.start&&item.end?`${item.start}～${item.end} `:"";
    let p=item.place?` @${item.place}`:"";
    li.textContent=`${item.date} ${t}${item.text||""}${p}`;
    document.getElementById(map[item.type]).appendChild(li);
  });
}

// =====================
// スクロール
// =====================
function scrollToList(){
  document.getElementById("listTop").scrollIntoView({behavior:"smooth"});
}

function scrollToTop(){
  window.scrollTo({top:0,behavior:"smooth"});
}

// =====================
function renderAll(){
  renderMonthLabel();
  renderHighlight();
  renderCalendar();
  renderLists();
}

renderAll();