let schedules = JSON.parse(localStorage.getItem("schedules")) || [];

// 保存
function save() {
  localStorage.setItem("schedules", JSON.stringify(schedules));
}

// 曜日取得
function getDayOfWeek(dateStr) {
  const days = ["日","月","火","水","木","金","土"];
  return days[new Date(dateStr).getDay()];
}

// 上書き（同じ日＋同じ種類）
function upsertSchedule(newItem) {
  const index = schedules.findIndex(s =>
    s.date === newItem.date && s.type === newItem.type
  );

  if (index !== -1) {
    schedules[index] = newItem;
  } else {
    schedules.push(newItem);
  }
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

  const year = 2026;
  const month = 3;
  const lastDate = new Date(year, month + 1, 0).getDate();

  for (let date = 1; date <= lastDate; date++) {
    const fullDate = `2026-04-${String(date).padStart(2, '0')}`;
    const itemDate = new Date(fullDate);

    if (!showPast && itemDate < today) continue;

    let tr = document.createElement("tr");

    // ===== 日付 =====
    let tdDate = document.createElement("td");
    tdDate.innerHTML = `${date}日<br><span class="day">(${getDayOfWeek(fullDate)})</span>`;
    tr.appendChild(tdDate);

    const daySchedules = schedules.filter(s => s.date === fullDate);

    let time = [];
    let content = [];
    let event = [];
    let place = [];

    daySchedules.forEach(item => {
      // 時間
      if (item.start && item.end) {
        time.push(`${item.start}～${item.end}`);
      }

      // 内容
      if (item.type === "event") {
        event.push(item.text || "");
      } else {
        if (item.text) content.push(item.text);
      }

      // 場所（試合・大会のみ）
      if (["match","tournament"].includes(item.type)) {
        if (item.place) place.push(item.place);
      }
    });

    // セル作成
    function createCell(arr, fallback = "-") {
      let td = document.createElement("td");
      td.innerHTML = arr.length ? arr.join("<br>") : fallback;
      return td;
    }

    tr.appendChild(createCell(time));
    tr.appendChild(createCell(content, "OFF"));
    tr.appendChild(createCell(event));
    tr.appendChild(createCell(place));

    // ===== 操作ボタン =====
    let tdBtn = document.createElement("td");

    const types = [
      { label: "練習", value: "practice" },
      { label: "試合", value: "match" },
      { label: "大会", value: "tournament" },
      { label: "OFF", value: "off" },
      { label: "行事", value: "event" }
    ];

    types.forEach(t => {
      let btn = document.createElement("button");
      btn.textContent = t.label;

      btn.onclick = (e) => {
        e.stopPropagation();

     let text = "";

// 🔥 練習は自動入力
if (t.value === "practice") {
  text = "練習";
}

// 🔥 試合・大会・行事は手入力
else if (["match","tournament","event"].includes(t.value)) {
  text = prompt("内容入力");
  if (text === null) return;
}

        let start = "";
        let end = "";

        // 🔥 OFFと行事は時間なし
        if (!["off","event"].includes(t.value)) {
          start = prompt("開始時刻（例: 9:00）") || "";
          end = prompt("終了時刻（例: 12:00）") || "";
        }

        let place = "";

        // 🔥 試合・大会のみ場所入力
        if (["match","tournament"].includes(t.value)) {
          place = prompt("場所入力") || "";
        }

        upsertSchedule({
          date: fullDate,
          type: t.value,
          text,
          start,
          end,
          place
        });

        save();
        renderAll();
      };

      tdBtn.appendChild(btn);
    });

    // 🔥 削除ボタン（その日まとめて削除）
    let delBtn = document.createElement("button");
    delBtn.textContent = "削除";

    delBtn.onclick = () => {
      if (confirm("この日の予定を全部削除しますか？")) {
        schedules = schedules.filter(s => s.date !== fullDate);
        save();
        renderAll();
      }
    };

    tdBtn.appendChild(delBtn);

    tr.appendChild(tdBtn);
    tbody.appendChild(tr);
  }
}

// =====================
// 一覧（ソート）
// =====================
function renderLists() {
  const map = {
    off: "offList",
    practice: "practiceList",
    match: "matchList",
    tournament: "tournamentList",
    event: "eventList"
  };

  Object.values(map).forEach(id => {
    document.getElementById(id).innerHTML = "";
  });

  const sorted = [...schedules].sort((a, b) => {
    const dateA = new Date(a.date + " " + (a.start || "00:00"));
    const dateB = new Date(b.date + " " + (b.start || "00:00"));
    return dateA - dateB;
  });

  sorted.forEach(item => {
    const li = document.createElement("li");

    let time = item.start && item.end ? `${item.start}～${item.end} ` : "";
    let place = item.place ? ` @${item.place}` : "";

    li.textContent = `${item.date} ${time}${item.text || ""}${place}`;

    document.getElementById(map[item.type]).appendChild(li);
  });
}

// =====================
function renderAll() {
  renderCalendar();
  renderLists();
}

// 初期表示
renderAll();