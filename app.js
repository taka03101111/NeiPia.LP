(() => {
  "use strict";

  const SITE_CONFIG = Object.freeze({
    previewMode: true,
    inquiryUrl: "https://lin.ee/6kQiLaY"
  });
  const courseContainer = document.getElementById("course-list");
  const courseData = Array.isArray(window.NEIPIA_COURSES) ? window.NEIPIA_COURSES : [];
  const toneNames = new Set(["blue", "apricot", "mint", "lavender", "rose"]);

  function safeHttpsUrl(value) {
    if (typeof value !== "string" || value.trim() === "") return "";
    try {
      const parsed = new URL(value.trim());
      return parsed.protocol === "https:" ? parsed.href : "";
    } catch {
      return "";
    }
  }

  function safeCourseImagePath(value) {
    if (typeof value !== "string" || !value.startsWith("assets/courses/")) return "";
    if (value.includes("..") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) return "";
    return value;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function addCourseLabel(parent, label) {
    parent.append(element("span", "course-label", label));
  }

  function renderCourse(course) {
    if (!course || typeof course !== "object") return null;
    const card = element("article", "course-card");
    card.dataset.courseId = typeof course.id === "string" ? course.id : "";

    const tone = toneNames.has(course.tone) ? course.tone : "blue";
    const thumb = element("button", "course-thumb");
    thumb.type = "button";
    thumb.setAttribute("aria-label", `${course.title}の詳しい内容を見る`);
    thumb.setAttribute("aria-haspopup", "dialog");
    thumb.addEventListener("click", () => openCourseDetails(course, thumb));
    thumb.dataset.tone = tone;
    const imagePath = safeCourseImagePath(course.thumbnail);
    if (imagePath) {
      const image = document.createElement("img");
      image.src = imagePath;
      image.alt = typeof course.thumbnailAlt === "string" && course.thumbnailAlt.trim()
        ? course.thumbnailAlt.trim()
        : `${course.title}の講座サムネイル`;
      image.loading = "lazy";
      image.decoding = "async";
      thumb.append(image);
    } else {
      const placeholder = element("div", "thumb-placeholder");
      placeholder.dataset.tone = tone;
      const symbol = element("span", "thumb-symbol");
      symbol.setAttribute("aria-hidden", "true");
      placeholder.append(symbol, element("span", "thumb-status", "画像準備中"));
      thumb.append(placeholder);
    }
    if (SITE_CONFIG.previewMode && course.isSample === true) {
      thumb.append(element("span", "thumb-sample", "サンプル講座"));
    }
    card.append(thumb);

    const body = element("div", "course-body");
    const labels = element("div", "course-labels");
    if (Number.isInteger(course.sessions) && course.sessions >= 1 && course.sessions <= 4) {
      addCourseLabel(labels, `${course.sessions}回コース`);
    }
    if (course.minutesPerSession === 30) addCourseLabel(labels, "1回30分");
    else if (Number.isInteger(course.minutesPerSession) && course.minutesPerSession > 0) {
      addCourseLabel(labels, `1回${course.minutesPerSession}分`);
    }
    if (typeof course.audience === "string" && course.audience.trim()) {
      addCourseLabel(labels, `対象：${course.audience.trim()}`);
    }
    if (course.usesAimAt === true) addCourseLabel(labels, "aim@利用あり");
    else if (course.usesAimAt === false) addCourseLabel(labels, "aim@利用なし");
    body.append(labels);

    if (SITE_CONFIG.previewMode && course.isSample === true) {
      body.append(element("p", "course-sample-warning", "サンプル講座／公開前に要差し替え"));
    }
    body.append(element("h3", "", typeof course.title === "string" ? course.title : "講座名未設定"));
    body.append(element("p", "course-description", typeof course.description === "string" ? course.description : ""));

    const meta = element("ul", "course-meta");
    if (Number.isInteger(course.sessions) && course.sessions >= 1 && course.sessions <= 4) {
      const sessionsItem = element("li");
      sessionsItem.append(element("strong", "", "受講回数"), document.createTextNode(`${course.sessions}回`));
      meta.append(sessionsItem);
    }
    if (Number.isInteger(course.minutesPerSession) && course.minutesPerSession > 0) {
      const minutesItem = element("li");
      minutesItem.append(element("strong", "", "1回"), document.createTextNode(`${course.minutesPerSession}分`));
      meta.append(minutesItem);
    }
    if (meta.childElementCount) body.append(meta);

    const action = element("button", "button course-button", "詳しい内容を見る →");
    action.type = "button";
    action.dataset.courseId = course.id;
    action.setAttribute("aria-haspopup", "dialog");
    action.setAttribute("aria-label", course.title + "の詳しい内容を見る");
    action.addEventListener("click", () => openCourseDetails(course, action));
    body.append(action);
    card.append(body);
    return card;
  }


  function createBookingAction(course) {
    const reservationUrl = safeHttpsUrl(course.bookingUrl);
    const inquiryUrl = safeHttpsUrl(SITE_CONFIG.inquiryUrl);
    const action = document.createElement("a");
    action.className = "button course-button";
    action.dataset.courseId = typeof course.id === "string" ? course.id : "";
    action.target = "_blank";
    action.rel = "noopener noreferrer";
    if (course.available === false) {
      action.href = inquiryUrl || "mailto:info@neipiaed.com";
      action.textContent = "開講予定を問い合わせる";
    } else if (reservationUrl) {
      action.href = reservationUrl;
      action.textContent = "この講座を予約する";
    } else {
      action.href = inquiryUrl || "mailto:info@neipiaed.com";
      action.textContent = "講座について問い合わせる";
    }

    if (reservationUrl && course.available !== false) action.textContent = "この講座の申込み手続きへ";
    return action;
  }

  const courseDialog = document.getElementById("course-dialog");
  const dialogContent = document.getElementById("course-dialog-content");
  let returnFocus = null;
  let previousOverflow = "";

  function openCourseDetails(course, trigger) {
    if (!courseDialog || !dialogContent) return;
    returnFocus = trigger;
    dialogContent.replaceChildren();
    document.getElementById("course-dialog-title").textContent = course.title;
    if (course.subtitle) dialogContent.append(element("p", "detail-subtitle", course.subtitle));
    const path = safeCourseImagePath(course.thumbnail);
    if (path) {
      const image = document.createElement("img");
      image.className = "detail-image";
      image.src = path;
      image.alt = course.thumbnailAlt || course.title;
      dialogContent.append(image);
    }
    const facts = element("dl", "detail-facts");
    const entries = [["対象", course.audience], ["受講回数", course.sessions + "回"],
      ["受講時間", course.minutesPerSession ? "1回" + course.minutesPerSession + "分" : "原則30分／回（講座により異なります）"]];
    const prices = Array.from(document.querySelectorAll(".price-amount"));
    const price = prices[course.sessions - 1]?.textContent;
    if (price) entries.push(["基本料金（非会員）", price]);
    if (course.usesAimAt === true) entries.push(["aim@", "利用あり（非会員は利用料が別途必要）"]);
    else if (course.usesAimAt === false) entries.push(["aim@", "利用なし"]);
    else if (course.aimAtNote) entries.push(["aim@", course.aimAtNote]);
    entries.forEach(([label, value]) => {
      if (!value) return;
      const row = element("div");
      row.append(element("dt", "", label), element("dd", "", value));
      facts.append(row);
    });
    dialogContent.append(facts, element("h3", "", "この講座で取り組むこと"));
    (course.overview || [course.description]).forEach(text => dialogContent.append(element("p", "", text)));
    if (course.outcome) {
      const outcome = element("div", "detail-outcome");
      outcome.append(element("h3", "", "目指すゴール"), element("p", "", course.outcome));
      dialogContent.append(outcome);
    }
    if (Array.isArray(course.lessons) && course.lessons.length) {
      dialogContent.append(element("h3", "", "各回の流れ"));
      const list = element("ol", "lesson-list");
      course.lessons.forEach((lesson, index) => {
        const item = element("li");
        item.append(element("span", "lesson-number", "第" + (index + 1) + "回"), element("h4", "", lesson.title), element("p", "", lesson.description));
        if (lesson.facilitator) item.append(element("p", "lesson-facilitator", "担当予定：" + lesson.facilitator));
        if (Array.isArray(lesson.steps)) {
          const steps = element("ol", "lesson-steps");
          lesson.steps.forEach(step => steps.append(element("li", "", step)));
          item.append(steps);
        }
        list.append(item);
      });
      dialogContent.append(list);
    }
    if (course.participationNote) dialogContent.append(element("p", "detail-outcome", course.participationNote));
    const procedure = element("div", "detail-procedure");
    procedure.append(element("h3", "", "お申込み・お問い合わせ"));
    procedure.append(element("p", "", "会員は相談室の利用枠を充当できます。aim@の利用や追加料金など、詳しい条件は料金欄とお申込み時の案内をご確認ください。"));
    const booking = createBookingAction(course);
    procedure.append(booking);
    procedure.append(element("p", "detail-link-note", safeHttpsUrl(course.bookingUrl) && course.available !== false
      ? "外部の申込みページを別タブで開きます。"
      : "公式LINEを別タブで開きます。「" + course.title + "」についてのお問い合わせとお伝えください。"));
    dialogContent.append(procedure);
    previousOverflow = document.body.style.overflow;
    courseDialog.showModal();
    document.body.style.overflow = "hidden";
    courseDialog.scrollTop = 0;
  }

  if (courseDialog) {
    document.getElementById("course-dialog-close").addEventListener("click", () => courseDialog.close());
    courseDialog.addEventListener("close", () => {
      document.body.style.overflow = previousOverflow;
      returnFocus?.focus({preventScroll: true});
    });
    courseDialog.addEventListener("click", (event) => {
      const rect = courseDialog.getBoundingClientRect();
      if (event.target === courseDialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) courseDialog.close();
    });
  }

  function renderCourses() {
    if (!courseContainer) return;
    document.querySelectorAll("[data-preview-only]").forEach((node) => {
      node.hidden = !SITE_CONFIG.previewMode;
    });
    const visibleCourses = courseData.filter((course) => {
      if (!course || typeof course !== "object") return false;
      return SITE_CONFIG.previewMode || (course.isSample !== true && course.publishReady === true);
    });
    if (visibleCourses.length === 0) {
      const empty = element("div", "empty-courses");
      empty.append(element("p", "", "現在ご案内できる講座はありません。講座の最新情報はお問い合わせください。"));
      const contact = document.createElement("a");
      contact.className = "button";
      contact.href = safeHttpsUrl(SITE_CONFIG.inquiryUrl) || "mailto:info@neipiaed.com";
      contact.target = "_blank";
      contact.rel = "noopener noreferrer";
      contact.textContent = "お問い合わせ";
      empty.append(contact);
      courseContainer.append(empty);
      return;
    }
    visibleCourses.forEach((course) => {
      const card = renderCourse(course);
      if (card) courseContainer.append(card);
    });
  }

  function setupPricingTabs() {
    const tabList = document.querySelector('[role="tablist"]');
    if (!tabList) return;
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));

    function selectTab(selectedTab, moveFocus = false) {
      tabs.forEach((tab) => {
        const selected = tab === selectedTab;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(tab.getAttribute("aria-controls"));
        if (panel) panel.hidden = !selected;
      });
      if (moveFocus) selectedTab.focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectTab(tab));
      tab.addEventListener("keydown", (event) => {
        let nextIndex = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        selectTab(tabs[nextIndex], true);
      });
    });
  }

  renderCourses();
  setupPricingTabs();
})();
