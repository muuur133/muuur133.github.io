import { initializeApp } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-analytics.js";
import {
  getAuth,
  GithubAuthProvider,
  GoogleAuthProvider,
  signInWithRedirect,
  signInWithPopup,
  getRedirectResult,
  onAuthStateChanged,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink
} from "https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.1.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBqnrIPnoMm8ZQKP8iPgW1jpQdzWtYBLb8",
    authDomain: "muuur1242.firebaseapp.com",
    projectId: "muuur1242",
    storageBucket: "muuur1242.firebasestorage.app",
    messagingSenderId: "594721313944",
    appId: "1:594721313944:web:e4792dc4198f6583d1aced",
    measurementId: "G-DHLKG8FFLM"
    // databaseURL больше не нужен
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

// ================= ВХОД ЧЕРЕЗ ПРОВАЙДЕРОВ (РЕДИРЕКТ) =================

function loginWithProvider(provider, providerName) {
  signInWithRedirect(auth, provider)
    .catch((error) => {
      console.error(`КОД ОШИБКИ (${providerName} redirect):`, error.code);
      console.error(`Ошибка входа через ${providerName}:`, error.code, error.message);
    });
}

// ================= ВХОД ЧЕРЕЗ GITHUB: POPUP ИЛИ REDIRECT =================

document.getElementById("github-login-btn")?.addEventListener("click", async () => {
  const modeSelect = document.getElementById("github-login-mode");
  const mode = modeSelect ? modeSelect.value : "redirect";
  const provider = new GithubAuthProvider();

  if (mode === "popup") {
    try {
      const result = await signInWithPopup(auth, provider);
      console.log("Вход через GitHub (popup) выполнен:", result.user);
    } catch (error) {
      console.error("КОД ОШИБКИ (GitHub popup):", error.code);
      console.error("Ошибка входа через GitHub (popup):", error.code, error.message);

      switch (error.code) {
        case "auth/popup-blocked":
          alert("Браузер заблокировал всплывающее окно. Разрешите popup для сайта или выберите «Без всплывающего окна».");
          break;
        case "auth/popup-closed-by-user":
          break;
        case "auth/cancelled-popup-request":
          break;
        case "auth/operation-not-allowed":
          alert("GitHub-провайдер не включён в Firebase Console → Authentication → Sign-in method.");
          break;
        case "auth/unauthorized-domain":
          alert("Домен не авторизован в Firebase Console → Authentication → Sign-in method → Authorized domains.");
          break;
        default:
          alert("Ошибка входа: " + error.code + " — " + error.message);
      }
    }
  } else {
    signInWithRedirect(auth, provider).catch((error) => {
      console.error("КОД ОШИБКИ (GitHub redirect):", error.code);
      console.error("Ошибка входа через GitHub (redirect):", error.code, error.message);
      alert("Ошибка входа: " + error.code + " — " + error.message);
    });
  }
});

const githubModeSelect = document.getElementById("github-login-mode");
if (githubModeSelect) {
  const saved = localStorage.getItem("githubLoginMode");
  if (saved === "popup" || saved === "redirect") githubModeSelect.value = saved;

  githubModeSelect.addEventListener("change", () => {
    localStorage.setItem("githubLoginMode", githubModeSelect.value);
  });
}

// ================= ВХОД ЧЕРЕЗ GOOGLE (РЕДИРЕКТ) =================

document.getElementById("google-login-btn")?.addEventListener("click", () => {
  loginWithProvider(new GoogleAuthProvider(), "Google");
});

getRedirectResult(auth)
  .then((result) => {
    if (result) {
      console.log("Вход после редиректа выполнен:", result.user);
    }
  })
  .catch((error) => {
    console.error("КОД ОШИБКИ (getRedirectResult):", error.code);
    console.error("Ошибка после редиректа:", error.code, error.message);
    alert("Ошибка после редиректа: " + error.code + " — " + error.message);
  });

// ================= ПАНЕЛЬ EMAIL =================

const emailToggleBtn = document.getElementById("email-toggle-btn");
const emailPanel = document.getElementById("email-panel");

if (emailToggleBtn && emailPanel) {
  emailToggleBtn.addEventListener("click", () => {
    emailPanel.classList.toggle("open");
  });
}

const emailInput = document.getElementById("email-link-input");
const passwordInput = document.getElementById("password-input");
const emailMsg = document.getElementById("email-panel-msg");

const emailBackBtn = document.getElementById("email-back-btn");
if (emailBackBtn && emailPanel) {
  emailBackBtn.addEventListener("click", () => {
    emailPanel.classList.remove("open");
    if (emailMsg) emailMsg.textContent = "";
  });
}

document.getElementById("email-register-btn")?.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    emailMsg.textContent = "Введите email и пароль";
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    emailMsg.textContent = "Аккаунт создан! Теперь можно войти.";
    console.log("Зарегистрирован:", userCredential.user);
  } catch (error) {
    console.error("КОД ОШИБКИ (register):", error.code);
    emailMsg.textContent = "Ошибка: " + error.code + " — " + error.message;
  }
});

document.getElementById("email-password-login-btn")?.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    emailMsg.textContent = "Введите email и пароль";
    return;
  }

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    console.log("Вход по паролю выполнен:", userCredential.user);
  } catch (error) {
    console.error("КОД ОШИБКИ (email login):", error.code);
    emailMsg.textContent = "Ошибка: " + error.code + " — " + error.message;
  }
});

// ================= ВХОД БЕЗ ПАРОЛЯ (EMAIL LINK) =================

document.getElementById("passwordless-btn")?.addEventListener("click", async () => {
  const email = emailInput.value.trim();

  if (!email) {
    emailMsg.textContent = "Введите email";
    return;
  }

  const actionCodeSettings = {
    url: "https://muuur133.github.io/",
    handleCodeInApp: true
  };

  try {
    await sendSignInLinkToEmail(auth, email, actionCodeSettings);
    window.localStorage.setItem("emailForSignIn", email);
    emailMsg.textContent = "Ссылка для входа отправлена! Проверьте почту.";
    console.log("Ссылка отправлена на:", email);
  } catch (error) {
    console.error("КОД ОШИБКИ (passwordless send):", error.code);
    emailMsg.textContent = "Ошибка: " + error.code + " — " + error.message;
  }
});

if (isSignInWithEmailLink(auth, window.location.href)) {
  let email = window.localStorage.getItem("emailForSignIn");

  if (!email) {
    email = window.prompt("Подтвердите ваш Email для входа");
  }

  if (email) {
    signInWithEmailLink(auth, email, window.location.href)
      .then((result) => {
        window.localStorage.removeItem("emailForSignIn");
        console.log("Вход по ссылке выполнен:", result.user);
      })
      .catch((error) => {
        console.error("КОД ОШИБКИ (passwordless signIn):", error.code);
        alert("Ошибка входа по ссылке: " + error.code + " — " + error.message);
      });
  }
}

// ================= ВЫХОД =================

document.getElementById("logout-btn")?.addEventListener("click", () => {
  signOut(auth)
    .then(() => console.log("Пользователь вышел"))
    .catch((error) => {
      console.error("КОД ОШИБКИ (logout):", error.code);
    });
});

// ================= БАЗА ДАННЫХ (FIRESTORE) =================

const itemsList = document.getElementById("items-list");
const addForm = document.getElementById("add-form");

// Храним отписку от onSnapshot, чтобы не накапливать слушатели
let unsubscribeItems = null;

onAuthStateChanged(auth, (user) => {
  if (user) {
    document.body.classList.add("logged-in");
    console.log("Авторизован:", user.uid);
    loadItems();
  } else {
    document.body.classList.remove("logged-in");
    if (itemsList) itemsList.innerHTML = "";
    if (emailPanel) emailPanel.classList.remove("open");

    // Отписываемся от слушателя при выходе
    if (unsubscribeItems) {
      unsubscribeItems();
      unsubscribeItems = null;
    }
  }
});

function loadItems() {
  if (!itemsList) return;

  // Отписываемся от предыдущего слушателя перед новой подпиской
  if (unsubscribeItems) {
    unsubscribeItems();
    unsubscribeItems = null;
  }

  const q = query(collection(db, "items"), orderBy("createdAt", "desc"));

  unsubscribeItems = onSnapshot(
    q,
    (snapshot) => {
      itemsList.innerHTML = "";

      if (snapshot.empty) {
        itemsList.innerHTML = "<li>Пока нет записей</li>";
        return;
      }

      snapshot.forEach((docSnap) => {
        const item = docSnap.data();
        const li = document.createElement("li");
        // createdAt может быть null сразу после добавления — просто показываем поля
        li.textContent = `${item.name}: ${item.desc}`;
        itemsList.appendChild(li);
      });
    },
    (error) => {
      console.error("КОД ОШИБКИ (onSnapshot):", error.code);
      console.error("Ошибка чтения из Firestore:", error);
    }
  );
}

if (addForm) {
  addForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("item-name").value;
    const desc = document.getElementById("item-desc").value;

    try {
      await addDoc(collection(db, "items"), {
        name: name,
        desc: desc,
        author: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
      console.log("Запись добавлена");
      addForm.reset();
    } catch (error) {
      console.error("КОД ОШИБКИ (add item):", error.code);
      console.error("Ошибка добавления:", error);
    }
  });
}
