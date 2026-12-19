/*
 * AI Workplace Guide - app logic.
 * Hash routes: #/ (home), #/step/02 (step), #/step/02/s2-t3 (step, scrolled to a task).
 * Progress and worksheet input are stored only in this browser's LocalStorage.
 */
(function () {
  "use strict";

  var C = window.AWG_CONTENT;
  var STORAGE_KEY = "awg-progress-v1";
  var main = document.getElementById("main");
  var nav = document.getElementById("stepnav");
  var promptStore = [];
  var storageOk = true;
  var state = loadState();
  var saveTimer = null;
  var toastTimer = null;

  /* ---------- storage ---------- */

  function loadState() {
    var empty = { v: 1, done: {}, ws: {}, tabs: {} };
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return empty;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return empty;
      return {
        v: 1,
        done: parsed.done && typeof parsed.done === "object" ? parsed.done : {},
        ws: parsed.ws && typeof parsed.ws === "object" ? parsed.ws : {},
        tabs: parsed.tabs && typeof parsed.tabs === "object" ? parsed.tabs : {}
      };
    } catch (e) {
      storageOk = false;
      return empty;
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      storageOk = false;
    }
  }

  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 300);
  }

  /* ---------- helpers ---------- */

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtPrompt(text) {
    return esc(text).replace(/\[([^\]\n]+)\]/g, '<mark class="ph">[$1]</mark>');
  }

  function tasksOf(step) {
    return step.blocks.filter(function (b) { return b.type === "task"; });
  }

  function isCountable(step, task) {
    return !step.draft && !task.locked;
  }

  function stepStats(step) {
    var total = 0, done = 0;
    tasksOf(step).forEach(function (t) {
      if (!isCountable(step, t)) return;
      total++;
      if (state.done[t.id]) done++;
    });
    return { total: total, done: done };
  }

  function overallStats() {
    var total = 0, done = 0;
    C.steps.forEach(function (s) {
      var st = stepStats(s);
      total += st.total;
      done += st.done;
    });
    return { total: total, done: done, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function nextTaskInStep(s) {
    var ts = tasksOf(s);
    for (var j = 0; j < ts.length; j++) {
      if (isCountable(s, ts[j]) && !state.done[ts[j].id]) return { step: s, task: ts[j], index: j };
    }
    return null;
  }

  function nextTask() {
    for (var i = 0; i < C.steps.length; i++) {
      var found = nextTaskInStep(C.steps[i]);
      if (found) return found;
    }
    return null;
  }

  function stepByNo(no) {
    for (var i = 0; i < C.steps.length; i++) if (C.steps[i].no === no) return C.steps[i];
    return null;
  }

  function taskLabel(step, index) {
    return "실습 " + Number(step.no) + "-" + (index + 1);
  }

  function stepHref(step, taskId) {
    return "#/step/" + step.no + (taskId ? "/" + taskId : "");
  }

  function fileUsage(key) {
    var used = [];
    C.steps.forEach(function (s) {
      tasksOf(s).forEach(function (t, i) {
        if (t.file === key) used.push(Number(s.no) + "-" + (i + 1));
      });
    });
    return used;
  }

  function addPrompt(text) {
    promptStore.push(text);
    return promptStore.length - 1;
  }

  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok ? Promise.resolve() : Promise.reject(new Error("copy failed"));
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(fallback);
    }
    return fallback();
  }

  /* ---------- shared fragments ---------- */

  function screenshotHtml(shot) {
    if (!shot) return "";
    if (shot.src) {
      return '<figure class="shot"><img src="' + esc(shot.src) + '" alt="' + esc(shot.caption) +
        '" loading="lazy"><figcaption>' + esc(shot.caption) + "</figcaption></figure>";
    }
    return '<figure class="shot"><div class="shot-ph" role="img" aria-label="스크린샷 준비 중: ' +
      esc(shot.caption) + '"><span class="shot-id">' + esc(shot.id) +
      '</span><span>스크린샷 준비 중</span></div><figcaption>' + esc(shot.caption) + "</figcaption></figure>";
  }

  function confirmHtml(text) {
    if (!text) return "";
    return '<p class="confirm"><span class="badge badge-confirm">확인 필요</span> ' + text + "</p>";
  }

  function promptHtml(p, fallbackLabel) {
    var id = addPrompt(p.text);
    var label = p.label ? "프롬프트 · " + esc(p.label) : fallbackLabel;
    return '<div class="prompt"><div class="prompt-head"><span>' + label +
      '</span><button type="button" class="btn btn-copy" data-copy="' + id +
      '" aria-label="' + label.replace(/<[^>]+>/g, "") + ' 복사">복사</button></div><pre class="prompt-text">' +
      fmtPrompt(p.text) + "</pre></div>";
  }

  /* ---------- blocks ---------- */

  function blockHtml(block, step, ctx) {
    switch (block.type) {
      case "lead":
        return '<p class="lead">' + block.html + "</p>";
      case "text":
        return '<section class="block">' + (block.title ? "<h2>" + esc(block.title) + "</h2>" : "") +
          block.html + "</section>";
      case "callout":
        return '<aside class="callout callout-' + esc(block.tone || "info") + '">' +
          (block.title ? "<h2>" + esc(block.title) + "</h2>" : "") + block.html + "</aside>";
      case "terms":
        return '<section class="block"><h2>꼭 알아 둘 용어 ' + block.items.length + '개</h2><div class="terms">' +
          block.items.map(function (t) {
            return '<article class="term"><h3>' + esc(t.name) +
              (t.en ? ' <span class="term-en">' + esc(t.en) + "</span>" : "") + "</h3>" +
              '<p class="term-one">' + esc(t.oneLine) + "</p>" +
              '<p><span class="term-label">쉽게 말하면</span> ' + esc(t.analogy) + "</p>" +
              '<p><span class="term-label">예시</span> ' + esc(t.example) + "</p></article>";
          }).join("") + "</div></section>";
      case "compare":
        return '<section class="block">' + (block.title ? "<h2>" + esc(block.title) + "</h2>" : "") +
          '<div class="table-wrap"><table class="compare"><thead><tr>' +
          block.headers.map(function (h) { return '<th scope="col">' + h + "</th>"; }).join("") +
          "</tr></thead><tbody>" +
          block.rows.map(function (r) {
            return "<tr>" + r.map(function (c, i) {
              return i === 0 ? '<th scope="row">' + c + "</th>" : "<td>" + c + "</td>";
            }).join("") + "</tr>";
          }).join("") + "</tbody></table></div></section>";
      case "files":
        return '<section class="block"><h2>' + esc(block.title) + "</h2>" +
          (block.html ? "<p>" + block.html + "</p>" : "") + '<ul class="files">' +
          block.items.map(function (key) {
            var f = C.files[key];
            var used = fileUsage(key);
            return '<li class="file"><div><strong>' + esc(f.name) + '</strong><span class="muted">' + esc(f.desc) +
              (used.length ? " · 실습 " + used.join(", ") : "") + "</span></div>" +
              '<a class="btn btn-outline" href="' + esc(f.href) + '" download="' + esc(f.download) +
              '">내려받기</a></li>';
          }).join("") + "</ul></section>";
      case "screenshot":
        return screenshotHtml(block);
      case "procedure":
        return '<section class="block"><h2>' + esc(block.title) + '</h2><ol class="procedure">' +
          block.items.map(function (it) {
            return "<li><h3>" + esc(it.title) + '</h3><div class="proc-body">' + it.html + "</div>" +
              (it.prompts || []).map(function (p) { return promptHtml(p, "복사해서 쓰기"); }).join("") +
              confirmHtml(it.confirm) + screenshotHtml(it.screenshot) + "</li>";
          }).join("") + "</ol></section>";
      case "tabs":
        return tabsHtml(block, step, ctx);
      case "task":
        return taskHtml(block, step, ctx);
      case "worksheet":
        return worksheetHtml();
      default:
        return "";
    }
  }

  /* Tabs hold explanation blocks only (no tasks: tasks inside tabs are not counted for progress). */
  function tabsHtml(block, step, ctx) {
    var sel = Number(state.tabs[block.id]) || 0;
    if (sel < 0 || sel >= block.tabs.length) sel = 0;
    var id = esc(block.id);
    return '<section class="tabs" data-tabs="' + id + '">' +
      (block.title ? "<h2>" + esc(block.title) + "</h2>" : "") +
      '<div class="tablist" role="tablist" aria-label="' + esc(block.title || "연결 방법") + '">' +
      block.tabs.map(function (t, i) {
        return '<button type="button" role="tab" id="tab-' + id + "-" + i + '" aria-controls="panel-' + id + "-" + i +
          '" aria-selected="' + (i === sel) + '" tabindex="' + (i === sel ? 0 : -1) + '" data-tab="' + i + '">' +
          esc(t.label) + (t.sub ? '<span class="tab-sub">' + esc(t.sub) + "</span>" : "") + "</button>";
      }).join("") + "</div>" +
      block.tabs.map(function (t, i) {
        return '<div class="tabpanel" role="tabpanel" id="panel-' + id + "-" + i + '" aria-labelledby="tab-' + id + "-" + i +
          '"' + (i === sel ? "" : " hidden") + ">" + (t.html ? '<div class="tab-intro">' + t.html + "</div>" : "") +
          t.blocks.map(function (b) { return blockHtml(b, step, ctx); }).join("") + "</div>";
      }).join("") + "</section>";
  }

  function selectTab(btn) {
    var wrap = btn.closest("[data-tabs]");
    var i = Number(btn.getAttribute("data-tab"));
    wrap.querySelectorAll('[role="tab"]').forEach(function (b, j) {
      b.setAttribute("aria-selected", String(j === i));
      b.setAttribute("tabindex", j === i ? "0" : "-1");
    });
    wrap.querySelectorAll('[role="tabpanel"]').forEach(function (p, j) { p.hidden = j !== i; });
    state.tabs[wrap.getAttribute("data-tabs")] = i;
    saveState();
  }

  function taskHtml(t, step, ctx) {
    var index = ctx.taskIndex++;
    var label = taskLabel(step, index);

    if (t.locked) {
      return '<section class="task task-locked" id="task-' + esc(t.id) + '"><div class="task-summary">' +
        '<span class="task-num">' + label + '</span><span class="task-title">' + esc(t.title) +
        '</span><span class="badge badge-lock">잠김</span></div><div class="task-body"><p>' + esc(t.goal) +
        "</p>" + '<p class="lock-note">' + t.locked + "</p></div></section>";
    }

    var countable = isCountable(step, t);
    var done = countable && !!state.done[t.id];
    var isCurrent = ctx.currentId === t.id;
    var open = isCurrent || ctx.focusId === t.id;

    var status = !countable ? '<span class="badge badge-draft">준비 중</span>'
      : done ? '<span class="badge badge-done">완료</span>'
      : isCurrent ? '<span class="badge badge-now">지금 할 차례</span>' : "";

    var h = '<details class="task' + (done ? " is-done" : "") + '" id="task-' + esc(t.id) + '"' +
      (open ? " open" : "") + ">" +
      '<summary class="task-summary"><span class="task-num">' + label + '</span><span class="task-title">' +
      esc(t.title) + '</span><span class="task-status">' + status + "</span></summary>" +
      '<div class="task-body">' +
      '<p class="task-goal"><span class="term-label">배우는 것</span> ' + t.goal + "</p>";

    if (t.file && C.files[t.file]) {
      var f = C.files[t.file];
      h += '<p class="attach"><span class="term-label">첨부 파일</span> <a href="' + esc(f.href) +
        '" download="' + esc(f.download) + '">' + esc(f.name) + " 내려받기</a></p>";
    }
    if (t.steps && t.steps.length) {
      h += '<h3 class="sub">하는 방법</h3><ol class="steps">' +
        t.steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol>";
    }
    h += confirmHtml(t.confirm);
    h += screenshotHtml(t.screenshot);
    if (t.prompts && t.prompts.length) {
      h += t.prompts.map(function (p, i) {
        return promptHtml(p, t.prompts.length > 1 ? "프롬프트 " + (i + 1) : "프롬프트");
      }).join("");
    }
    if (t.expected) {
      h += '<div class="expected"><h3 class="sub">이런 결과가 나오면 성공</h3><p>' + t.expected + "</p></div>";
    }
    if (t.example) {
      h += '<details class="example"><summary>결과 예시 보기</summary><pre>' + esc(t.example) +
        '</pre><p class="muted small">AI 답변은 매번 조금씩 달라요. 내용이 비슷하면 괜찮아요.</p></details>';
    }
    if (t.checks && t.checks.length) {
      h += '<div class="checks"><h3 class="sub">확인 포인트</h3><ul>' +
        t.checks.map(function (c) { return "<li>" + c + "</li>"; }).join("") + "</ul></div>";
    }
    if (t.alert) {
      h += '<div class="task-alert" role="note"><p class="task-alert-title">' + t.alert.title + "</p><p>" +
        t.alert.html + "</p></div>";
    }
    if (t.tip) h += '<p class="tip"><span class="term-label">팁</span> ' + t.tip + "</p>";

    h += '<label class="complete' + (countable ? "" : " is-disabled") + '"><input type="checkbox" data-task="' +
      esc(t.id) + '"' + (done ? " checked" : "") + (countable ? "" : " disabled") + "> " +
      (countable ? "이 실습을 완료했어요" : "준비 중인 실습이라 아직 체크할 수 없어요") + "</label>";

    return h + "</div></details>";
  }

  /* ---------- worksheet (STEP 06) ---------- */

  var WS_FIELDS_1 = [
    { key: "role", label: "내 직무 또는 역할", type: "input", ph: "예: 영업지원팀 매니저" },
    { key: "task", label: "AI로 해 볼 업무", type: "input", ph: "예: 매주 월요일 주간 업무 보고서 작성" },
    { key: "now", label: "지금은 어떻게 하고 있나요?", type: "textarea", ph: "예: 팀원들이 슬랙에 올린 내용을 모아서 보고서 양식에 옮겨 적어요." },
    { key: "ask", label: "AI에게 맡길 부분", type: "textarea", ph: "예: 모은 내용을 보고서 양식(완료/진행 중/이슈)에 맞게 정리하기" },
    { key: "format", label: "원하는 결과 형식", type: "input", ph: "예: 3줄 요약 + 항목별 글머리표" },
    { key: "rules", label: "지켜야 할 조건", type: "input", ph: "예: 숫자와 날짜는 바꾸지 말 것, 보고용 존댓말" }
  ];
  var WS_FIELDS_2 = [
    { key: "beforeMin", label: "AI 없이 할 때 걸리던 시간 (분)", type: "number", ph: "예: 60" },
    { key: "afterMin", label: "AI와 함께 걸린 시간 (분)", type: "number", ph: "예: 25" },
    { key: "good", label: "좋았던 점", type: "textarea", ph: "예: 양식 맞추는 시간이 크게 줄었어요." },
    { key: "bad", label: "아쉬웠던 점, 직접 고친 부분", type: "textarea", ph: "예: 숫자 하나가 틀려서 직접 고쳤어요." }
  ];

  function wsFieldHtml(f) {
    var id = "ws-" + f.key;
    var val = state.ws[f.key] || "";
    var input;
    if (f.type === "textarea") {
      input = '<textarea id="' + id + '" data-ws="' + f.key + '" rows="3" placeholder="' + esc(f.ph) + '">' +
        esc(val) + "</textarea>";
    } else {
      input = '<input id="' + id + '" data-ws="' + f.key + '" type="' + (f.type === "number" ? "number" : "text") +
        '"' + (f.type === "number" ? ' min="0" inputmode="numeric"' : "") + ' placeholder="' + esc(f.ph) +
        '" value="' + esc(val) + '">';
    }
    return '<div class="field"><label for="' + id + '">' + esc(f.label) + "</label>" + input + "</div>";
  }

  function wsPromptText() {
    var w = state.ws;
    function v(key, ph) { return (w[key] || "").trim() || "[" + ph + "]"; }
    var lines = [
      "내 업무 하나를 너와 함께 해보려고 해.",
      "",
      "■ 내 직무: " + v("role", "내 직무 또는 역할"),
      "■ 업무: " + v("task", "AI로 해 볼 업무"),
      "",
      "■ 지금 하는 방식",
      v("now", "지금 하는 방식"),
      "",
      "■ 부탁할 일",
      v("ask", "AI에게 맡길 부분"),
      "",
      "■ 결과 형식",
      v("format", "원하는 결과 형식"),
      "",
      "■ 지켜줄 것"
    ];
    if ((w.rules || "").trim()) lines.push("- " + w.rules.trim());
    lines.push("- 내가 준 자료에 없는 내용은 지어내지 말고 \"확인 필요\"라고 표시해줘.");
    lines.push("- 더 좋은 결과를 위해 필요한 정보가 있으면 먼저 질문해줘.");
    lines.push("");
    lines.push("자료는 아래에 붙여넣을게(또는 첨부할게).");
    return lines.join("\n");
  }

  function wsCompareText() {
    var b = parseFloat(state.ws.beforeMin), a = parseFloat(state.ws.afterMin);
    if (!(b > 0) || !(a >= 0) || state.ws.afterMin === "" || state.ws.afterMin == null) {
      return "두 시간을 모두 적으면 비교 결과가 여기에 나와요.";
    }
    if (a < b) {
      return b + "분 → " + a + "분, 약 " + Math.round(((b - a) / b) * 100) + "% 줄었어요.";
    }
    if (a === b) return "걸린 시간이 같았어요. 프롬프트를 저장해 두면 다음엔 더 빨라질 거예요.";
    return b + "분 → " + a + "분, 이번엔 더 걸렸어요. 처음엔 익숙해지는 시간이 필요해요. 프롬프트를 저장해 두면 다음엔 빨라져요.";
  }

  function wsReportText() {
    var w = state.ws;
    function v(key) { return (w[key] || "").trim() || "-"; }
    return [
      "[AI 업무 적용 기록]",
      "업무: " + v("task"),
      "AI에게 맡긴 부분: " + v("ask"),
      "걸린 시간: 기존 " + v("beforeMin") + "분 → AI 활용 " + v("afterMin") + "분",
      "좋았던 점: " + v("good"),
      "아쉬웠던 점: " + v("bad")
    ].join("\n");
  }

  function worksheetHtml() {
    return '<section class="worksheet" id="worksheet"><h2>내 업무 적용 워크시트</h2>' +
      '<p class="muted">입력한 내용은 이 브라우저에만 저장되고 어디에도 전송되지 않아요. ' +
      "그래도 고객 정보나 기밀은 적지 마세요.</p>" +
      "<h3>1. 업무 정하기</h3>" + WS_FIELDS_1.map(wsFieldHtml).join("") +
      '<div class="prompt"><div class="prompt-head"><span>만들어진 프롬프트</span>' +
      '<button type="button" class="btn btn-copy" data-copy-ws="prompt">만들어진 프롬프트 복사</button></div>' +
      '<pre class="prompt-text" id="ws-prompt">' + fmtPrompt(wsPromptText()) + "</pre></div>" +
      "<h3>2. 해 보고 나서</h3>" + '<div class="field-row">' + wsFieldHtml(WS_FIELDS_2[0]) +
      wsFieldHtml(WS_FIELDS_2[1]) + "</div>" +
      '<p class="compare-result" id="ws-compare" aria-live="polite">' + esc(wsCompareText()) + "</p>" +
      wsFieldHtml(WS_FIELDS_2[2]) + wsFieldHtml(WS_FIELDS_2[3]) +
      '<button type="button" class="btn btn-outline" data-copy-ws="report">기록 복사하기</button></section>';
  }

  function updateWorksheetOutputs() {
    var p = document.getElementById("ws-prompt");
    if (p) p.innerHTML = fmtPrompt(wsPromptText());
    var c = document.getElementById("ws-compare");
    if (c) c.textContent = wsCompareText();
  }

  /* ---------- nav & progress ---------- */

  function stepBadge(step) {
    if (step.draft) return '<span class="nav-meta">준비 중</span>';
    var st = stepStats(step);
    if (st.total && st.done === st.total) return '<span class="nav-meta is-done">완료</span>';
    return '<span class="nav-meta">' + st.done + "/" + st.total + "</span>";
  }

  function renderNav(activeNo) {
    nav.innerHTML = '<ul><li><a href="#/"' + (activeNo ? "" : ' aria-current="page"') +
      '><span class="nav-no">홈</span><span class="nav-title">처음 화면</span></a></li>' +
      C.steps.map(function (s) {
        return '<li><a href="' + stepHref(s) + '"' + (s.no === activeNo ? ' aria-current="page"' : "") +
          '><span class="nav-no">' + s.no + '</span><span class="nav-title">' + esc(s.title) + "</span>" +
          stepBadge(s) + "</a></li>";
      }).join("") + "</ul>";
    var cur = nav.querySelector('[aria-current="page"]');
    if (cur && window.matchMedia("(max-width: 899px)").matches) {
      nav.scrollLeft = cur.offsetLeft - 16;
    }
  }

  function updateProgressUI() {
    var o = overallStats();
    document.getElementById("progress-pct").textContent = o.pct + "%";
    document.getElementById("progress-count").textContent = "(" + o.done + "/" + o.total + ")";
    document.getElementById("progress-fill").style.width = o.pct + "%";
    var bar = document.getElementById("progress-bar");
    bar.setAttribute("aria-valuenow", String(o.pct));
    bar.setAttribute("aria-valuetext", "실습 " + o.total + "개 중 " + o.done + "개 완료");

    var active = nav.querySelector('[aria-current="page"] .nav-no');
    renderNav(active && active.textContent !== "홈" ? active.textContent : null);

    var sp = document.getElementById("step-progress");
    if (sp) {
      var step = stepByNo(sp.getAttribute("data-step"));
      var st = stepStats(step);
      sp.querySelector(".sp-count").textContent = st.done + "/" + st.total;
      sp.querySelector(".bar-fill").style.width = (st.total ? (st.done / st.total) * 100 : 0) + "%";
    }
  }

  /* ---------- pages ---------- */

  function renderHome() {
    var o = overallStats();
    var nt = nextTask();
    var cta;
    if (o.done === 0) {
      cta = '<a class="btn btn-primary btn-lg" href="' + stepHref(C.steps[0]) + '">STEP 01부터 시작하기</a>';
    } else if (nt) {
      cta = '<a class="btn btn-primary btn-lg" href="' + stepHref(nt.step, nt.task.id) + '">이어서 하기</a>' +
        '<p class="resume">다음 할 일: STEP ' + nt.step.no + " · " + taskLabel(nt.step, nt.index) + " " +
        esc(nt.task.title) + "</p>";
    } else {
      cta = '<p class="all-done">지금 열려 있는 실습을 모두 마쳤어요. 수고하셨어요! ' +
        "준비 중인 단계가 열리면 다시 안내할게요.</p>";
    }

    var totalMin = C.steps.reduce(function (a, s) { return a + s.minutes; }, 0);

    main.innerHTML =
      '<section class="hero"><p class="eyebrow">사내 AI 실습 가이드</p>' +
      '<h1 tabindex="-1">AI, 오늘 바로<br>내 업무에 써 봐요</h1>' +
      "<p>어려운 이론 대신 따라 하면서 배우는 실습 가이드예요. AI를 처음 써 봐도 괜찮아요. " +
      "이 사이트는 AI를 직접 실행하지 않아요. 여러분이 쓰는 AI 서비스에서 함께 실습해요.</p>" +
      '<div class="hero-cta">' + cta + "</div></section>" +

      '<section class="block"><h2>이렇게 진행해요</h2><ol class="howto">' +
      "<li><strong>복사</strong><span>실습 카드의 프롬프트를 복사 버튼으로 복사해요.</span></li>" +
      "<li><strong>붙여넣기</strong><span>내 AI 서비스(ChatGPT, Claude 등)에 붙여넣고 보내요.</span></li>" +
      "<li><strong>확인</strong><span>결과를 예시, 확인 포인트와 비교해요.</span></li>" +
      "<li><strong>완료 체크</strong><span>체크하면 진행률이 이 브라우저에 자동 저장돼요.</span></li></ol></section>" +

      '<section class="block"><h2>교육 과정 <span class="muted small">전체 약 ' + totalMin +
      '분 · 나눠서 해도 돼요</span></h2><ol class="step-cards">' +
      C.steps.map(function (s) {
        var st = stepStats(s);
        var status = s.draft ? '<span class="badge badge-draft">준비 중</span>'
          : st.done === st.total ? '<span class="badge badge-done">완료</span>'
          : st.done > 0 ? '<span class="badge badge-now">진행 중 ' + st.done + "/" + st.total + "</span>"
          : '<span class="muted small">실습 ' + st.total + "개</span>";
        return '<li><a class="step-card" href="' + stepHref(s) + '"><span class="step-card-no">STEP ' + s.no +
          '</span><strong class="step-card-title">' + esc(s.title) + '</strong><span class="step-card-sum">' +
          esc(s.summary) + '</span><span class="step-card-meta"><span class="muted small">약 ' + s.minutes +
          "분</span>" + status + "</span></a></li>";
      }).join("") + "</ol></section>" +

      '<section class="block"><h2>준비물</h2><ul>' +
      "<li>회사에서 사용하도록 안내받은 AI 서비스 계정 (ChatGPT, Claude 등)</li>" +
      "<li>PC 권장: 파일을 내려받아 AI에 첨부하는 실습이 있어요. 모바일에서는 읽기 위주로 볼 수 있어요.</li>" +
      "<li>같은 브라우저로 다시 접속하면 진행 상황이 이어져요.</li></ul></section>" +

      blockHtml(C.steps[0].blocks.filter(function (b) { return b.type === "callout"; })[0], C.steps[0], {}) +

      '<section class="block reset-block"><h2>진행 상황 관리</h2><p class="muted">진행 상황과 워크시트 내용은 ' +
      "이 브라우저에만 저장되고 서버로 전송되지 않아요. 다른 PC나 브라우저에서는 처음부터 보여요.</p>" +
      (storageOk ? "" : '<p class="confirm">이 브라우저에서는 진행 상황을 저장할 수 없어요(사생활 보호 모드 등). ' +
        "창을 닫으면 체크 내용이 사라져요.</p>") +
      '<button type="button" class="btn btn-outline btn-danger" id="reset-btn">진행 상황 초기화</button></section>';

    renderNav(null);
    document.title = "AI Workplace Guide";
  }

  function renderStep(step, focusId) {
    promptStore = [];
    var idx = C.steps.indexOf(step);
    var prev = C.steps[idx - 1], next = C.steps[idx + 1];
    var st = stepStats(step);

    var currentId = null;
    if (!step.draft) {
      var cur = nextTaskInStep(step);
      currentId = cur ? cur.task.id : null;
    } else {
      var first = tasksOf(step).filter(function (t) { return !t.locked; })[0];
      currentId = first ? first.id : null;
    }
    var ctx = { taskIndex: 0, currentId: currentId, focusId: focusId };

    var h = '<header class="step-head"><p class="eyebrow">STEP ' + step.no + " / " +
      C.steps[C.steps.length - 1].no + " · 약 " + step.minutes + "분</p>" +
      '<h1 tabindex="-1">' + esc(step.title) + "</h1>" + '<p class="summary">' + esc(step.summary) + "</p>";
    if (!step.draft) {
      h += '<div class="step-progress" id="step-progress" data-step="' + step.no + '"><span>이 단계 실습 ' +
        '<strong class="sp-count">' + st.done + "/" + st.total + "</strong> 완료</span>" +
        '<div class="bar"><div class="bar-fill" style="width:' + (st.total ? (st.done / st.total) * 100 : 0) +
        '%"></div></div></div>';
    }
    h += "</header>";

    if (step.draft) {
      h += '<aside class="callout callout-draft"><h2>준비 중인 단계예요</h2><p>' + esc(step.draft) +
        " 이 단계의 실습은 진행률에 포함되지 않아요.</p></aside>";
    }

    h += '<section class="goals"><h2>이 단계에서 배우는 것</h2><ul>' +
      step.goals.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>" +
      (step.prepare && step.prepare.length ? '<p class="prepare"><span class="term-label">준비물</span> ' +
        step.prepare.map(esc).join(", ") + "</p>" : "") + "</section>";

    h += step.blocks.map(function (b) { return blockHtml(b, step, ctx); }).join("");

    h += '<nav class="pager" aria-label="단계 이동">' +
      (prev ? '<a class="btn btn-outline" href="' + stepHref(prev) + '">← STEP ' + prev.no + " " + esc(prev.title) + "</a>"
        : '<a class="btn btn-outline" href="#/">← 처음 화면</a>') +
      (next ? '<a class="btn btn-primary" href="' + stepHref(next) + '">STEP ' + next.no + " " + esc(next.title) + " →</a>"
        : '<a class="btn btn-primary" href="#/">처음 화면으로 →</a>') + "</nav>";

    main.innerHTML = h;
    renderNav(step.no);
    document.title = "STEP " + step.no + " " + step.title + " · AI Workplace Guide";
  }

  function renderNotFound() {
    main.innerHTML = '<section class="block"><h1 tabindex="-1">페이지를 찾을 수 없어요</h1>' +
      '<p><a class="btn btn-primary" href="#/">처음 화면으로</a></p></section>';
    renderNav(null);
  }

  function route() {
    var parts = (location.hash || "#/").replace(/^#\/?/, "").split("/");
    var focusEl = null;
    if (parts[0] === "" ) {
      renderHome();
    } else if (parts[0] === "step" && stepByNo(parts[1])) {
      renderStep(stepByNo(parts[1]), parts[2] || null);
      if (parts[2]) focusEl = document.getElementById("task-" + parts[2]);
    } else {
      renderNotFound();
    }
    updateProgressUI();

    if (focusEl) {
      focusEl.scrollIntoView({ block: "start" });
      var s = focusEl.querySelector("summary");
      if (s) s.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
      var h1 = main.querySelector("h1");
      if (h1) h1.focus({ preventScroll: true });
    }
  }

  /* ---------- events ---------- */

  main.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;

    if (btn.getAttribute("role") === "tab") {
      selectTab(btn);
    } else if (btn.hasAttribute("data-copy")) {
      var text = promptStore[Number(btn.getAttribute("data-copy"))];
      copyText(text).then(function () {
        btn.textContent = "복사됨";
        btn.classList.add("is-copied");
        setTimeout(function () { btn.textContent = "복사"; btn.classList.remove("is-copied"); }, 1600);
        toast("프롬프트를 복사했어요. AI 입력창에 붙여넣으세요 (Ctrl+V).");
      }, function () {
        toast("복사하지 못했어요. 프롬프트를 직접 드래그해서 복사해 주세요.");
      });
    } else if (btn.hasAttribute("data-copy-ws")) {
      var kind = btn.getAttribute("data-copy-ws");
      copyText(kind === "report" ? wsReportText() : wsPromptText()).then(function () {
        toast(kind === "report" ? "기록을 복사했어요." : "프롬프트를 복사했어요. 대괄호 부분이 남아 있다면 채워서 보내세요.");
      }, function () { toast("복사하지 못했어요. 직접 드래그해서 복사해 주세요."); });
    } else if (btn.id === "reset-btn") {
      if (window.confirm("완료 체크와 워크시트 내용을 모두 지울까요? 되돌릴 수 없어요.")) {
        state = { v: 1, done: {}, ws: {}, tabs: {} };
        saveState();
        route();
        toast("진행 상황을 초기화했어요.");
      }
    }
  });

  main.addEventListener("keydown", function (e) {
    var tab = e.target.closest && e.target.closest('[role="tab"]');
    if (!tab || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    var tabs = Array.prototype.slice.call(tab.parentNode.querySelectorAll('[role="tab"]'));
    var next = tabs[(tabs.indexOf(tab) + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    selectTab(next);
    next.focus();
    e.preventDefault();
  });

  main.addEventListener("change", function (e) {
    var cb = e.target;
    if (!cb.matches || !cb.matches("input[data-task]")) return;
    var id = cb.getAttribute("data-task");
    var card = document.getElementById("task-" + id);
    if (cb.checked) {
      state.done[id] = Date.now();
    } else {
      delete state.done[id];
    }
    saveState();
    if (card) {
      card.classList.toggle("is-done", cb.checked);
      var badge = card.querySelector(".task-status");
      if (badge) badge.innerHTML = cb.checked ? '<span class="badge badge-done">완료</span>' : "";
    }
    updateProgressUI();

    if (cb.checked) {
      var step = stepByNo((location.hash.split("/")[2] || ""));
      var nt = step ? nextTaskInStep(step) : null;
      if (nt) {
        var nextCard = document.getElementById("task-" + nt.task.id);
        if (nextCard) {
          nextCard.open = true;
          var ns = nextCard.querySelector(".task-status");
          if (ns && !ns.innerHTML) ns.innerHTML = '<span class="badge badge-now">지금 할 차례</span>';
        }
        toast("잘했어요! 다음은 " + taskLabel(nt.step, nt.index) + " " + nt.task.title + "예요.");
      } else if (nextTask()) {
        toast("이 단계를 마쳤어요! 아래 버튼으로 다음 단계로 넘어가요.");
      } else {
        toast("열려 있는 실습을 모두 마쳤어요. 수고하셨어요!");
      }
    }
  });

  main.addEventListener("input", function (e) {
    var el = e.target;
    if (!el.hasAttribute || !el.hasAttribute("data-ws")) return;
    state.ws[el.getAttribute("data-ws")] = el.value.slice(0, 2000);
    saveSoon();
    updateWorksheetOutputs();
  });

  /* ---------- theme (default dark, saved separately from progress) ---------- */

  var THEME_KEY = "awg-theme";
  var themeBtn = document.getElementById("theme-toggle");
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function applyTheme(theme) {
    if (theme === "light") document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");
    var light = theme === "light";
    themeBtn.innerHTML = '<span aria-hidden="true">' + (light ? "☾" : "☀") + "</span> " + (light ? "다크" : "라이트");
    themeBtn.setAttribute("aria-label", light ? "어두운 화면으로 바꾸기" : "밝은 화면으로 바꾸기");
    themeBtn.title = themeBtn.getAttribute("aria-label");
    if (themeMeta) themeMeta.setAttribute("content", light ? "#ffffff" : "#0f141f");
  }

  themeBtn.addEventListener("click", function () {
    var next = currentTheme() === "light" ? "dark" : "light";
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage blocked: theme lasts for this page only */ }
  });
  applyTheme(currentTheme());

  window.addEventListener("hashchange", route);
  window.addEventListener("beforeunload", function () { clearTimeout(saveTimer); saveState(); });

  route();
})();
