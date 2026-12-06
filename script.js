"use strict";

/* =========================================================
   STUDYQUEST ⭐
   Complete JavaScript for index.html
   Saves progress locally in this browser.
   ========================================================= */

const STORAGE_KEY = 
   window.STUDYQUEST_STORAGE_KEY || "studyquest_neon_v1";

const DEFAULT_STATE = {
  profile: {
    name: "",
    grade: ""
  },
  stars: 0,  
shopOwned: [],
shopEquipped: {
  skin: "",
  dashboard: "",
  effect: ""
},

  focusMinutes: 0,
   focusSessionsCompleted: 0,
freezeProgress: 0,
streakFreezes: 0,
currentStreak: 0,
longestStreak: 0,
lastFocusDate: "",
unlockedTitles: [],
selectedTitle: "",
  notes: [],
  flashcards: [],
  mindmaps: [],
  papers: [],
  completedQuests: [],
  aiQuests: [],
aiQuestRewardedKeys: [],
  quizResults: {
    attempts: 0,
    correct: 0
  }
};

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return structuredClone(DEFAULT_STATE);
    }

    const parsed = JSON.parse(saved);

    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      profile: {
        ...DEFAULT_STATE.profile,
        ...(parsed.profile || {})
      },
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
      mindmaps: Array.isArray(parsed.mindmaps) ? parsed.mindmaps : [],
      papers: Array.isArray(parsed.papers) ? parsed.papers : [],
      completedQuests: Array.isArray(parsed.completedQuests)
        ? parsed.completedQuests
        : [],
       todoTasks: Array.isArray(parsed.todoTasks) ? parsed.todoTasks : [],
              aiQuests: Array.isArray(parsed.aiQuests) ? parsed.aiQuests : [],
todoRewardedKeys: Array.isArray(parsed.todoRewardedKeys) ? parsed.todoRewardedKeys : [],
       focusSessionsCompleted: Math.max(
  0,
  Number(parsed.focusSessionsCompleted) || 0
),

freezeProgress: Math.max(
  0,
  Number(parsed.freezeProgress) || 0
),

streakFreezes: Math.max(
  0,
  Number(parsed.streakFreezes) || 0
),

currentStreak: Math.max(
  0,
  Number(parsed.currentStreak) || 0
),

longestStreak: Math.max(
  0,
  Number(parsed.longestStreak) || 0
),

lastFocusDate:
  typeof parsed.lastFocusDate === "string"
    ? parsed.lastFocusDate
    : "",

unlockedTitles: Array.isArray(parsed.unlockedTitles)
  ? parsed.unlockedTitles
  : [],

selectedTitle:
  typeof parsed.selectedTitle === "string"
    ? parsed.selectedTitle
    : "",
       shopOwned: Array.isArray(parsed.shopOwned)
  ? parsed.shopOwned
  : [],

shopEquipped: {
  skin: "",
  cosmetic: "",
  theme: "",
  ...(parsed.shopEquipped || {})
},
      quizResults: {
        ...DEFAULT_STATE.quizResults,
        ...(parsed.quizResults || {})
      }
    };
  } catch (error) {
    console.error("Could not load saved StudyQuest progress:", error);
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Could not save StudyQuest progress:", error);
    showToast("Your browser could not save this change.");
  }
}

/* -------------------- HELPERS -------------------- */

function $(id) {
  return document.getElementById(id);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.style.opacity = "1";
  toast.style.transform = "translate(-50%,0)";

  clearTimeout(showToast.timeout);

  showToast.timeout = setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translate(-50%,20px)";
  }, 2600);
}

function makeId() {
  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8)
  );
}

function plural(number, singular, pluralForm = singular + "s") {
  return `${number} ${number === 1 ? singular : pluralForm}`;
}

function safeExternalURL(rawURL) {
  if (!rawURL) return "";

  try {
    const url = new URL(rawURL);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch (_) {
    return "";
  }

  return "";
}
function awardStars(amount, reason) {
  state.stars += amount;

  saveState();
  updateDashboard();
  renderQuests();
  renderShop();

  triggerAchievementEffect(amount);

  showToast(`⭐ +${amount} Stars! ${reason}`);
}

/* -------------------- NAVIGATION -------------------- */

function showPage(pageName) {
  const requestedPage = $("page-" + pageName);

  if (!requestedPage) return;

  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page === requestedPage);
  });

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageName
    );
  });

  if (pageName === "notes") renderNotes();
  if (pageName === "blurting") updateBlurtingLock();
  if (pageName === "quiz") updateQuizLock();
  if (pageName === "flashcards") renderFlashcards();
  if (pageName === "mindmaps") renderMindmaps();
  if (pageName === "papers") renderPapers();
  if (pageName === "quests") renderQuests();
  if (pageName === "shop") renderShop();
  if (pageName === "friends") loadFriendsPage();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

/* -------------------- PROFILE -------------------- */

function renderProfile() {
  const name = state.profile.name || "Learner";
  const grade = state.profile.grade || "Choose your grade";

  $("profileName").textContent = name;
  $("profileGrade").textContent = grade;
     $("profileTitle").textContent = state.selectedTitle
  ? ({
      "flow-spammer": "⚡ Flow Spammer",
      "david-goggins": "👑 God of Consistency",
      "deep-focus": "🧠 Deep Focus",
      "time-traveler": "⌛ Time Traveler",
      "note-master": "📚 Note Master",
      "flashcard-forge": "🃏 Flashcard Forge",
      "mind-map-architect": "🗺️ Mind Map Architect",
      "quiz-champion": "🏅 Quiz Champion",
      "paper-strategist": "📝 Paper Strategist",
      "task-tactician": "🎯 Task Tactician"
    }[state.selectedTitle] || "No title equipped")
  : "No title equipped";
  $("greeting").textContent = state.profile.name
    ? `Ready to learn, ${state.profile.name}?`
    : "Ready to learn?";

  $("studentName").value = state.profile.name;
  $("gradeSelect").value = state.profile.grade;
}
function renderTitles() {
  const titleSelect = $("titleSelect");
  const dashboardTitles = $("dashboardTitles");
  const profileTitle = $("profileTitle");

  const titles = [
  {
    id: "flow-spammer",
    name: "Flow Spammer",
    icon: "⚡",
    requirement: "Complete 3 focus sessions",
    unlocked: state.focusSessionsCompleted >= 3
  },
  {
    id: "david-goggins",
    name: "God of Consistency",
    icon: "👑",
    requirement: "Reach a 365-day streak",
    unlocked: state.currentStreak >= 365
  },
  {
    id: "deep-focus",
    name: "Deep Focus",
    icon: "🧠",
    requirement: "Complete 10 focus sessions",
    unlocked: state.focusSessionsCompleted >= 10
  },
  {
    id: "time-traveler",
    name: "Time Traveler",
    icon: "⌛",
    requirement: "Complete 600 focus minutes",
    unlocked: state.focusMinutes >= 600
  },
  {
    id: "note-master",
    name: "Note Master",
    icon: "📚",
    requirement: "Create 10 study materials",
    unlocked: state.notes.length >= 10
  },
  {
    id: "flashcard-forge",
    name: "Flashcard Forge",
    icon: "🃏",
    requirement: "Create 50 flashcards",
    unlocked: state.flashcards.length >= 50
  },
  {
    id: "mind-map-architect",
    name: "Mind Map Architect",
    icon: "🗺️",
    requirement: "Create 5 mind maps",
    unlocked: state.mindmaps.length >= 5
  },
  {
    id: "quiz-champion",
    name: "Quiz Champion",
    icon: "🏅",
    requirement: "Answer 50 quiz questions correctly",
    unlocked: state.quizResults.correct >= 50
  },
  {
    id: "paper-strategist",
    name: "Paper Strategist",
    icon: "📝",
    requirement: "Save 10 past papers",
    unlocked: state.papers.length >= 10
  },
  {
    id: "task-tactician",
    name: "Task Tactician",
    icon: "🎯",
    requirement: "Complete 25 to-do tasks",
    unlocked: (state.aiQuests || []).filter(quest => quest.completed).length >= 25
  }
];

  // Keep unlocked titles saved permanently.
  titles.forEach(title => {
    if (
      title.unlocked &&
      !state.unlockedTitles.includes(title.id)
    ) {
      state.unlockedTitles.push(title.id);
    }
  });

  // Only allow titles that have actually been unlocked.
  const unlockedTitles = titles.filter(title =>
    state.unlockedTitles.includes(title.id)
  );

  // Clear an equipped title if it isn't unlocked.
  if (
    state.selectedTitle &&
    !state.unlockedTitles.includes(state.selectedTitle)
  ) {
    state.selectedTitle = "";
  }

  titleSelect.innerHTML =
    '<option value="">No title equipped</option>' +
    unlockedTitles.map(title =>
      `<option value="${title.id}">${title.icon} ${title.name}</option>`
    ).join("");

  titleSelect.value = state.selectedTitle;

  const equipped = titles.find(
    title => title.id === state.selectedTitle
  );

  profileTitle.textContent = equipped
    ? `${equipped.icon} ${equipped.name}`
    : "No title equipped";

  dashboardTitles.innerHTML = titles.map(title => {
    const unlocked = state.unlockedTitles.includes(title.id);
    const equippedTitle = state.selectedTitle === title.id;

    return `
      <div class="quest">
        <div class="quest-icon">${title.icon}</div>
        <div class="quest-info">
          <strong>${title.name}</strong>
          <small>
            ${unlocked ? "Unlocked!" : title.requirement}
          </small>
        </div>
        <div>
          <span class="pill">
            ${equippedTitle ? "Equipped ✓" : unlocked ? "Unlocked" : "Locked 🔒"}
          </span>
        </div>
      </div>
    `;
  }).join("");

  saveState();
}
$("titleSelect").addEventListener("change", () => {
  const chosenTitle = $("titleSelect").value;

  if (
    chosenTitle &&
    !state.unlockedTitles.includes(chosenTitle)
  ) {
    showToast("🔒 Unlock this title first!");
    return;
  }

  state.selectedTitle = chosenTitle;

  saveState();
  renderTitles();

  showToast(
    chosenTitle
      ? "🏆 Title equipped!"
      : "Title unequipped."
  );
});

$("saveProfile").addEventListener("click", () => {
  const name = $("studentName").value.trim();
  const grade = $("gradeSelect").value;

  if (name.length > 32) {
    showToast("Please use a shorter nickname.");
    return;
  }

  state.profile.name = name;
  state.profile.grade = grade;

  saveState();
  renderProfile();

  showToast("Your study profile has been saved! 💜");
});
/* =========================================
   STUDYQUEST AI QUEST SYSTEM
========================================= */

const QUEST_REWARDS = 5;

function refreshQuestNoteOptions() {
  const selector = $("questNoteSelect");
  if (!selector) return;

  const previous = selector.value;

  const usableNotes = (state.notes || []).filter(note =>
    typeof note.text === "string" &&
    note.text.trim().length >= 30
  );

  selector.innerHTML = usableNotes.length
    ? usableNotes.map(note => `
        <option value="${escapeHTML(note.id)}">
          ${escapeHTML(note.title || "Untitled notes")}
        </option>
      `).join("")
    : '<option value="">Submit study notes first</option>';

  if (usableNotes.some(note => note.id === previous)) {
    selector.value = previous;
  }

  const status = $("questGenerationStatus");

  if (status && !usableNotes.length) {
    status.textContent =
      "📚 Submit study notes with enough text to generate quests.";
  } else if (status && !status.dataset.generating) {
    status.textContent =
      `${usableNotes.length} study material item(s) ready for quest generation.`;
  }
}

async function generateAIQuests() {
  const button = $("generateAIQuests");
  const selector = $("questNoteSelect");
  const status = $("questGenerationStatus");

  if (!button || button.disabled) return;

  const note = state.notes.find(item =>
    item.id === selector?.value
  );

  if (!note || !note.text || note.text.trim().length < 30) {
    showToast("Please select submitted study notes first.");
    return;
  }

  button.disabled = true;
  button.textContent = "✨ Creating your quests...";

  if (status) {
    status.dataset.generating = "yes";
    status.textContent =
      "StudyQuest AI is studying your material and designing five quests...";
  }

  try {
    const response = await fetch(
      STUDYQUEST_AI_API + "/generate-quests",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: note.title,
          notes: note.text.slice(0, 28000)
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Could not generate quests."
      );
    }

    if (!Array.isArray(data.quests) || data.quests.length !== 5) {
      throw new Error("AI returned an incomplete quest list.");
    }

    // Keep completed quests. Replace only unfinished quests
    // previously generated from this same study material.
    state.aiQuests = (state.aiQuests || []).filter(quest =>
      quest.noteId !== note.id || quest.completed
    );

    const allowedTypes = [
      "quiz",
      "blurting",
      "mindmap",
      "past_papers",
      "focus"
    ];

    data.quests.forEach(item => {
      const activityType = allowedTypes.includes(item.activityType)
        ? item.activityType
        : "quiz";

      state.aiQuests.push({
        id: makeId(),
        noteId: note.id,
        noteTitle: note.title,
        title: String(item.title || "Study Quest").slice(0, 100),
        description: String(item.description || "").slice(0, 300),
        activityType,
        completed: false,
        rewardClaimed: false,
        createdAt: new Date().toISOString()
      });
    });

    saveState();
    renderQuests();
    updateDashboard();

    if (status) {
      status.textContent =
        `🎉 Five new quests generated from "${note.title}"!`;
    }

    showToast("⚔️ Your five AI quests are ready!");

  } catch (error) {
    console.error("AI Quest generation error:", error);

    if (status) {
      status.textContent =
        "❌ " + (error.message || "Quest generation failed.");
    }

    showToast(error.message || "Could not generate quests.");

  } finally {
    button.disabled = false;
    button.textContent = "✨ Generate AI Quests";

    if (status) {
      delete status.dataset.generating;
    }

    refreshQuestNoteOptions();
  }
}

if ($("generateAIQuests")) {
  $("generateAIQuests").addEventListener(
    "click",
    generateAIQuests
  );
}

function getQuestActivityName(type) {
  const names = {
    quiz: "Quiz Arena",
    blurting: "Blurting Arena",
    mindmap: "AI Mind Maps",
    past_papers: "Past Papers",
    focus: "Focus Timer"
  };

  return names[type] || "Study Activity";
}

function openQuestActivity(type) {
  const pages = {
    quiz: "quiz",
    blurting: "blurting",
    mindmap: "mindmaps",
    past_papers: "papers",
    focus: "timer"
  };

  const page = pages[type];

  if (page) {
    showPage(page);
  }
}

function renderQuests() {
  const list = $("allQuests");
  const preview = $("dashboardQuests");
  const balance = $("questStarBalance");
  const count = $("questCount");

  const quests = Array.isArray(state.aiQuests)
    ? state.aiQuests
    : [];

  const active = quests.filter(quest => !quest.completed);
  const completed = quests.filter(quest => quest.completed);

  if (count) {
    count.textContent = `${active.length} active`;
  }

  if (list) {
    if (!quests.length) {
      list.innerHTML = `
        <div class="empty">
          <div class="big">⚔️</div>
          Generate your first AI quests using your study notes.
        </div>
      `;
    } else {
      list.innerHTML = `
        ${active.length ? `
          <h3 class="muted smalltext">ACTIVE QUESTS</h3>
          ${active.map(quest => `
            <div class="quest" style="align-items:flex-start">
              <div class="quest-icon">⚔️</div>
              <div class="quest-info">
                <strong>${escapeHTML(quest.title)}</strong>
                <small>${escapeHTML(quest.description)}</small>
                <small>
                  📚 ${escapeHTML(quest.noteTitle || "Study material")}
                </small>
                <small>
                  🎯 ${escapeHTML(getQuestActivityName(quest.activityType))}
                </small>
              </div>
              <div style="text-align:right">
                <span class="reward">⭐ ${QUEST_REWARDS}</span>
                <br>
                <button
                  class="btn secondary small"
                  type="button"
                  data-quest-go="${escapeHTML(quest.id)}"
                >Open</button>
              </div>
            </div>
          `).join("")}
        ` : ""}

        ${completed.length ? `
          <h3 class="muted smalltext" style="margin-top:20px">
            COMPLETED QUESTS
          </h3>
          ${completed.map(quest => `
            <div class="quest" style="opacity:.7">
              <div class="quest-icon">✅</div>
              <div class="quest-info">
                <strong>${escapeHTML(quest.title)}</strong>
                <small>Completed · ${escapeHTML(quest.noteTitle || "Study material")}</small>
              </div>
              <span class="reward">✓ Rewarded</span>
            </div>
          `).join("")}
        ` : ""}
      `;
    }
  }

  if (preview) {
    preview.innerHTML = quests.length
      ? quests.slice(-3).reverse().map(quest => `
          <div class="quest">
            <div class="quest-icon">
              ${quest.completed ? "✅" : "⚔️"}
            </div>
            <div class="quest-info">
              <strong>${escapeHTML(quest.title)}</strong>
              <small>
                ${quest.completed ? "Completed" : "Ready for your next step"}
              </small>
            </div>
            <span class="reward">
              ${quest.completed ? "✓" : "⭐ 5"}
            </span>
          </div>
        `).join("")
      : '<div class="empty">Generate your first AI quest!</div>';
  }

  if (balance) {
    balance.textContent = `${state.stars} ⭐`;
  }

  if (list && !list.dataset.questBound) {
    list.dataset.questBound = "yes";

    list.addEventListener("click", event => {
      const button = event.target.closest("[data-quest-go]");
      if (!button) return;

      const quest = state.aiQuests.find(item =>
        item.id === button.dataset.questGo
      );

      if (quest && !quest.completed) {
        openQuestActivity(quest.activityType);
      }
    });
  }

  refreshQuestNoteOptions();
}

// One successfully completed StudyQuest activity completes
// one matching quest. A quest can only award Stars once.
function completeMatchingQuests(activityType) {
  const quest = (state.aiQuests || []).find(item =>
    item.activityType === activityType &&
    !item.completed &&
    !item.rewardClaimed
  );

  if (!quest) return;

  quest.completed = true;
  quest.rewardClaimed = true;
  quest.completedAt = new Date().toISOString();

  saveState();

  awardStars(
    QUEST_REWARDS,
    `AI Quest completed: ${quest.title}`
  );

  showToast("⚔️ Quest completed! +5 Stars!");
}

function checkQuestProgress() {
  refreshQuestNoteOptions();
  renderQuests();
}

/* =========================================
   END STUDYQUEST AI QUEST SYSTEM
========================================= */
/* -------------------- DASHBOARD -------------------- */

function updateDashboard() {
  $("starBalance").textContent = state.stars;
  $("questsDone").textContent =
  (state.aiQuests || []).filter(quest => quest.completed).length;
  $("focusMinutes").textContent = state.focusMinutes;
  $("notesCount").textContent = state.notes.length;
  $("currentStreak").textContent = state.currentStreak;
  $("longestStreak").textContent = state.longestStreak;
  $("streakFreezes").textContent = state.streakFreezes;
  $("focusSessionsCompleted").textContent = state.focusSessionsCompleted;

  renderProfile();
  renderQuests();
  renderTitles();
}
function refreshEverything() {
  renderProfile();
  updateDashboard();
  renderNotes();
  updateQuizLock();
  updateBlurtingLock();
  renderFlashcards();
  renderMindmaps();
  renderPapers();
  renderQuests();
}

/* -------------------- STUDY NOTES -------------------- */

const MAX_PDF_SIZE = 25 * 1024 * 1024;
const MAX_VIDEO_SIZE = 40 * 1024 * 1024;
const MAX_STUDY_TEXT = 28000;

async function processStudyMaterial(
  sourceType,
  title,
  file,
  videoUrl
) {
  const formData = new FormData();

  formData.append("sourceType", sourceType);
  formData.append("title", title);

  if (file) {
    formData.append("file", file);
  }

  if (videoUrl) {
    formData.append("videoUrl", videoUrl);
  }

  const response = await fetch(
    STUDYQUEST_AI_API + "/process-material",
    {
      method: "POST",
      body: formData
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Could not process the material."
    );
  }

  if (!data.text || !data.text.trim()) {
    throw new Error("No study text was extracted.");
  }

  return data.text;
}

function updateStudyMaterialStatus(message) {
  const status = $("fileStatus");

  if (status) {
    status.textContent = message;
  }
}

$("pdfFile").addEventListener("change", () => {
  const file = $("pdfFile").files[0];

  if (!file) return;

  if (
    file.type !== "application/pdf" &&
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    $("pdfFile").value = "";
    showToast("Please select a PDF file.");
    return;
  }

  if (file.size > MAX_PDF_SIZE) {
    $("pdfFile").value = "";
    showToast("PDF limit is 25 MB.");
    return;
  }

  updateStudyMaterialStatus(
    "📄 PDF selected: " + file.name
  );
});

$("videoFile").addEventListener("change", () => {
  const file = $("videoFile").files[0];

  if (!file) return;

  if (!file.type.startsWith("video/")) {
    $("videoFile").value = "";
    showToast("Please select a video file.");
    return;
  }

  if (file.size > MAX_VIDEO_SIZE) {
    $("videoFile").value = "";
    showToast("Video limit is 40 MB.");
    return;
  }

  updateStudyMaterialStatus(
    "🎥 Video selected: " + file.name
  );
});

$("videoUrl").addEventListener("input", () => {
  if ($("videoUrl").value.trim()) {
    updateStudyMaterialStatus(
      "🔗 Video link added. It will be processed when submitted."
    );
  }
});

$("submitNotes").addEventListener("click", async () => {
  const button = $("submitNotes");

  if (button.disabled) return;

  const title = $("noteTitle").value.trim();
  const pastedText = $("noteText").value.trim();

  const pdf = $("pdfFile").files[0];
  const video = $("videoFile").files[0];
  const videoUrl = $("videoUrl").value.trim();

  if (!title) {
    showToast("Give your material a title first.");
    $("noteTitle").focus();
    return;
  }

  const externalSources = [
    pdf,
    video,
    videoUrl
  ].filter(Boolean).length;

  if (externalSources > 1) {
    showToast(
      "Choose only one PDF, video file or video link at a time."
    );
    return;
  }

  if (!pastedText && externalSources === 0) {
    showToast("Add some study material first.");
    return;
  }

  if (pastedText.length > 20000) {
    showToast("Your pasted notes are too long.");
    return;
  }

  let extractedText = "";
  let sourceType = "Pasted text";
  let sourceName = "";
  let savedVideoUrl = "";

  button.disabled = true;
  button.textContent = "⏳ Processing material...";

  updateStudyMaterialStatus(
    "StudyQuest AI is processing your material. Please wait..."
  );

  try {
    if (pdf) {
      sourceType = "PDF";
      sourceName = pdf.name;

      extractedText = await processStudyMaterial(
        "pdf",
        title,
        pdf,
        ""
      );

    } else if (video) {
      sourceType = "Video upload";
      sourceName = video.name;

      extractedText = await processStudyMaterial(
        "video",
        title,
        video,
        ""
      );

    } else if (videoUrl) {
      sourceType = "YouTube video";
      savedVideoUrl = videoUrl;

      extractedText = await processStudyMaterial(
        "video-url",
        title,
        null,
        videoUrl
      );
    }

    const finalText = [
      extractedText,
      pastedText
        ? "ADDITIONAL STUDENT NOTES:\n" + pastedText
        : ""
    ]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, MAX_STUDY_TEXT);

    if (!finalText.trim()) {
      throw new Error("No usable study text was created.");
    }

    const note = {
      id: makeId(),
      title,
      text: finalText,
      sourceType,
      fileName: sourceName,
      sourceUrl: savedVideoUrl,
      createdAt: new Date().toISOString()
    };

    state.notes.unshift(note);

    saveState();

    $("noteTitle").value = "";
    $("noteText").value = "";
    $("pdfFile").value = "";
    $("videoFile").value = "";
    $("videoUrl").value = "";

    renderNotes();
    updateQuizLock();
    updateBlurtingLock();
    updateDashboard();
    checkQuestProgress();

    updateStudyMaterialStatus(
      "✅ Your material has been processed and saved!"
    );

    showToast("Study material submitted successfully! ⭐");

  } catch (error) {
    console.error("Study material error:", error);

    updateStudyMaterialStatus(
      "❌ " + (error.message || "Processing failed.")
    );

    showToast(
      error.message || "Could not process your material."
    );

  } finally {
    button.disabled = false;
    button.textContent = "🚀 Process and submit material ⭐";
  }
});

function renderNotes() {
  const container = $("notesList");
  const pill = $("notePill");

  if (!container) return;

  if (pill) {
    pill.textContent = plural(
      state.notes.length,
      "note"
    );
  }

  if (typeof refreshAIMaterialOptions === "function") {
    refreshAIMaterialOptions();
  }

  if (state.notes.length === 0) {
    container.innerHTML = `
      <div class="empty">
        <div class="big">📝</div>
        Your submitted study material will appear here.
      </div>
    `;
    return;
  }

  container.innerHTML = state.notes.map(note => `
    <div class="list-item">

      <div style="min-width:0;flex:1">
        <strong>${escapeHTML(note.title)}</strong>

        <div class="muted smalltext">
          ${note.text
            ? "✅ Text available for study activities"
            : "⚠️ No usable study text"}
        </div>

        <div class="muted smalltext">
          ${escapeHTML(note.sourceType || "Study material")}
        </div>

        ${
          note.fileName
            ? `<div class="muted smalltext">📄 ${escapeHTML(note.fileName)}</div>`
            : ""
        }

      </div>

      <div class="row" style="align-items:center">

        ${
          note.text
            ? `<button class="btn secondary small"
                 data-quiz-note="${escapeHTML(note.id)}">
                 Practise
               </button>`
            : ""
        }

        <button
          class="btn ghost small"
          data-delete-note="${escapeHTML(note.id)}"
        >
          Delete
        </button>

      </div>

    </div>
  `).join("");

  container.querySelectorAll("[data-delete-note]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.deleteNote;

      if (!confirm("Delete these submitted notes?")) return;

      state.notes = state.notes.filter(
        note => note.id !== id
      );

      saveState();
      renderNotes();
      updateQuizLock();
      updateBlurtingLock();
      updateDashboard();

      showToast("Study material deleted.");
    });
  });

  container.querySelectorAll("[data-quiz-note]").forEach(button => {
    button.addEventListener("click", () => {
      showPage("quiz");

      $("quizNoteSelect").value =
        button.dataset.quizNote;

      $("quizTitle").textContent = "Your notes quiz";
      $("quizArea").innerHTML = "";
    });
  });
}


/* -------------------- BLURTING ARENA -------------------- */

let currentBlurtNoteId = "";
let blurtingDrafts = {};

try {
  blurtingDrafts = JSON.parse(
    localStorage.getItem("studyquest_blurting_drafts_v1") || "{}"
  );

  if (
    !blurtingDrafts ||
    typeof blurtingDrafts !== "object" ||
    Array.isArray(blurtingDrafts)
  ) {
    blurtingDrafts = {};
  }
} catch (error) {
  blurtingDrafts = {};
}

function saveBlurtingDrafts() {
  try {
    localStorage.setItem(
      "studyquest_blurting_drafts_v1",
      JSON.stringify(blurtingDrafts)
    );
  } catch (error) {
    showToast("Could not save your blurt draft.");
  }
}

function updateBlurtingLock() {
  const locked = $("blurtingLocked");
  const ready = $("blurtingReady");
  const status = $("blurtingStatus");
  const selector = $("blurtingNoteSelect");

  if (!locked || !ready || !status || !selector) return;

  // Notes with actual text can be used as answer guides.
  const usableNotes = state.notes.filter(
    note => typeof note.text === "string" && note.text.trim().length > 0
  );

  const hasUsableNotes = usableNotes.length > 0;

  locked.hidden = hasUsableNotes;
  ready.hidden = !hasUsableNotes;

  status.textContent = hasUsableNotes ? "🔓 Unlocked" : "🔒 Locked";

  if (!hasUsableNotes) {
    selector.innerHTML = "";
    currentBlurtNoteId = "";
    return;
  }

  const previousId = selector.value || currentBlurtNoteId;

  selector.innerHTML = usableNotes.map(note => `
    <option value="${escapeHTML(note.id)}">
      ${escapeHTML(note.title)}
    </option>
  `).join("");

  if (usableNotes.some(note => note.id === previousId)) {
    selector.value = previousId;
  } else {
    selector.value = usableNotes[0].id;
  }

  currentBlurtNoteId = selector.value;
  loadBlurtingDraft();
}

function loadBlurtingDraft() {
  const selector = $("blurtingNoteSelect");
  const answer = $("blurtingAnswer");
  const results = $("blurtingResults");
  const message = $("blurtingMessage");

  if (!selector || !answer) return;

  currentBlurtNoteId = selector.value;

  answer.value = blurtingDrafts[currentBlurtNoteId] || "";

  if (results) results.hidden = true;
  if (message) message.hidden = true;
}

function saveCurrentBlurtDraft() {
  const selector = $("blurtingNoteSelect");
  const answer = $("blurtingAnswer");

  if (!selector || !answer || !selector.value) return;

  blurtingDrafts[selector.value] = answer.value;
  saveBlurtingDrafts();
}

function tokenizeBlurt(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .filter(word => word.length > 2);
}

function compareBlurtToNotes(sourceText, blurtText) {
  const sourceWords = new Set(tokenizeBlurt(sourceText));
  const blurtWords = new Set(tokenizeBlurt(blurtText));

  const stopWords = new Set([
    "the", "and", "for", "are", "was", "were", "with", "that",
    "this", "from", "into", "their", "there", "they", "them",
    "then", "than", "have", "has", "had", "not", "but", "can",
    "could", "would", "should", "will", "its", "about", "which",
    "when", "where", "what", "who", "how", "why", "all", "any",
    "you", "your", "our", "out", "use", "used", "using", "also",
    "such", "each", "more", "most", "some", "many", "much",
    "been", "being", "because", "through", "these", "those"
  ]);

  const missing = [...sourceWords]
    .filter(word => !stopWords.has(word) && !blurtWords.has(word))
    .sort((a, b) => a.localeCompare(b));

  const covered = [...sourceWords]
    .filter(word => !stopWords.has(word) && blurtWords.has(word));

  return {
    missing,
    covered,
    sourceCount: [...sourceWords].filter(word => !stopWords.has(word)).length
  };
}

function renderBlurtResults(note, blurtText) {
  const results = $("blurtingResults");
  const guide = $("blurtingGuide");
  const summary = $("blurtingSummary");

  if (!results || !guide || !summary) return;

  const comparison = compareBlurtToNotes(note.text, blurtText);

  const sourceWords = new Set(tokenizeBlurt(note.text));
  const stopWords = new Set([
    "the", "and", "for", "are", "was", "were", "with", "that",
    "this", "from", "into", "their", "there", "they", "them",
    "then", "than", "have", "has", "had", "not", "but", "can",
    "could", "would", "should", "will", "its", "about", "which",
    "when", "where", "what", "who", "how", "why", "all", "any",
    "you", "your", "our", "out", "use", "used", "using", "also",
    "such", "each", "more", "most", "some", "many", "much",
    "been", "being", "because", "through", "these", "those"
  ]);

  const highlightedSource = note.text
    .split(/(\s+)/)
    .map(part => {
      const word = part.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

      if (word && sourceWords.has(word) &&
          !stopWords.has(word) &&
          !tokenizeBlurt(blurtText).includes(word)) {
        return `<span style="color:#ff647c;font-weight:700">${escapeHTML(part)}</span>`;
      }

      return escapeHTML(part);
    })
    .join("");

  guide.innerHTML = `
    <h4>📚 Your submitted notes: ${escapeHTML(note.title)}</h4>
    <div class="panel" style="white-space:pre-wrap;line-height:1.8">
      ${highlightedSource}
    </div>
    <h4>🔴 Concepts or words to revisit</h4>
    ${
      comparison.missing.length
        ? `<p>${comparison.missing.map(word =>
            `<span style="display:inline-block;color:#ff647c;border:1px solid #ff647c;border-radius:8px;padding:4px 8px;margin:3px">${escapeHTML(word)}</span>`
          ).join("")}</p>`
        : "<p>Great! No missing keywords were detected.</p>"
    }
  `;

  const percentage = comparison.sourceCount
    ? Math.round(comparison.covered.length / comparison.sourceCount * 100)
    : 0;

  summary.textContent =
    `Keyword coverage: ${percentage}%. ` +
    `${comparison.missing.length} source keywords were not detected. ` +
    "This is a basic word comparison, not a full understanding score. " +
    "Different wording and synonyms may not be recognised.";

  results.hidden = false;
}

if ($("blurtingNoteSelect")) {
  $("blurtingNoteSelect").addEventListener("change", () => {
    loadBlurtingDraft();
  });
}

if ($("saveBlurtDraft")) {
  $("saveBlurtDraft").addEventListener("click", () => {
    saveCurrentBlurtDraft();
    showToast("Blurt draft saved! 💾");
  });
}

if ($("clearBlurt")) {
  $("clearBlurt").addEventListener("click", () => {
    if (!confirm("Clear your blurt for this chapter?")) return;

    const selector = $("blurtingNoteSelect");
    const answer = $("blurtingAnswer");

    if (selector && answer) {
      answer.value = "";
      blurtingDrafts[selector.value] = "";
      saveBlurtingDrafts();
    }

    if ($("blurtingResults")) $("blurtingResults").hidden = true;
    if ($("blurtingMessage")) $("blurtingMessage").hidden = true;

    showToast("Blurt page cleared.");
  });
}

if ($("checkBlurt")) {
  $("checkBlurt").addEventListener("click", () => {
    const selector = $("blurtingNoteSelect");
    const answer = $("blurtingAnswer");

    if (!selector || !answer) return;

    const note = state.notes.find(item => item.id === selector.value);
    const blurtText = answer.value.trim();

    if (!note) {
      showToast("Please select a study note first.");
      return;
    }

    if (!blurtText) {
      showToast("Write what you remember before revealing the guide.");
      answer.focus();
      return;
    }

    saveCurrentBlurtDraft();
    renderBlurtResults(note, blurtText);
     recordDailyStreak();
saveState();
updateDashboard();
     completeMatchingQuests("blurting");

    if (!Array.isArray(state.completedBlurtingNotes)) {
      state.completedBlurtingNotes = [];
    }

    if (!state.completedBlurtingNotes.includes(note.id)) {
  state.completedBlurtingNotes.push(note.id);
  saveState();

  completeMatchingQuests("blurting");
  awardStars(10, "Blurting challenge completed!");
}
  });
}
if ($("tryBlurtAgain")) {
  $("tryBlurtAgain").addEventListener("click", () => {
    if ($("blurtingResults")) $("blurtingResults").hidden = true;
    if ($("blurtingMessage")) $("blurtingMessage").hidden = true;

    $("blurtingAnswer").focus();
  });
}

/* -------------------- END BLURTING ARENA -------------------- */


/* -------------------- AI QUIZ ARENA -------------------- */

let activeQuiz = null;

function updateQuizLock() {
  const hasNotes = state.notes.length > 0;

  $("quizLocked").hidden = hasNotes;
  $("quizReady").hidden = !hasNotes;

  const selector = $("quizNoteSelect");
  if (!selector) return;

  const previousValue = selector.value;

  selector.innerHTML = state.notes.map(note => `
    <option value="${escapeHTML(note.id)}">
      ${escapeHTML(note.title || "Untitled notes")}
      ${note.text ? "" : " (no text available)"}
    </option>
  `).join("");

  if (state.notes.some(note => note.id === previousValue)) {
    selector.value = previousValue;
  }

  updateQuizSourceFields();
}

function updateQuizSourceFields() {
  const source = $("quizSourceType")?.value || "notes";
  const noteField = $("quizNoteField");
  const topicField = $("quizTopicField");

  if (noteField) noteField.hidden = source !== "notes";
  if (topicField) topicField.hidden = source !== "general";

  const title = $("quizTitle");
  if (title) {
    title.textContent = source === "general"
      ? "General Knowledge Quiz"
      : "AI Notes Quiz";
  }
}

if ($("quizSourceType")) {
  $("quizSourceType").addEventListener(
    "change",
    updateQuizSourceFields
  );
}

async function generateAIQuiz() {
  const button = $("startQuiz");
  const area = $("quizArea");
  const sourceType = $("quizSourceType").value;
  const count = Number($("quizQuestionCount").value) || 5;
  const difficulty = $("quizDifficulty").value;
  const format = $("quizFormat").value;

  let notes = "";
  let topic = "";

  if (sourceType === "notes") {
    const note = state.notes.find(
      item => item.id === $("quizNoteSelect").value
    );

    if (!note || !note.text || note.text.trim().length < 20) {
      showToast("Choose submitted notes containing enough text.");
      return;
    }

    notes = note.text.slice(0, 28000);
    topic = note.title || "Study notes";
  } else {
    topic = $("quizTopic").value.trim();

    if (!topic) {
      showToast("Enter a topic for your general knowledge quiz.");
      $("quizTopic").focus();
      return;
    }
  }

  button.disabled = true;
  button.textContent = "✨ Generating AI questions...";
  area.innerHTML = `
    <div class="notice">
      StudyQuest AI is creating your questions. Please wait...
    </div>
  `;

  try {
    const response = await fetch(
      STUDYQUEST_AI_API + "/generate-quiz",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          sourceType,
          notes,
          topic,
          count,
          difficulty,
          format
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Quiz generation failed.");
    }

    if (!Array.isArray(data.questions) || !data.questions.length) {
      throw new Error("The AI did not return any questions.");
    }

    const questions = data.questions.map(question => ({
      type: String(question.type || "mcq").toLowerCase(),
      question: String(question.question || ""),
      options: Array.isArray(question.options)
        ? question.options.map(String)
        : [],
      answer: Array.isArray(question.answer)
        ? question.answer.map(String)
        : [String(question.answer || "")],
      explanation: String(question.explanation || ""),
      topic: String(question.topic || topic)
    })).filter(question =>
      question.question &&
      question.options.length >= 2 &&
      question.answer.length > 0
    );

    if (!questions.length) {
      throw new Error("The AI returned invalid questions. Try again.");
    }

    activeQuiz = {
      questions,
      index: 0,
      correct: 0,
      selected: [],
      answered: false,
      sourceTitle: topic
    };

    $("quizTitle").textContent = topic;
    renderQuizQuestion();

  } catch (error) {
    area.innerHTML = `
      <div class="notice warn">
        ${escapeHTML(error.message || "Something went wrong.")}
      </div>
    `;

    showToast("Could not generate your AI quiz.");

  } finally {
    button.disabled = false;
    button.textContent = "✨ Generate AI Quiz";
  }
}

if ($("startQuiz")) {
  $("startQuiz").addEventListener("click", generateAIQuiz);
}

function renderQuizQuestion() {
  const area = $("quizArea");

  if (!activeQuiz) {
    area.innerHTML = "";
    return;
  }

  if (activeQuiz.index >= activeQuiz.questions.length) {
    finishQuiz();
    return;
  }

  const question = activeQuiz.questions[activeQuiz.index];
  const number = activeQuiz.index + 1;
  const total = activeQuiz.questions.length;

  activeQuiz.selected = [];
  activeQuiz.answered = false;

  const multi = question.type === "multi";
  const typeLabel = multi
    ? "MULTIPLE SELECT"
    : question.type === "truefalse"
      ? "TRUE OR FALSE"
      : "MULTIPLE CHOICE";

  area.innerHTML = `
    <div class="notice">
      Question ${number} of ${total}
      · Correct: ${activeQuiz.correct}
    </div>

    <div class="pill">${typeLabel}</div>

    <h3 style="line-height:1.6;margin:18px 0">
      ${escapeHTML(question.question)}
    </h3>

    <p class="muted smalltext">
      ${multi ? "Select all correct answers." : "Choose one answer."}
    </p>

    <div id="quizOptions">
      ${question.options.map((option, index) => `
        <button
          type="button"
          class="quiz-option"
          data-quiz-choice="${index}"
          style="text-align:left;width:100%"
        >
          ${String.fromCharCode(65 + index)}.
          ${escapeHTML(option)}
        </button>
      `).join("")}
    </div>

    <div id="quizFeedback" aria-live="polite"></div>

    <div class="row" style="margin-top:14px">
      <button class="btn" id="checkQuizAnswer">
        Check answer
      </button>

      <button class="btn secondary" id="nextQuizQuestion" hidden>
        ${number === total ? "See results" : "Next question →"}
      </button>
    </div>
  `;

  area.querySelectorAll("[data-quiz-choice]").forEach(button => {
    button.addEventListener("click", () => {
      if (activeQuiz.answered) return;

      const index = Number(button.dataset.quizChoice);
      const value = question.options[index];

      if (multi) {
        if (activeQuiz.selected.includes(value)) {
          activeQuiz.selected =
            activeQuiz.selected.filter(item => item !== value);
          button.classList.remove("selected");
        } else {
          activeQuiz.selected.push(value);
          button.classList.add("selected");
        }
      } else {
        activeQuiz.selected = [value];

        area.querySelectorAll("[data-quiz-choice]").forEach(item => {
          item.classList.remove("selected");
        });

        button.classList.add("selected");
      }
    });
  });

  $("checkQuizAnswer").addEventListener("click", () => {
    if (activeQuiz.answered) return;

    if (!activeQuiz.selected.length) {
      showToast("Choose an answer first.");
      return;
    }

    activeQuiz.answered = true;

    const normalize = values => values
      .map(value => value.trim().toLowerCase())
      .sort();

    const selected = normalize(activeQuiz.selected);
    const correctAnswers = normalize(question.answer);

    const correct =
      selected.length === correctAnswers.length &&
      selected.every((value, index) => value === correctAnswers[index]);

    if (correct) activeQuiz.correct++;

    area.querySelectorAll("[data-quiz-choice]").forEach(button => {
      button.disabled = true;

      const value = question.options[
        Number(button.dataset.quizChoice)
      ];

      if (question.answer.some(answer =>
        answer.toLowerCase() === value.toLowerCase()
      )) {
        button.classList.add("correct");
      } else if (activeQuiz.selected.includes(value)) {
        button.classList.add("wrong");
      }
    });

    $("quizFeedback").innerHTML = `
      <div class="notice ${correct ? "good" : "warn"}">
        <strong>${correct ? "Correct! ⭐" : "Not quite!"}</strong>
        <p>
          Correct answer:
          <strong>${escapeHTML(question.answer.join(", "))}</strong>
        </p>
        <p>${escapeHTML(question.explanation)}</p>
        <small>Topic: ${escapeHTML(question.topic)}</small>
      </div>
    `;

    $("checkQuizAnswer").hidden = true;
    $("nextQuizQuestion").hidden = false;
  });

  $("nextQuizQuestion").addEventListener("click", () => {
    activeQuiz.index++;
    renderQuizQuestion();
  });
}

function finishQuiz() {
  if (!activeQuiz || activeQuiz.finished) return;

  // Lock this quiz immediately to prevent duplicate rewards.
  const quiz = activeQuiz;
  quiz.finished = true;
  activeQuiz = null;

  const total = quiz.questions.length;
  const correct = quiz.correct;
  const earned = Math.round((correct / total) * 10);
  const accuracy = Math.round((correct / total) * 100);

  state.quizResults.attempts++;
  state.quizResults.correct += correct;

  if (earned > 0) {
  awardStars(earned, "Quiz completed!");
}

  recordDailyStreak();
  saveState();
  updateDashboard();
  checkQuestProgress();

  // Complete one matching AI quest, only once.
  completeMatchingQuests("quiz");

  $("quizArea").innerHTML = `
    <div class="empty">
      <div class="big">${accuracy === 100 ? "🏆" : "🎉"}</div>
      <h3>AI Quiz complete!</h3>
      <p>You got <strong>${correct} out of ${total}</strong> correct.</p>
      <p>Accuracy: <strong>${accuracy}%</strong></p>
      <p>Earned: <strong>⭐ ${earned} Stars</strong></p>
      <button class="btn" id="retryQuiz">
        Generate another quiz
      </button>
    </div>
  `;

  $("retryQuiz").addEventListener("click", () => {
    $("startQuiz").click();
  });
}
/* -------------------- END AI QUIZ ARENA -------------------- */


/* -------------------- FLASHCARDS -------------------- */

let currentCardIndex = 0;
let cardFlipped = false;

$("addCard").addEventListener("click", () => {
  const question = $("cardQuestion").value.trim();
  const answer = $("cardAnswer").value.trim();

  if (!question || !answer) {
    showToast("Add both a question and an answer.");
    return;
  }

  state.flashcards.push({
    id: makeId(),
    question,
    answer,
    createdAt: new Date().toISOString()
  });

  $("cardQuestion").value = "";
  $("cardAnswer").value = "";

  currentCardIndex = state.flashcards.length - 1;
  cardFlipped = false;

  saveState();
  renderFlashcards();
  checkQuestProgress();

  showToast("Flashcard created! 🗂️");
});

function renderFlashcards() {
  const count = state.flashcards.length;

  $("cardCount").textContent = plural(count, "card");

  if (count === 0) {
    $("cardPractice").className = "empty";
    $("cardPractice").innerHTML = `
      <div class="big">🗂️</div>
      Add a card to practise.
    `;
    $("cardList").textContent = "No cards yet.";
    return;
  }

  currentCardIndex = Math.max(
    0,
    Math.min(currentCardIndex, count - 1)
  );

  const card = state.flashcards[currentCardIndex];

  $("cardPractice").className = "flashcard";
  $("cardPractice").innerHTML = cardFlipped
    ? `
      <div>
        <span class="pill">ANSWER</span>
        <p><strong>${escapeHTML(card.answer)}</strong></p>
        <small>Tap the card to see the question</small>
      </div>
    `
    : `
      <div>
        <span class="pill">QUESTION</span>
        <p><strong>${escapeHTML(card.question)}</strong></p>
        <small>Tap the card to reveal the answer</small>
      </div>
    `;

  $("cardPractice").onclick = () => {
    cardFlipped = !cardFlipped;
    renderFlashcards();
  };

  $("cardList").innerHTML = state.flashcards.map((item, index) => `
    <div class="list-item">
      <div style="flex:1;min-width:0">
        <strong>${index + 1}. ${escapeHTML(item.question)}</strong>
        <div class="muted smalltext">${escapeHTML(item.answer)}</div>
      </div>
      <button class="btn ghost small" data-delete-card="${escapeHTML(item.id)}">Delete</button>
    </div>
  `).join("");

  $("cardList").querySelectorAll("[data-delete-card]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.deleteCard;

      state.flashcards = state.flashcards.filter(card => card.id !== id);
      currentCardIndex = 0;
      cardFlipped = false;

      saveState();
      renderFlashcards();
      updateDashboard();

      showToast("Flashcard deleted.");
    });
  });
}

$("prevCard").addEventListener("click", () => {
  if (!state.flashcards.length) return;

  currentCardIndex =
    (currentCardIndex - 1 + state.flashcards.length) %
    state.flashcards.length;

  cardFlipped = false;
  renderFlashcards();
});

$("nextCard").addEventListener("click", () => {
  if (!state.flashcards.length) return;

  currentCardIndex =
    (currentCardIndex + 1) % state.flashcards.length;

  cardFlipped = false;
  renderFlashcards();
});

$("flipCard").addEventListener("click", () => {
  if (!state.flashcards.length) {
    showToast("Create a flashcard first.");
    return;
  }

  cardFlipped = !cardFlipped;
  renderFlashcards();
});

/* -------------------- MIND MAPS -------------------- */

let currentMindMap = null;

function refreshMindMapNoteOptions() {
  const selector = $("mapNoteSelect");
  if (!selector) return;

  const previous = selector.value;

  const usableNotes = (state.notes || []).filter(note =>
    typeof note.text === "string" && note.text.trim()
  );

  selector.innerHTML =
    '<option value="all">All submitted study material</option>';

  usableNotes.forEach(note => {
    const option = document.createElement("option");
    option.value = note.id;
    option.textContent = note.title || "Untitled notes";
    selector.appendChild(option);
  });

  if (
    previous === "all" ||
    usableNotes.some(note => note.id === previous)
  ) {
    selector.value = previous;
  } else {
    selector.value = "all";
  }
}

function normalizeMapBranches(branches) {
  if (!Array.isArray(branches)) return [];

  return branches.slice(0, 20).map(branch => {
    if (typeof branch === "string") {
      return {
        name: branch,
        children: []
      };
    }

    return {
      name: String(branch.name || branch.title || "Key idea"),
      children: normalizeMapBranches(branch.children)
    };
  });
}


function buildMindMapHTML(topic, branches) {
  function renderBranch(branch, depth = 1) {
    const children = normalizeMapBranches(branch.children);

    return `
      <details class="mind-branch depth-${Math.min(depth, 4)}" open>
        <summary class="mind-node">
          <span class="mind-node-dot"></span>
          <span>${escapeHTML(branch.name)}</span>
          ${children.length ? '<span class="mind-toggle">⌄</span>' : ''}
        </summary>

        ${
          children.length
            ? `<div class="mind-children">
                ${children.map(child =>
                  renderBranch(child, depth + 1)
                ).join("")}
              </div>`
            : ""
        }
      </details>
    `;
  }

  return `
    <div class="mindmap-tree">
      <div class="mind-root">
        <div class="mind-node center-node">
          ✨ ${escapeHTML(topic)}
        </div>
      </div>

      <div class="mindmap-branches">
        ${normalizeMapBranches(branches)
          .map(branch => renderBranch(branch))
          .join("")}
      </div>
    </div>
  `;
}

function extractMindMapJSON(answer) {
  let cleaned = String(answer || "")
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("The AI did not return a valid mind map.");
  }

  cleaned = cleaned.slice(firstBrace, lastBrace + 1);

  const parsed = JSON.parse(cleaned);

  if (!parsed.topic || !Array.isArray(parsed.branches)) {
    throw new Error("The AI returned an incomplete mind map.");
  }

  return {
    topic: String(parsed.topic),
    branches: normalizeMapBranches(parsed.branches),
    id: makeId(),
    source: "AI"
  };
}

async function generateAIMindMap() {
  const status = $("aiMapStatus");
  const button = $("generateAIMindMap");

  refreshMindMapNoteOptions();

  const selected = $("mapNoteSelect").value;

  const usableNotes = (state.notes || []).filter(note =>
    typeof note.text === "string" && note.text.trim()
  );

  const chosenNotes = selected === "all"
    ? usableNotes
    : usableNotes.filter(note => note.id === selected);

  if (!chosenNotes.length) {
    status.textContent =
      "No usable study notes found. Submit your study material first.";
    showToast("Submit study notes before generating a mind map.");
    return;
  }

  const notes = chosenNotes.map(note =>
    "TITLE: " + (note.title || "Untitled") +
    "\nSOURCE: " + (note.sourceType || "Study material") +
    "\n\n" + note.text
  ).join("\n\n--------------------\n\n").slice(0, 80000);

  const question = `
Create a detailed hierarchical mind map using ONLY the supplied study material.

IMPORTANT RULES:
- Use short labels, not complete sentences.
- Main branches should be major concepts.
- Sub-branches should contain specific facts or details.
- Each node should ideally contain 2–7 words.
- Create at least 3 levels of hierarchy when the notes support them.
- Never turn the entire explanation into one branch.
- Do not invent facts or add outside knowledge.
- Preserve important terminology from the notes.
- Organise the information from broad concepts to smaller details.
- Include important definitions, processes, examples and relationships when present.
- Avoid repeating the same idea.
- Make the map useful for revision.
- Return ONLY valid JSON. No Markdown fences or extra explanation.

Use exactly this structure:
{
  "topic": "Main topic",
  "branches": [
    {
      "name": "Main subtopic",
      "children": [
        {
          "name": "Smaller idea",
          "children": []
        }
      ]
    }
  ]
}

Create 3 to 8 main branches when the material supports them.
Use smaller nested branches where useful.
Do not create empty or unrelated branches.
`;

  button.disabled = true;
  button.textContent = "✨ Creating your map...";
  status.textContent = "StudyQuest AI is analysing your notes...";

  try {
    const response = await fetch(
  STUDYQUEST_AI_API + "/generate-mindmap",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      notes,
      topic: ""
    })
  }
);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "The AI request failed.");
    }

    if (!data.answer) {
      throw new Error("The AI returned an empty response.");
    }

    currentMindMap = extractMindMapJSON(data.answer);

    $("mindmapView").innerHTML = buildMindMapHTML(
      currentMindMap.topic,
      currentMindMap.branches
    );

    status.textContent =
      "Your AI mind map is ready! You can save it below.";

    showToast("AI mind map generated! ✨");
     completeMatchingQuests("mindmap");

  } catch (error) {
    status.textContent =
      "Could not generate the map: " +
      (error.message || "Please try again.");

    showToast("Mind map generation failed.");

  } finally {
    button.disabled = false;
    button.textContent = "✨ Generate AI Mind Map";
  }
}

$("generateAIMindMap").addEventListener(
  "click",
  generateAIMindMap
);

$("saveMap").addEventListener("click", () => {
  if (!currentMindMap) {
    showToast("Generate a mind map before saving it.");
    return;
  }

  state.mindmaps.unshift({
    ...currentMindMap,
    createdAt: new Date().toISOString()
  });

  saveState();
  renderMindmaps();
  checkQuestProgress();

  showToast("Mind map saved! ⭐");
});

function renderMindmaps() {
  const container = $("mapList");

  if (!container) return;

  if (!state.mindmaps.length) {
    container.innerHTML = "No saved mind maps yet.";
    return;
  }

  container.innerHTML = state.mindmaps.map(map => {
    const branches = normalizeMapBranches(map.branches);

    return `
      <div class="list-item">
        <div style="flex:1;min-width:0">
          <strong>
            🕸️ ${escapeHTML(map.topic)}
          </strong>

          <div class="muted smalltext">
            ${branches.length} main ideas
            · ${escapeHTML(map.source || "Saved map")}
          </div>
        </div>

        <div class="row" style="align-items:center">
          <button class="btn secondary small"
            data-open-map="${escapeHTML(map.id)}">
            Open
          </button>

          <button class="btn ghost small"
            data-delete-map="${escapeHTML(map.id)}">
            Delete
          </button>
        </div>
      </div>
    `;
  }).join("");

  container.querySelectorAll("[data-open-map]").forEach(button => {
    button.addEventListener("click", () => {
      const map = state.mindmaps.find(
        item => item.id === button.dataset.openMap
      );

      if (!map) return;

      currentMindMap = {
        ...map,
        branches: normalizeMapBranches(map.branches)
      };

      $("mindmapView").innerHTML = buildMindMapHTML(
        map.topic,
        currentMindMap.branches
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    });
  });

  container.querySelectorAll("[data-delete-map]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.deleteMap;

      state.mindmaps = state.mindmaps.filter(
        map => map.id !== id
      );

      saveState();
      renderMindmaps();

      showToast("Mind map deleted.");
    });
  });
}

/* -------------------- PAST PAPERS -------------------- */

let currentPracticePaper = null;
let paperGenerating = false;

function getPaperSentences(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+|[;]+/)
    .map(sentence => sentence.trim())
    .filter(sentence => {
      const words =
        sentence.match(/\b[\p{L}\p{N}][\p{L}\p{N}'-]*\b/gu) || [];

      return sentence.length >= 20 && words.length >= 5;
    });
}

function getPracticePaperSource() {
  const pastedNotes = $("paperSourceNotes")?.value.trim() || "";

  if (pastedNotes) return pastedNotes;

  return (state.notes || [])
    .map(note => note.text || "")
    .filter(Boolean)
    .join("\n");
}

function extractPaperJSON(text) {
  const cleaned = String(text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return JSON.parse(cleaned);
  } catch (_) {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }

    throw new Error("The AI did not return valid question data. Please try again.");
  }
}

async function generateAIPracticeQuestions(subject, notes, totalMarks) {
  const prompt = `
You are an expert school examination paper setter.

Create an original practice paper using the supplied study material.
Subject: ${subject}
Total marks required: ${totalMarks}

STUDY MATERIAL:
${notes}

Return ONLY a valid JSON object. Do not use Markdown fences.

Use exactly this structure:
{
  "questions": [
    {
      "type": "mcq",
      "question": "A clear exam-style question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "The exact correct option",
      "marks": 1
    },
    {
      "type": "short",
      "question": "A short-answer exam question",
      "options": [],
      "answer": "A correct suggested answer",
      "marks": 2
    },
    {
      "type": "long",
      "question": "An explanation or application question",
      "options": [],
      "answer": "A detailed suggested answer",
      "marks": 5
    }
  ]
}

STRICT RULES:
1. Write original, meaningful exam questions about the material.
   Do NOT simply repeat a sentence and ask the student to explain it.
2. Include a mixture of MCQs, short answers, and long answers whenever
   the total marks allow it.
3. Every MCQ must have exactly four distinct, plausible options and
   exactly one correct answer. The answer must match one option exactly.
4. Short answers should test recall or understanding.
5. Long answers should test explanation, reasoning, comparison, or
   application where the material supports it.
6. Every answer must be supported by the supplied study material.
   Do not invent facts that are absent from it.
7. Use school-appropriate language.
8. Give every question a positive integer mark value.
9. The marks of ALL questions must add up to exactly ${totalMarks}.
10. Include as many useful questions as possible without padding the paper.
11. Do not include answers inside the question text.
12. Return valid JSON only.
`;

  let response;

  try {
    response = await fetch(STUDYQUEST_AI_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        question: prompt,
        notes,
        pdfBase64: "",
        pdfName: "",
        history: []
      })
    });
  } catch (_) {
    throw new Error("Could not connect to StudyQuest AI. Check your internet connection.");
  }

  let data;

  try {
    data = await response.json();
  } catch (_) {
    throw new Error("The AI server returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(data.error || "The AI request failed.");
  }

  if (!data.answer) {
    throw new Error("StudyQuest AI returned an empty response.");
  }

  const result = extractPaperJSON(data.answer);

  if (!Array.isArray(result.questions) || result.questions.length === 0) {
    throw new Error("The AI did not provide any questions. Please try again.");
  }

  const questions = result.questions.map((q, index) => {
    const type = String(q.type || "").toLowerCase();
    const question = String(q.question || "").trim();
    const answer = String(q.answer || "").trim();
    const marks = Number(q.marks);

    if (!["mcq", "short", "long"].includes(type)) {
      throw new Error(`Question ${index + 1} has an invalid question type.`);
    }

    if (!question || !answer || !Number.isInteger(marks) || marks < 1) {
      throw new Error(`Question ${index + 1} is missing valid information.`);
    }

    let options = [];

    if (type === "mcq") {
      if (!Array.isArray(q.options) || q.options.length !== 4) {
        throw new Error(`MCQ ${index + 1} must have four options. Please try again.`);
      }

      options = q.options.map(option => String(option).trim());

      const distinctOptions = new Set(
        options.map(option => option.toLowerCase())
      );

      if (
        options.some(option => !option) ||
        distinctOptions.size !== 4 ||
        !options.some(option => option === answer)
      ) {
        throw new Error(`MCQ ${index + 1} has invalid options or an answer key.`);
      }
    }

    return {
      number: index + 1,
      type,
      question,
      answer,
      options,
      marks,
      response: ""
    };
  });

  const actualMarks = questions.reduce(
    (sum, question) => sum + question.marks,
    0
  );

  if (actualMarks !== totalMarks) {
    throw new Error(
      `The AI created a ${actualMarks}-mark paper instead of ${totalMarks} marks. Please generate it again.`
    );
  }

  if (!questions.some(q => q.type === "mcq")) {
    throw new Error("The AI did not include any MCQs. Please generate the paper again.");
  }

  return questions;
}

function renderGeneratedPracticePaper() {
  const output = $("generatedPaper");
  const answerGuide = $("paperAnswerGuide");
  const answerButton = $("showPaperAnswers");
  const submitButton = $("submitPracticePaper");
  const results = $("paperResults");

  if (!output || !currentPracticePaper) return;

  const paper = currentPracticePaper;
  const totalMarks = paper.questions.reduce(
    (sum, question) => sum + question.marks,
    0
  );

  output.innerHTML = `
    <div class="notice">
      <strong>${escapeHTML(paper.subject)} — AI Practice Paper</strong>
      <br>Total marks: ${totalMarks}
      <br>Questions: ${paper.questions.length}
      <br>MCQs: ${paper.questions.filter(q => q.type === "mcq").length}
      <br>Short answers: ${paper.questions.filter(q => q.type === "short").length}
      <br>Long answers: ${paper.questions.filter(q => q.type === "long").length}
    </div>

    <h3>Instructions</h3>
    <p>Answer all questions. Your written answers are entered directly below each question.</p>

    ${paper.questions.map((question, index) => `
      <div class="list-item" style="display:block;margin-bottom:16px">
        <strong>Q${question.number}. ${escapeHTML(question.question)}</strong>

        <div class="muted smalltext" style="margin:8px 0">
          [${question.marks} ${question.marks === 1 ? "mark" : "marks"}]
        </div>

        ${
          question.type === "mcq"
            ? `
              <div style="display:grid;gap:8px;margin-top:10px">
                ${question.options.map(option => `
                  <label style="display:flex;align-items:flex-start;gap:8px;cursor:pointer">
                    <input
                      type="radio"
                      name="paperAnswer${index}"
                      value="${escapeHTML(option)}"
                      data-paper-answer="${index}"
                      style="margin-top:4px"
                      ${question.response === option ? "checked" : ""}
                      ${paper.submitted ? "disabled" : ""}
                    >
                    <span>${escapeHTML(option)}</span>
                  </label>
                `).join("")}
              </div>
            `
            : question.type === "short"
              ? `
                <input
                  type="text"
                  data-paper-answer="${index}"
                  value="${escapeHTML(question.response || "")}"
                  maxlength="1000"
                  placeholder="Type your answer here..."
                  aria-label="Answer to question ${question.number}"
                  style="width:100%;margin-top:8px"
                  ${paper.submitted ? "disabled" : ""}
                >
              `
              : `
                <textarea
                  data-paper-answer="${index}"
                  rows="4"
                  maxlength="5000"
                  placeholder="Write your explanation here..."
                  aria-label="Answer to question ${question.number}"
                  style="width:100%;margin-top:8px"
                  ${paper.submitted ? "disabled" : ""}
                >${escapeHTML(question.response || "")}</textarea>
              `
        }
      </div>
    `).join("")}
  `;

  if (submitButton) {
    submitButton.hidden = false;
    submitButton.disabled = Boolean(paper.submitted);
    submitButton.textContent = paper.submitted
      ? "✅ Answers Submitted"
      : "✅ Submit My Answers";
  }

  if (results) {
    results.hidden = !paper.submitted;

    if (paper.submitted) {
      renderPracticePaperResults();
    } else {
      results.innerHTML = "";
    }
  }

  if (answerGuide) {
    answerGuide.hidden = !paper.showAnswers;
    renderPracticePaperAnswerGuide();
  }

  if (answerButton) {
    answerButton.hidden = false;
    answerButton.textContent = paper.showAnswers
      ? "Hide Answer Guide"
      : "Show Answer Guide";
  }
}

function savePracticePaperResponses() {
  if (!currentPracticePaper || currentPracticePaper.submitted) return;

  const output = $("generatedPaper");
  if (!output) return;

  output.querySelectorAll("[data-paper-answer]").forEach(input => {
    const index = Number(input.dataset.paperAnswer);
    const question = currentPracticePaper.questions[index];

    if (!question) return;

    if (input.type === "radio") {
      if (input.checked) question.response = input.value;
    } else {
      question.response = input.value;
    }
  });
}

function renderPracticePaperResults() {
  const results = $("paperResults");
  if (!results || !currentPracticePaper) return;

  const paper = currentPracticePaper;
  const mcqQuestions = paper.questions.filter(q => q.type === "mcq");

  const correctQuestions = mcqQuestions.filter(
    q => q.response.trim().toLowerCase() === q.answer.trim().toLowerCase()
  );

  const mcqMarks = mcqQuestions.reduce((sum, q) => sum + q.marks, 0);
  const earnedMarks = correctQuestions.reduce((sum, q) => sum + q.marks, 0);

  const writtenQuestions = paper.questions.filter(q => q.type !== "mcq");
  const answeredWritten = writtenQuestions.filter(q => q.response.trim());

  results.hidden = false;

  results.innerHTML = `
    <div class="notice">
      <h3>📊 Your Results</h3>
      <p><strong>MCQ score:</strong> ${earnedMarks} / ${mcqMarks}</p>
      <p><strong>Correct MCQs:</strong> ${correctQuestions.length} / ${mcqQuestions.length}</p>
      <p><strong>Written answers completed:</strong> ${answeredWritten.length} / ${writtenQuestions.length}</p>
      <p>Written answers are not automatically graded. Compare them with the suggested answers below.</p>
    </div>

    <h3>📝 Answer Review</h3>

    ${paper.questions.map(q => {
      const response = q.response.trim();

      const status = !response
        ? "Not answered"
        : q.type === "mcq"
          ? response.toLowerCase() === q.answer.toLowerCase()
            ? "Correct"
            : "Incorrect"
          : "Review your written answer";

      return `
        <div class="list-item" style="display:block;margin-bottom:10px">
          <strong>Q${q.number}. ${status}</strong>
          <p><strong>Your answer:</strong> ${escapeHTML(response || "No answer entered")}</p>
          ${
            q.type === "mcq"
              ? `<p><strong>Correct answer:</strong> ${escapeHTML(q.answer)}</p>`
              : ""
          }
        </div>
      `;
    }).join("")}

    <button class="btn" id="reviewPaperAnswerGuide" type="button">
      🗝️ Show Answer Guide
    </button>
  `;

  $("reviewPaperAnswerGuide")?.addEventListener("click", () => {
    paper.showAnswers = true;

    const answerGuide = $("paperAnswerGuide");
    const answerButton = $("showPaperAnswers");

    if (answerGuide) answerGuide.hidden = false;
    if (answerButton) answerButton.textContent = "Hide Answer Guide";

    renderPracticePaperAnswerGuide();
    answerGuide?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function renderPracticePaperAnswerGuide() {
  const answerGuide = $("paperAnswerGuide");
  if (!answerGuide || !currentPracticePaper) return;

  answerGuide.innerHTML = `
    <h3>🗝️ Answer Guide</h3>
    <p>Compare your responses with these suggested answers.</p>

    ${currentPracticePaper.questions.map(q => `
      <div class="list-item" style="display:block;margin-bottom:12px">
        <strong>Q${q.number}. Suggested answer</strong>
        <p>${escapeHTML(q.answer)}</p>
        <div class="muted smalltext">
          ${q.marks} ${q.marks === 1 ? "mark" : "marks"}
        </div>
      </div>
    `).join("")}
  `;
}

const generatePaperButton = $("generatePracticePaper");

if (generatePaperButton) {
  generatePaperButton.addEventListener("click", async () => {
    if (paperGenerating) return;

    const subject = $("paperSubject")?.value.trim() || "General Studies";
    const totalMarks = Number($("paperMarks")?.value) || 20;
    const sourceNotes = getPracticePaperSource();

    if (sourceNotes.length < 40) {
      showToast("Please paste at least 40 characters of study notes first.");
      $("paperSourceNotes")?.focus();
      return;
    }

    if (typeof STUDYQUEST_AI_API === "undefined") {
      showToast("StudyQuest AI is not configured in this script.");
      return;
    }

    paperGenerating = true;
    generatePaperButton.disabled = true;
    generatePaperButton.textContent = "🤖 AI is creating your paper...";

    try {
      const questions = await generateAIPracticeQuestions(
        subject,
        sourceNotes,
        totalMarks
      );

      currentPracticePaper = {
        id: makeId(),
        title: `${subject} AI Practice Paper`,
        subject,
        questions,
        createdAt: new Date().toISOString(),
        submitted: false,
        showAnswers: false
      };

      if (!Array.isArray(state.papers)) {
        state.papers = [];
      }

      state.papers.unshift({
        id: currentPracticePaper.id,
        title: currentPracticePaper.title,
        subject,
        url: "",
        createdAt: currentPracticePaper.createdAt
      });

      saveState();
      renderGeneratedPracticePaper();
      checkQuestProgress();
      showToast("Your AI-generated practice paper is ready! 📝");
    } catch (error) {
      console.error("StudyQuest AI paper generation error:", error);
      showToast(error.message || "Could not generate the paper. Please try again.");
    } finally {
      paperGenerating = false;
      generatePaperButton.disabled = false;
      generatePaperButton.textContent = "✨ Generate Practice Paper";
    }
  });
}

const generatedPaperOutput = $("generatedPaper");

if (generatedPaperOutput) {
  generatedPaperOutput.addEventListener("input", event => {
    if (
      event.target.matches("[data-paper-answer]") &&
      event.target.type !== "radio"
    ) {
      savePracticePaperResponses();
    }
  });

  generatedPaperOutput.addEventListener("change", event => {
    if (event.target.matches("[data-paper-answer]")) {
      savePracticePaperResponses();
    }
  });
}

const submitPaperButton = $("submitPracticePaper");

if (submitPaperButton) {
  submitPaperButton.addEventListener("click", () => {
    if (!currentPracticePaper) {
      showToast("Generate a practice paper first.");
      return;
    }
     if (currentPracticePaper.submitted) {
  showToast("This paper has already been submitted.");
  return;
}

   savePracticePaperResponses();

const hasAnswers = currentPracticePaper.questions.some(
  question => question.response.trim()
);

if (!hasAnswers) {
  showToast("Answer at least one question before submitting.");
  return;
}

currentPracticePaper.submitted = true;

    renderGeneratedPracticePaper();
    renderPracticePaperResults();
     completeMatchingQuests("past_papers");

    showToast("Your answers have been submitted! ✅");
  });
}

const paperAnswersButton = $("showPaperAnswers");

if (paperAnswersButton) {
  paperAnswersButton.addEventListener("click", () => {
    if (!currentPracticePaper) {
      showToast("Generate a practice paper first.");
      return;
    }

    currentPracticePaper.showAnswers = !currentPracticePaper.showAnswers;

    const answerGuide = $("paperAnswerGuide");

    if (answerGuide) {
      answerGuide.hidden = !currentPracticePaper.showAnswers;
    }

    paperAnswersButton.textContent = currentPracticePaper.showAnswers
      ? "Hide Answer Guide"
      : "Show Answer Guide";

    renderPracticePaperAnswerGuide();
  });
}

function renderPapers() {
  const output = $("generatedPaper");

  if (!output) return;

  if (currentPracticePaper) {
    renderGeneratedPracticePaper();
  }
}

/* -------------------- END PAST PAPERS -------------------- */

/* -------------------- FOCUS TIMER -------------------- */

let timerInterval = null;
let timerRemaining = 25 * 60;
let timerRunning = false;
let timerEndTime = null;

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(remainingSeconds).padStart(2, "0")
  );
}

function renderTimer() {
  $("timerDisplay").textContent = formatTime(timerRemaining);

  if (timerRunning) {
    $("timerLabel").textContent = "Focus time — you've got this!";
  } else if (timerRemaining === 0) {
    $("timerLabel").textContent = "Session complete! 🎉";
  } else {
    $("timerLabel").textContent = "Ready when you are";
  }

  $("timerStart").disabled = timerRunning;
  $("timerPause").disabled = !timerRunning;
}

function stopTimerInterval() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}
function recordDailyStreak() {
  const now = new Date();

  // Get today's date in local time
  const today =
    now.getFullYear() + "-" +
    String(now.getMonth() + 1).padStart(2, "0") + "-" +
    String(now.getDate()).padStart(2, "0");

  // Don't increase the streak twice on the same day
  if (state.lastFocusDate === today) {
    return;
  }

  // First completed focus session
  if (!state.lastFocusDate) {
    state.currentStreak = 1;
  } else {
    const previousDate = new Date(
      state.lastFocusDate + "T00:00:00"
    );

    const todayDate = new Date(today + "T00:00:00");

    const daysPassed = Math.round(
      (todayDate - previousDate) / 86400000
    );

    if (daysPassed === 1) {
      // Studied on the next consecutive day
      state.currentStreak += 1;
    } else if (daysPassed > 1) {
      const missedDays = daysPassed - 1;

      if (state.streakFreezes >= missedDays) {
        // Automatically use freezes to protect every missed day
        state.streakFreezes -= missedDays;
        state.currentStreak += daysPassed;

        showToast(
          "🧊 Streak protected! " +
          missedDays +
          " freeze(s) used."
        );
      } else {
        // Not enough freezes: start a new streak
        state.currentStreak = 1;
      }
    }
  }

  state.lastFocusDate = today;

  // Update the longest streak
  if (state.currentStreak > state.longestStreak) {
    state.longestStreak = state.currentStreak;
  }

  // Unlock David Goggins at 365 streak days
  if (
    state.currentStreak >= 365 &&
    !state.unlockedTitles.includes("david-goggins")
  ) {
    state.unlockedTitles.push("david-goggins");

    showToast("🏆 Title unlocked: David Goggins!");
  }
}
function completeTimerSession() {
  stopTimerInterval();

  timerRunning = false;
  timerRemaining = 0;
  timerEndTime = null;

  const sessionMinutes = Number($("timerMinutes").value) || 25;

  state.focusMinutes += sessionMinutes;
  state.stars += 3;
   triggerAchievementEffect(3);
   state.focusSessionsCompleted += 1;
   recordDailyStreak();
state.freezeProgress += 1;

if (state.freezeProgress >= 3) {
  state.streakFreezes += Math.floor(state.freezeProgress / 3);
  state.freezeProgress %= 3;

  showToast("🧊 You earned a Streak Freeze!");
}

if (
  state.focusSessionsCompleted >= 3 &&
  !state.unlockedTitles.includes("flow-spammer")
) {
  state.unlockedTitles.push("flow-spammer");
  showToast("🏆 Title unlocked: Flow Spammer!");
}
  completeMatchingQuests("focus");
  saveState();
  renderTimer();
  updateDashboard();
  checkQuestProgress();

  showToast("🎉 Focus session complete! +3 ⭐ Stars");
}

function tickTimer() {
  if (!timerRunning || timerEndTime === null) return;

  timerRemaining = Math.max(
    0,
    Math.ceil((timerEndTime - Date.now()) / 1000)
  );

  renderTimer();

  if (timerRemaining <= 0) {
    completeTimerSession();
  }
}

function startTimer() {
  if (timerRunning) return;

  if (timerRemaining <= 0) {
    timerRemaining = (Number($("timerMinutes").value) || 25) * 60;
  }

  timerRunning = true;
  timerEndTime = Date.now() + timerRemaining * 1000;

  stopTimerInterval();
  timerInterval = setInterval(tickTimer, 250);

  renderTimer();
}

function pauseTimer() {
  if (!timerRunning) return;

  tickTimer();

  if (!timerRunning) return;

  timerRemaining = Math.max(
    0,
    Math.ceil((timerEndTime - Date.now()) / 1000)
  );

  timerRunning = false;
  timerEndTime = null;

  stopTimerInterval();
  renderTimer();
}

function resetTimer() {
  stopTimerInterval();

  timerRunning = false;
  timerEndTime = null;
  timerRemaining = (Number($("timerMinutes").value) || 25) * 60;

  renderTimer();
}

$("timerStart").addEventListener("click", startTimer);
$("timerPause").addEventListener("click", pauseTimer);
$("timerReset").addEventListener("click", resetTimer);

$("timerMinutes").addEventListener("change", () => {
  if (timerRunning) {
    showToast("Pause or finish the current session before changing its length.");
    $("timerMinutes").value = String(
      Math.max(15, Math.min(45, Math.round(timerRemaining / 60)))
    );
    return;
  }

  resetTimer();
});

document.addEventListener("visibilitychange", () => {
  if (timerRunning && !document.hidden) {
    tickTimer();
  }
});

/* -------------------- STUDYQUEST AI -------------------- */

const STUDYQUEST_AI_API =
  "https://studyquestai.adhisthandehury.workers.dev";

let aiChatHistory = [];
let aiBusy = false;

function addAIMessage(role, message) {
  const chat = $("aiChat");
  const bubble = document.createElement("div");

  bubble.style.cssText =
    "padding:12px;margin:8px 0;border-radius:12px;" +
    "background:" +
    (role === "user" ? "#3b1755" : "#241039") +
    ";white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6";

  const label = document.createElement("strong");

  label.textContent = role === "user"
    ? "🧑 You"
    : "🤖 StudyQuest AI";

  const content = document.createElement("div");

  content.style.marginTop = "6px";
  content.textContent = message;

  bubble.append(label, content);
  chat.appendChild(bubble);

  chat.scrollTop = chat.scrollHeight;

  return bubble;
}

function refreshAIMaterialOptions() {
  const selector = $("aiNoteSelect");
  const status = $("aiMaterialStatus");

  if (!selector) return;

  const previousValue = selector.value;

  const usableNotes = state.notes.filter(note =>
    typeof note.text === "string" &&
    note.text.trim().length > 0
  );

  selector.replaceChildren();

  const allOption = document.createElement("option");

  allOption.value = "all";
  allOption.textContent = "All submitted material";

  selector.appendChild(allOption);

  usableNotes.forEach(note => {
    const option = document.createElement("option");

    option.value = note.id;
    option.textContent =
      note.title + " · " + (note.sourceType || "Notes");

    selector.appendChild(option);
  });

  const selectionStillExists =
    previousValue === "all" ||
    usableNotes.some(note => note.id === previousValue);

  selector.value = selectionStillExists
    ? previousValue
    : "all";

  if (status) {
    status.textContent = usableNotes.length
      ? `${usableNotes.length} study material item(s) ready for your AI Tutor.`
      : "No submitted study material yet. Open Send Study Notes to add some.";
  }
}

$("aiNoteSelect").addEventListener("change", () => {
  const selected = $("aiNoteSelect").value;

  const status = $("aiMaterialStatus");

  if (selected === "all") {
    refreshAIMaterialOptions();
    return;
  }

  const note = state.notes.find(item =>
    item.id === selected
  );

  if (status && note) {
    status.textContent =
      "Selected: " + note.title;
  }
});

function getSelectedAIMaterial() {
  const selected = $("aiNoteSelect").value;

  const usableNotes = state.notes.filter(note =>
    typeof note.text === "string" &&
    note.text.trim().length > 0
  );

  const chosenNotes = selected === "all"
    ? usableNotes
    : usableNotes.filter(note => note.id === selected);

  return chosenNotes.map(note =>
    "STUDY MATERIAL: " + note.title +
    "\nSOURCE: " + (note.sourceType || "Pasted notes") +
    "\n\n" + note.text
  ).join("\n\n--------------------\n\n").slice(0, 80000);
}

async function askStudyQuestAI(question) {
  if (aiBusy) return;

  if (
    !STUDYQUEST_AI_API.startsWith("https://") ||
    STUDYQUEST_AI_API.includes("PASTE_YOUR_WORKER_URL")
  ) {
    addAIMessage(
      "assistant",
      "The AI backend hasn't been connected yet."
    );
    return;
  }

  const notes = getSelectedAIMaterial();

  if (!notes.trim()) {
    addAIMessage(
      "assistant",
      "Please submit some study material in Send Study Notes first."
    );
    return;
  }

  if (question.length > 2000) {
    addAIMessage(
      "assistant",
      "Please keep your question under 2,000 characters."
    );
    return;
  }

  aiBusy = true;

  $("aiSend").disabled = true;
  $("aiSend").textContent = "Thinking...";

  const loading = addAIMessage(
    "assistant",
    "Reading your submitted study material..."
  );

  try {
    const response = await fetch(
      STUDYQUEST_AI_API,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question,
          notes,
          history: aiChatHistory.slice(-8)
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "The AI request failed."
      );
    }

    if (!data.answer) {
      throw new Error(
        "The AI returned an empty answer."
      );
    }

    loading.remove();

    addAIMessage("assistant", data.answer);

    aiChatHistory.push(
      { role: "user", text: question },
      { role: "model", text: data.answer }
    );

    aiChatHistory = aiChatHistory.slice(-8);

  } catch (error) {
    loading.remove();

    addAIMessage(
      "assistant",
      "I couldn't answer that just now. " +
      (error.message || "Please try again.")
    );

  } finally {
    aiBusy = false;

    $("aiSend").disabled = false;
    $("aiSend").textContent = "✨ Ask StudyQuest AI";
  }
}

$("aiForm").addEventListener("submit", async event => {
  event.preventDefault();

  const question = $("aiQuestion").value.trim();

  if (!question || aiBusy) return;

  addAIMessage("user", question);

  $("aiQuestion").value = "";

  await askStudyQuestAI(question);
});

document.querySelectorAll("[data-ai-prompt]").forEach(button => {
  button.addEventListener("click", async () => {
    if (aiBusy) return;

    const question = button.dataset.aiPrompt;

    addAIMessage("user", question);

    await askStudyQuestAI(question);
  });
});

$("aiClear").addEventListener("click", () => {
  aiChatHistory = [];

  $("aiChat").replaceChildren();

  addAIMessage(
    "assistant",
    "Chat cleared! Your submitted study material is still saved. What would you like to learn?"
  );
});

/* -------------------- END STUDYQUEST AI -------------------- */

/* -------------------- STARTUP -------------------- */

function initStudyQuest() {
  refreshEverything();
  updateQuizLock();
  renderTimer();

  if (state.profile.name) {
    $("greeting").textContent =
      `Ready to learn, ${state.profile.name}?`;
  }

  console.log("StudyQuest initialized successfully ⭐");
}

initStudyQuest();
/* ================= STAR SHOP SYSTEM 2.0 ================= */

const SHOP_ITEMS = [
  // SKINS — existing items preserved
  {
    id: "skin_galaxy",
    category: "skins",
    name: "Galaxy Skin",
    icon: "🌌",
    price: 100,
    rarity: "Rare",
    description: "A cosmic look for your learner profile."
  },
  {
    id: "skin_flame",
    category: "skins",
    name: "Neon Flame",
    icon: "🔥",
    price: 250,
    rarity: "Epic",
    description: "Bring fiery neon energy to your profile."
  },
  {
    id: "skin_champion",
    category: "skins",
    name: "Royal Champion",
    icon: "👑",
    price: 500,
    rarity: "Legendary",
    description: "A legendary champion style."
  },

  // DASHBOARD ATMOSPHERES
  {
    id: "theme_midnight",
    category: "dashboards",
    name: "Aurora",
    icon: "🌌",
    price: 100,
    rarity: "Rare",
    description: "A dancing northern-lights sky with flowing blue, pink and violet curtains."
  },
  {
  id: "theme_cosmic",
  category: "dashboards",
  name: "Eclipse",
  icon: "🌑",
  price: 250,
  rarity: "Epic",
  description: "A mysterious dark-space atmosphere illuminated by a radiant blue-violet eclipse."
},
  {
    id: "theme_crystal",
    category: "dashboards",
    name: "Solar System",
    icon: "☀️",
    price: 400,
    rarity: "Legendary",
    description: "A planetary atmosphere with golden and deep-space colours."
  },

  // CELEBRATION EFFECTS
  {
    id: "cos_sparkle",
    category: "effects",
    name: "Starburst",
    icon: "✨",
    price: 75,
    rarity: "Common",
    description: "A magical sparkle burst whenever you earn Stars."
  },
  {
    id: "cos_lightning",
    category: "effects",
    name: "Thunder",
    icon: "⚡",
    price: 150,
    rarity: "Rare",
    description: "An electric-blue celebration when you earn Stars."
  },
  {
    id: "cos_champion",
    category: "effects",
    name: "Golden Aura",
    icon: "🏆",
    price: 300,
    rarity: "Legendary",
    description: "A golden achievement-style celebration when you earn Stars."
  },
  {
    id: "cos_portal",
    category: "effects",
    name: "Cosmic Portal",
    icon: "🌌",
    price: 450,
    rarity: "Mythic",
    description: "A cosmic portal-style particle celebration when you earn Stars."
  }
];

let currentShopCategory = "skins";

function getShopItem(id) {
  return SHOP_ITEMS.find(item => item.id === id);
}

function getShopSlot(category) {
  if (category === "skins") return "skin";
  if (category === "dashboards") return "dashboard";
  if (category === "effects") return "effect";
  return "";
}

function showShopMessage(message) {
  const element = $("shopMessage");
  if (element) element.textContent = message;
}

/* Migrate old equipped slots without deleting old saved data. */
function migrateShopEquipment() {
  if (!state.shopEquipped) {
    state.shopEquipped = {};
  }

  const equipped = state.shopEquipped;

  equipped.skin = equipped.skin || "";
  equipped.dashboard = equipped.dashboard || equipped.theme || "";
  equipped.effect = equipped.effect || equipped.cosmetic || "";

  // Keep legacy keys for compatibility with older saved data.
  equipped.theme = equipped.dashboard;
  equipped.cosmetic = equipped.effect;

  if (!Array.isArray(state.shopOwned)) {
    state.shopOwned = [];
  }

  saveState();
}

migrateShopEquipment();

/* Render shop cards and the inventory. */
function renderShop() {
  const balance = $("shopBalance");
  const container = $("shopItems");

  if (!balance || !container) return;

  balance.textContent = `${state.stars} ⭐`;

  document.querySelectorAll("[data-shop-category]").forEach(button => {
    const active = button.dataset.shopCategory === currentShopCategory;

    button.classList.toggle("active", active);
    button.classList.toggle("secondary", !active);
  });

  let items;

  if (currentShopCategory === "inventory") {
    items = SHOP_ITEMS.filter(item =>
      state.shopOwned.includes(item.id)
    );
  } else {
    items = SHOP_ITEMS.filter(item =>
      item.category === currentShopCategory
    );
  }

  if (items.length === 0) {
    container.innerHTML = `
      <div class="empty shop-empty">
        <div class="big">🎒</div>
        <h3>Your inventory is waiting!</h3>
        <p>
          Items you purchase will appear here.
          Visit another category to explore the shop.
        </p>
      </div>
    `;
    return;
  }

  container.innerHTML = items.map(item => {
    const owned = state.shopOwned.includes(item.id);
    const slot = getShopSlot(item.category);
    const equipped = slot &&
      state.shopEquipped[slot] === item.id;

    let actionButton = "";

    if (!owned) {
      actionButton = `
        <button class="btn" data-shop-buy="${item.id}">
          Buy for ⭐ ${item.price}
        </button>
      `;
    } else {
      actionButton = `
        <button
          class="btn ${equipped ? "secondary" : ""}"
          data-shop-equip="${item.id}">
          ${equipped ? "✓ Equipped" : "Equip"}
        </button>
      `;
    }

    return `
      <article class="shop-item">
        <div class="shop-item-art">
          <span>${item.icon}</span>
        </div>

        <span class="shop-rarity">
          ${escapeHTML(item.rarity)}
        </span>

        <h3>${escapeHTML(item.name)}</h3>

        <p>${escapeHTML(item.description)}</p>

        <div class="shop-price">
          ${owned ? "✓ Owned" : `⭐ ${item.price} Stars`}
        </div>

        ${actionButton}
      </article>
    `;
  }).join("");

  container.querySelectorAll("[data-shop-buy]").forEach(button => {
    button.addEventListener("click", () => {
      buyShopItem(button.dataset.shopBuy);
    });
  });

  container.querySelectorAll("[data-shop-equip]").forEach(button => {
    button.addEventListener("click", () => {
      equipShopItem(button.dataset.shopEquip);
    });
  });
}

/* Purchase an item. */

function buyShopItem(id) {
  const item = getShopItem(id);

  if (!item) return;

  if (state.shopOwned.includes(id)) {
    showShopMessage("You already own this item!");
    return;
  }

  if (state.stars < item.price) {
    showShopMessage(
      `Not enough Stars! You need ${item.price - state.stars} more ⭐.`
    );
    return;
  }

  state.stars -= item.price;
  state.shopOwned.push(id);

  // Automatically equip newly purchased dashboard atmospheres and effects.
  const slot = getShopSlot(item.category);

  if (slot) {
    state.shopEquipped[slot] = id;

    if (slot === "dashboard") {
      state.shopEquipped.theme = id;
    }

    if (slot === "effect") {
      state.shopEquipped.cosmetic = id;
    }
  }

  saveState();
  updateDashboard();
  applyShopAppearance();
  renderShop();

   showShopMessage(
    slot
      ? `${item.name} purchased and equipped! ✨`
      : `You purchased ${item.name}! 🎉`
  );

  showToast(
    slot
      ? `${item.name} is now equipped!`
      : `Purchased ${item.name}! ⭐`
  );
}

/* Equip or unequip an item. */
function equipShopItem(id) {
  const item = getShopItem(id);

  if (!item || !state.shopOwned.includes(id)) return;

  const slot = getShopSlot(item.category);

  if (!slot) return;

  if (state.shopEquipped[slot] === id) {
    state.shopEquipped[slot] = "";

    if (slot === "dashboard") {
      state.shopEquipped.theme = "";
    }

    if (slot === "effect") {
      state.shopEquipped.cosmetic = "";
    }

    showShopMessage(`${item.name} unequipped.`);
  } else {
    state.shopEquipped[slot] = id;

    if (slot === "dashboard") {
      state.shopEquipped.theme = id;
    }

    if (slot === "effect") {
      state.shopEquipped.cosmetic = id;
    }

    showShopMessage(`${item.name} equipped! ✨`);
  }

  saveState();
  applyShopAppearance();
  renderShop();
}

/* Apply purchased designs to the actual dashboard. */

function applyShopAppearance() {
  const skin = getShopItem(state.shopEquipped.skin);

  const dashboard = getShopItem(
    state.shopEquipped.dashboard ||
    state.shopEquipped.theme
  );

  const effect = getShopItem(
    state.shopEquipped.effect ||
    state.shopEquipped.cosmetic
  );

  // Keep both old and new theme attributes working.
  document.body.dataset.dashboardDesign =
    dashboard ? dashboard.id : "";

  document.body.dataset.shopTheme =
    dashboard ? dashboard.id : "";

  document.body.dataset.shopSkin =
    skin ? skin.id : "";

  document.body.dataset.starRewardEffect =
  effect ? effect.id : "";

// Celebration effects must not change the profile.
delete document.body.dataset.shopCosmetic;

  const profileAvatar = document.querySelector(".profile .avatar");

  if (profileAvatar) {
    profileAvatar.textContent = skin ? skin.icon : "🧑‍🎓";

    profileAvatar.title = [
      skin ? skin.name : "",
      dashboard ? dashboard.name : "",
      effect ? effect.name : ""
    ].filter(Boolean).join(" · ");
  }
}


/* Show the selected effect when Stars are earned. */

function triggerAchievementEffect(amount) {
  const effectId = state.shopEquipped.effect ||
    state.shopEquipped.cosmetic;

  if (!effectId) return;

  const effect = getShopItem(effectId);

  if (!effect || !state.shopOwned.includes(effectId)) return;

  let overlay = $("starRewardFx");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "starRewardFx";
    overlay.setAttribute("aria-hidden", "true");
    document.body.appendChild(overlay);
  }

  clearTimeout(overlay._cleanupTimeout);

  // THUNDER: Lightning strikes and reveals the reward.
  if (effectId === "cos_lightning") {
    overlay.innerHTML = `
      <div class="sq-thunder-scene">

        <div class="sq-thunder-flash"></div>

        <svg class="sq-thunder-bolt main-bolt"
          viewBox="0 0 100 100"
          preserveAspectRatio="none">
          <path d="
            M 58 -5
            L 37 30
            L 51 30
            L 24 67
            L 43 62
            L 34 105
            L 76 48
            L 57 51
            L 70 -5
            Z
          "/>
        </svg>

        <svg class="sq-thunder-bolt side-bolt"
          viewBox="0 0 100 100"
          preserveAspectRatio="none">
          <path d="
            M 65 -5
            L 45 35
            L 59 34
            L 28 78
            L 50 70
            L 38 105
            L 82 44
            L 63 48
            L 78 -5
            Z
          "/>
        </svg>

        <div class="sq-thunder-impact"></div>

        <div class="sq-thunder-reward">
          <div class="sq-thunder-star">⭐</div>
          <div class="sq-thunder-amount">
            +${amount}
          </div>
          <div class="sq-thunder-label">
            STARS EARNED
          </div>
        </div>

      </div>
    `;

    overlay.className = "";
    void overlay.offsetWidth;
    overlay.classList.add("active", "cos_lightning");

    overlay._cleanupTimeout = setTimeout(() => {
      overlay.className = "";
      overlay.innerHTML = "";
    }, 3000);

    return;
  }

  // COSMIC PORTAL
  if (effectId === "cos_portal") {
    overlay.innerHTML = `
      <div class="sq-portal-scene">
        <div class="sq-portal-aura"></div>

        <div class="sq-portal">
          <div class="sq-portal-ring ring-one"></div>
          <div class="sq-portal-ring ring-two"></div>
          <div class="sq-portal-ring ring-three"></div>
          <div class="sq-portal-vortex"></div>
          <div class="sq-portal-core"></div>
        </div>

        <div class="sq-portal-flash"></div>

        <div class="star-effect-title">
          +${amount} ⭐
        </div>

        ${Array.from({ length: 24 }, (_, i) => `
          <span class="sq-portal-particle"
            style="
              --i:${i};
              --x:${(i * 41 + 7) % 100}%;
              --y:${(i * 29 + 13) % 100}%;
            ">✦</span>
        `).join("")}
      </div>
    `;

    overlay.className = "";
    void overlay.offsetWidth;
    overlay.classList.add("active", "cos_portal");

    overlay._cleanupTimeout = setTimeout(() => {
      overlay.className = "";
      overlay.innerHTML = "";
    }, 3800);

    return;
  }

  // ORIGINAL STANDARD EFFECTS
  const symbols = {
    cos_sparkle: "✨",
    cos_champion: "🏆"
  };

  const symbol = symbols[effectId] || "⭐";

  overlay.innerHTML = `
    <div class="star-effect-title">
      +${amount} ⭐
    </div>

    ${Array.from({ length: 12 }, (_, index) => `
      <span style="
        --i:${index};
        --x:${(index * 37) % 100}%;
        --y:${(index * 23) % 75}%;
      ">${symbol}</span>
    `).join("")}
  `;

  overlay.className = "";
  void overlay.offsetWidth;
  overlay.classList.add("active", effectId);
}


/* Category navigation. */
document.querySelectorAll("[data-shop-category]").forEach(button => {
  button.addEventListener("click", () => {
    currentShopCategory = button.dataset.shopCategory;
    renderShop();
  });
});

/* Initialize the Star Shop. */
renderShop();
applyShopAppearance();

/* =============== END STAR SHOP SYSTEM 2.0 =============== */

/* =========================================
   STUDYQUEST FRIENDS SYSTEM
========================================= */

const friendsSupabase = window.studyQuestSupabase;

let friendsCurrentUser = null;
let friendsData = [];
let friendsBusy = false;

function friendsStatus(message, isError = false) {
  const box = $("friendsStatus");
  if (!box) return;

  box.hidden = !message;
  box.textContent = message;
  box.className = isError ? "notice warn" : "notice good";
}

async function loadFriendsPage() {
  if (!friendsSupabase) {
    friendsStatus("Supabase connection unavailable.", true);
    return;
  }

  friendsStatus("Loading your learning circle...");

  try {
    const { data: userData, error: userError } =
      await friendsSupabase.auth.getUser();

    if (userError || !userData.user) {
      throw new Error("Please sign in again.");
    }

    friendsCurrentUser = userData.user;

    const { data, error } = await friendsSupabase.rpc(
      "get_studyquest_friend_data"
    );

    if (error) throw error;

    friendsData = data || [];

    renderFriendsPage();
    friendsStatus("");

  } catch (error) {
    console.error("Friends loading error:", error);
    friendsStatus(
      error.message || "Could not load your friends.",
      true
    );
  }
}

function renderFriendsPage() {
  const incoming = friendsData.filter(
    item => item.connection_type === "incoming"
  );

  const outgoing = friendsData.filter(
    item => item.connection_type === "outgoing"
  );

  const friends = friendsData.filter(
    item => item.connection_type === "friend"
  );

  $("incomingFriendCount").textContent = incoming.length;
  $("outgoingFriendCount").textContent = outgoing.length;
  $("friendCount").textContent = friends.length;

  $("incomingFriendRequests").innerHTML =
    incoming.length
      ? incoming.map(item => `
          <div class="list-item">
            <div>
              <strong>${escapeHTML(item.display_name)}</strong>
              <div class="muted smalltext">
                @${escapeHTML(item.username)}
              </div>
            </div>
            <div class="row">
              <button class="btn small"
                data-friend-action="accept"
                data-request-id="${escapeHTML(item.request_id)}">
                Accept
              </button>
              <button class="btn ghost small"
                data-friend-action="reject"
                data-request-id="${escapeHTML(item.request_id)}">
                Reject
              </button>
            </div>
          </div>
        `).join("")
      : '<div class="empty">No incoming requests.</div>';

  $("outgoingFriendRequests").innerHTML =
    outgoing.length
      ? outgoing.map(item => `
          <div class="list-item">
            <div>
              <strong>${escapeHTML(item.display_name)}</strong>
              <div class="muted smalltext">
                @${escapeHTML(item.username)}
              </div>
            </div>
            <span class="pill">Pending</span>
          </div>
        `).join("")
      : '<div class="empty">No pending requests.</div>';

  $("friendList").innerHTML =
    friends.length
      ? friends.map(item => `
          <div class="list-item">
            <div>
              <strong>💜 ${escapeHTML(item.display_name)}</strong>
              <div class="muted smalltext">
                @${escapeHTML(item.username)}
              </div>
            </div>
            <span class="pill">Friend</span>
          </div>
        `).join("")
      : '<div class="empty">Your learning circle is waiting for you.</div>';
}

async function searchStudyQuestFriends() {
  const input = $("friendSearchInput");
  const results = $("friendSearchResults");

  const query = input.value.trim().toLowerCase();

  if (!/^[a-z0-9_]{3,24}$/.test(query)) {
    results.innerHTML =
      '<div class="empty">Enter 3–24 valid username characters.</div>';
    return;
  }

  results.innerHTML =
    '<div class="empty">Searching learners...</div>';

  try {
    const { data, error } = await friendsSupabase.rpc(
      "search_studyquest_users",
      { search_text: query }
    );

    if (error) throw error;

    if (!data || !data.length) {
      results.innerHTML =
        '<div class="empty">No learners found.</div>';
      return;
    }

    results.innerHTML = data.map(user => {
      const existing = friendsData.find(
        item => item.user_id === user.user_id
      );

      let action = "";

      if (existing?.connection_type === "friend") {
        action = '<span class="pill">Already friends</span>';
      } else if (existing?.connection_type === "outgoing") {
        action = '<span class="pill">Request pending</span>';
      } else if (existing?.connection_type === "incoming") {
        action = '<span class="pill">Request received</span>';
      } else {
        action = `
          <button class="btn small"
            data-friend-action="send"
            data-user-id="${escapeHTML(user.user_id)}">
            Add friend
          </button>
        `;
      }

      return `
        <div class="list-item">
          <div>
            <strong>${escapeHTML(user.display_name)}</strong>
            <div class="muted smalltext">
              @${escapeHTML(user.username)}
            </div>
          </div>
          ${action}
        </div>
      `;
    }).join("");

  } catch (error) {
    console.error("Friend search error:", error);
    results.innerHTML =
      '<div class="empty">Search failed. Please try again.</div>';
  }
}

async function sendStudyQuestFriendRequest(userId) {
  if (friendsBusy) return;

  friendsBusy = true;

  try {
    const { error } = await friendsSupabase
      .from("friend_requests")
      .insert({
        from_user: friendsCurrentUser.id,
        to_user: userId
      });

    if (error) throw error;

    showToast("💜 Friend request sent!");
    await loadFriendsPage();
    await searchStudyQuestFriends();

  } catch (error) {
    console.error("Friend request error:", error);
    friendsStatus(
      error.message || "Could not send friend request.",
      true
    );
  } finally {
    friendsBusy = false;
  }
}

async function respondToStudyQuestFriendRequest(
  requestId,
  response
) {
  if (friendsBusy) return;

  friendsBusy = true;

  try {
    const { error } = await friendsSupabase
      .from("friend_requests")
      .update({ status: response })
      .eq("id", requestId);

    if (error) throw error;

    showToast(
      response === "accepted"
        ? "💜 Friend request accepted!"
        : "Friend request declined."
    );

    await loadFriendsPage();

  } catch (error) {
    console.error("Friend response error:", error);
    friendsStatus(
      error.message || "Could not update friend request.",
      true
    );
  } finally {
    friendsBusy = false;
  }
}

$("friendSearchButton").addEventListener(
  "click",
  searchStudyQuestFriends
);

$("friendSearchInput").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    searchStudyQuestFriends();
  }
});

$("page-friends").addEventListener("click", event => {
  const button = event.target.closest("[data-friend-action]");
  if (!button || button.disabled) return;

  const action = button.dataset.friendAction;

  if (action === "send") {
    sendStudyQuestFriendRequest(button.dataset.userId);
  }

  if (action === "accept" || action === "reject") {
    respondToStudyQuestFriendRequest(
      button.dataset.requestId,
      action === "accept" ? "accepted" : "rejected"
    );
  }
});

/* END STUDYQUEST FRIENDS SYSTEM */
/* =========================================
   STUDYQUEST ACCOUNT DELETION
========================================= */

const deleteAccountButton = $("deleteAccountButton");

if (deleteAccountButton) {
  deleteAccountButton.addEventListener("click", async () => {
    const password = $("deleteAccountPassword").value;
    const confirmation = $("deleteAccountConfirmation").value.trim();
    const eraseProgress = $("deleteLocalProgress").checked;
    const status = $("deleteAccountStatus");

    if (!password) {
      status.textContent = "Please enter your current password.";
      return;
    }

    if (confirmation !== "DELETE") {
      status.textContent = 'Please type DELETE exactly to confirm.';
      return;
    }

    const supabase = window.studyQuestSupabase;

    if (!supabase) {
      status.textContent = "Supabase connection unavailable.";
      return;
    }

    if (!window.confirm(
      "Are you absolutely sure? Your account and shared conversations will be permanently deleted."
    )) {
      return;
    }

    deleteAccountButton.disabled = true;
    deleteAccountButton.textContent = "Deleting account...";
    status.textContent = "Verifying your account...";

    try {
      // Capture the user ID before the server deletes the account.
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session?.user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const userId = sessionData.session.user.id;

      const { data, error } = await supabase.functions.invoke(
        "studyquest-delete-account",
        {
          body: {
            password: password,
            confirmation: confirmation
          }
        }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error(data?.error || "Account deletion failed.");
      }

      // Only erase this account's local progress if requested.
      if (eraseProgress) {
        localStorage.removeItem(
          "studyquest_neon_v1_user_" + userId
        );
      }

      status.textContent = "Account deleted. Returning to the login screen...";

      // Clear the local login session.
      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch (_) {
        // The account may already have been deleted on the server.
      }

      window.location.reload();

    } catch (error) {
      console.error("Account deletion error:", error);

      status.textContent =
        error.message || "Something went wrong. Please try again.";

      deleteAccountButton.disabled = false;
      deleteAccountButton.textContent = "Permanently Delete My Account";
    }
  });
}

/* END STUDYQUEST ACCOUNT DELETION */
