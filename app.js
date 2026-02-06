"use strict";

// ---------- Helpers ----------
const $ = (sel) => document.querySelector(sel);

function safeText(value) {
  // basic client-side sanitization (still MUST validate server-side later)
  return String(value ?? "").replace(/[<>]/g, "");
}

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// ---------- Mobile nav ----------
const navToggle = $("#navToggle");
const navLinks = $("#navLinks");

navToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("show");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

// close menu when clicking a link (mobile)
navLinks.addEventListener("click", (e) => {
  if (e.target.tagName === "A" && navLinks.classList.contains("show")) {
    navLinks.classList.remove("show");
    navToggle.setAttribute("aria-expanded", "false");
  }
});

// ---------- Booking logic (LocalStorage demo) ----------
const form = $("#bookingForm");
const recentBookingsEl = $("#recentBookings");
const clearBtn = $("#clearBookings");

const modal = $("#modal");
const modalText = $("#modalText");
const modalClose = $("#modalClose");

$("#year").textContent = new Date().getFullYear();

// set minimum date to today
const dateInput = $("#date");
dateInput.min = todayISO();

function getBookings() {
  try {
    return JSON.parse(localStorage.getItem("ccs_bookings") || "[]");
  } catch {
    return [];
  }
}

function setBookings(bookings) {
  localStorage.setItem("ccs_bookings", JSON.stringify(bookings));
}

function showError(fieldName, message) {
  const el = document.querySelector(`[data-error-for="${fieldName}"]`);
  if (el) el.textContent = message || "";
}

function clearErrors() {
  document.querySelectorAll(".error").forEach((e) => (e.textContent = ""));
}

function validate(data) {
  let ok = true;

  // Name
  if (!data.name || data.name.length < 3) {
    showError("name", "Please enter your full name (min 3 characters).");
    ok = false;
  }

  // Phone (simple MY-friendly check: digits 9-12)
  const phoneDigits = data.phone.replace(/\D/g, "");
  if (phoneDigits.length < 9 || phoneDigits.length > 12) {
    showError("phone", "Please enter a valid phone number (digits only).");
    ok = false;
  }

  // Email
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email);
  if (!emailOk) {
    showError("email", "Please enter a valid email address.");
    ok = false;
  }

  // Car
  if (!data.car || data.car.length < 2) {
    showError("car", "Please enter your car model.");
    ok = false;
  }

  // Selects
  ["service", "pickup", "date", "time"].forEach((k) => {
    if (!data[k]) {
      showError(k, "This field is required.");
      ok = false;
    }
  });

  // Date must be today or later
  if (data.date && data.date < todayISO()) {
    showError("date", "Please choose today or a future date.");
    ok = false;
  }

  return ok;
}

function renderRecent() {
  const bookings = getBookings().slice(-5).reverse();

  if (bookings.length === 0) {
    recentBookingsEl.innerHTML =
      `<tr><td colspan="4" class="muted">No bookings yet.</td></tr>`;
    return;
  }

  recentBookingsEl.innerHTML = bookings
    .map(
      (b) => `
      <tr>
        <td>${safeText(b.name)}</td>
        <td>${safeText(b.service)}</td>
        <td>${safeText(b.date)}</td>
        <td>${safeText(b.time)}</td>
      </tr>
    `
    )
    .join("");
}

function openModal(message) {
  modalText.textContent = message;
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
}

modalClose.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  clearErrors();

  const formData = new FormData(form);
  const data = {
    name: safeText(formData.get("name")).trim(),
    phone: safeText(formData.get("phone")).trim(),
    email: safeText(formData.get("email")).trim(),
    car: safeText(formData.get("car")).trim(),
    service: safeText(formData.get("service")).trim(),
    pickup: safeText(formData.get("pickup")).trim(),
    date: safeText(formData.get("date")).trim(),
    time: safeText(formData.get("time")).trim(),
    notes: safeText(formData.get("notes")).trim(),
    createdAt: new Date().toISOString(),
  };

  if (!validate(data)) return;

  const bookings = getBookings();
  bookings.push(data);
  setBookings(bookings);

  renderRecent();

  openModal(
    `Thanks ${data.name}! Your ${data.service} booking is confirmed for ${data.date} at ${data.time}.`
  );

  form.reset();
  dateInput.min = todayISO();
});

clearBtn.addEventListener("click", () => {
  localStorage.removeItem("ccs_bookings");
  renderRecent();
  openModal("Demo bookings cleared.");
});

// first load
renderRecent();
