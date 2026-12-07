
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_KEY } from "./supabase-config.js";
// ===================================
// Supabase接続設定
// ===================================

const supabase = createClient(SUPABASE_URL,SUPABASE_KEY);

// ===================================
// HTML要素
// ===================================

const $ = (id) => document.getElementById(id);

const authSection = $("auth-section");
const appSection = $("app-section");

const authForm = $("auth-form");
const emailInput = $("email");
const passwordInput = $("password");
const signupButton = $("signup-button");
const logoutButton = $("logout-button");
const authMessage = $("auth-message");

const userInfo = $("user-info");

const noteForm = $("note-form");
const noteTitle = $("note-title");
const noteBody = $("note-body");
const notesList = $("notes-list");
const editorHeading = $("editor-heading");
const saveButton = $("save-button");
const cancelButton = $("cancel-button");
const noteMessage = $("note-message");

// メモビューア
const noteViewer = $("note-viewer");
const viewerTitle = $("viewer-title");
const viewerBody = $("viewer-body");
const viewerDate = $("viewer-date");

const closeViewerButton = $("close-viewer");
const viewerEditButton = $("viewer-edit");
const viewerDeleteButton = $("viewer-delete");

let viewingNoteId = null;

// ===================================
// アプリの状態
// ===================================

let currentUser = null;
let editingNoteId = null;
let notes = [];

// ===================================
// 共通処理
// ===================================

function showAuthMessage(message) {
  authMessage.textContent = message;
}

function showNoteMessage(message) {
  noteMessage.textContent = message;
}

function updateUI(user) {
  currentUser = user;

  authSection.hidden = !!user;
  appSection.hidden = !user;

  userInfo.textContent = user
    ? `ログイン中: ${user.email}`
    : "";

  if (!user) {
    notes = [];
    notesList.replaceChildren();
    resetEditor();
  }
}

// ===================================
// メモ一覧の取得
// ===================================

async function loadNotes() {
  if (!currentUser) return;

  notesList.textContent = "読み込み中...";

  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    console.error(error);
    notesList.textContent = "メモの取得に失敗しました。";
    return;
  }

  notes = data;
  renderNotes();
}

// ===================================
// メモ一覧の描画
// ===================================


function renderNotes() {
  notesList.replaceChildren();

  if (notes.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-message";
    empty.textContent = "まだメモがありません。";
    notesList.append(empty);
    return;
  }

  for (const note of notes) {
    const card = document.createElement("article");
    card.className = "note-card";

    const titleButton = document.createElement("button");
    titleButton.className = "note-open-button";
    titleButton.textContent = note.title;

    titleButton.addEventListener("click", () => {
      openNote(note.id);
    });

    card.append(titleButton);
    notesList.append(card);
  }
}



// ===================================
// メモの全画面表示
// ===================================

function openNote(id) {
  const note = notes.find((item) => item.id === id);

  if (!note) return;

  viewingNoteId = id;

  viewerTitle.textContent = note.title;
  viewerBody.textContent = note.body;

  viewerDate.textContent =
    `更新: ${new Date(note.updated_at).toLocaleString("ja-JP")}`;

  noteViewer.showModal();
}

// ビューアを閉じる
closeViewerButton.addEventListener("click", () => {
  noteViewer.close();
});

// 編集ボタン
viewerEditButton.addEventListener("click", () => {
  if (!viewingNoteId) return;

  const id = viewingNoteId;
  noteViewer.close();

  editNote(id);
});

// 削除ボタン
viewerDeleteButton.addEventListener("click", async () => {
  if (!viewingNoteId) return;

  const id = viewingNoteId;

  noteViewer.close();

  await deleteNote(id);
});

// ===================================
// メモの新規作成・編集
// ===================================

async function saveNote(event) {
  event.preventDefault();

  if (!currentUser) return;

  const title = noteTitle.value.trim();
  const body = noteBody.value;

  if (!title) {
    showNoteMessage("タイトルを入力してください。");
    return;
  }

  saveButton.disabled = true;
  showNoteMessage("保存中...");

  let result;

  if (editingNoteId) {
    // 既存メモの更新
    result = await supabase
      .from("notes")
      .update({
        title,
        body
      })
      .eq("id", editingNoteId)
      .eq("user_id", currentUser.id);
  } else {
    // 新しいメモの作成
    result = await supabase
      .from("notes")
      .insert({
        user_id: currentUser.id,
        title,
        body
      });
  }

  saveButton.disabled = false;

  if (result.error) {
    console.error(result.error);
    showNoteMessage("保存に失敗しました。");
    return;
  }

  resetEditor();
  showNoteMessage("保存しました！");

  await loadNotes();
}

// ===================================
// メモの編集
// ===================================

function editNote(id) {
  const note = notes.find((item) => item.id === id);

  if (!note) return;

  editingNoteId = id;

  noteTitle.value = note.title;
  noteBody.value = note.body;

  editorHeading.textContent = "メモを編集";
  saveButton.textContent = "更新";
  cancelButton.hidden = false;

  showNoteMessage("");

  // 編集欄までスクロール
  noteForm.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  noteTitle.focus();
}

// ===================================
// メモの削除
// ===================================

async function deleteNote(id) {
  const confirmed = confirm(
    "このメモを削除してもよろしいですか？"
  );

  if (!confirmed || !currentUser) return;

  const { error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .eq("user_id", currentUser.id);

  if (error) {
    console.error(error);
    alert("削除に失敗しました。");
    return;
  }

  if (editingNoteId === id) {
    resetEditor();
  }

  await loadNotes();
}

// ===================================
// 入力欄の初期化
// ===================================

function resetEditor() {
  editingNoteId = null;

  noteForm.reset();

  editorHeading.textContent = "新しいメモ";
  saveButton.textContent = "保存";

  cancelButton.hidden = true;
}

// ===================================
// ログイン
// ===================================

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = emailInput.value;
  const password = passwordInput.value;

  showAuthMessage("ログイン中...");

  const { data, error } = await supabase.auth
    .signInWithPassword({
      email,
      password
    });

  if (error) {
    showAuthMessage(error.message);
    return;
  }

  updateUI(data.user);
  showAuthMessage("");

  await loadNotes();
});

// ===================================
// 新規登録
// ===================================

signupButton.addEventListener("click", async () => {
  const email = emailInput.value;
  const password = passwordInput.value;

  if (!email || !password) {
    showAuthMessage(
      "メールアドレスとパスワードを入力してください。"
    );
    return;
  }

  showAuthMessage("登録中...");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo:
        window.location.origin + window.location.pathname
    }
  });

  if (error) {
    showAuthMessage(error.message);
    return;
  }

  if (data.session) {
    updateUI(data.user);
    showAuthMessage("");
    await loadNotes();
  } else {
    showAuthMessage(
      "確認メールを送信しました。メールを確認してください。"
    );
  }
});

// ===================================
// ログアウト
// ===================================

logoutButton.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error(error);
    alert("ログアウトに失敗しました。");
    return;
  }

  updateUI(null);
});

// ===================================
// メモフォーム
// ===================================

noteForm.addEventListener("submit", saveNote);

cancelButton.addEventListener("click", () => {
  resetEditor();
  showNoteMessage("");
});

// ===================================
// ログイン状態の復元
// ===================================

// 認証状態の変化を監視
supabase.auth.onAuthStateChange((event, session) => {
  updateUI(session?.user ?? null);
});

// ページ読み込み時にログイン状態を確認
async function initialize() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.error(error);
    showAuthMessage("ログイン状態を確認できませんでした。");
    return;
  }

  if (data.session?.user) {
    updateUI(data.session.user);
    await loadNotes();
  }
}

initialize();