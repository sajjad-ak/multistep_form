const STORAGE_KEY = "multiStepFormDraft";

const form = document.querySelector("#multiStepForm");
const steps = Array.from(document.querySelectorAll(".form-step"));
const markers = Array.from(document.querySelectorAll(".step-marker"));
const progressBar = document.querySelector("#progressBar");
const progressPercent = document.querySelector("#progressPercent");
const stepLabel = document.querySelector("#stepLabel");
const prevButton = document.querySelector("#prevButton");
const nextButton = document.querySelector("#nextButton");
const submitButton = document.querySelector("#submitButton");
const clearButton = document.querySelector("#clearButton");
const summaryGrid = document.querySelector("#summaryGrid");
const saveStatus = document.querySelector("#saveStatus");
const successMessage = document.querySelector("#successMessage");

const labels = {
  fullName: "Full name",
  birthDate: "Date of birth",
  role: "Role",
  email: "Email",
  phone: "Phone",
  city: "City",
  startDate: "Start date",
  workMode: "Work mode",
  note: "Short note"
};

let currentStep = 0;
let saveTimer;

function getFields() {
  return Array.from(form.elements).filter((field) => field.name);
}

function setSaveStatus(text) {
  saveStatus.textContent = text;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(date);
}

function getFormData() {
  return getFields().reduce((data, field) => {
    data[field.name] = field.value.trim();
    return data;
  }, {});
}

function saveDraft() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
    currentStep,
    values: getFormData()
  }));
  setSaveStatus("Saved");
}

function scheduleSave() {
  setSaveStatus("Saving");
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(saveDraft, 350);
}

function loadDraft() {
  const rawDraft = window.localStorage.getItem(STORAGE_KEY);
  if (!rawDraft) return;

  try {
    const draft = JSON.parse(rawDraft);
    Object.entries(draft.values || {}).forEach(([name, value]) => {
      const field = form.elements[name];
      if (field) field.value = value;
    });
    currentStep = Math.min(Number(draft.currentStep) || 0, steps.length - 1);
    setSaveStatus("Draft loaded");
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

function clearFieldError(field) {
  const wrapper = field.closest("label");
  const error = wrapper?.querySelector(".field-error");
  wrapper?.classList.remove("invalid");
  if (error) error.textContent = "";
}

function showFieldError(field) {
  const wrapper = field.closest("label");
  const error = wrapper?.querySelector(".field-error");
  wrapper?.classList.add("invalid");

  if (!error) return;
  if (field.validity.valueMissing) {
    error.textContent = "This field is required.";
  } else if (field.validity.typeMismatch) {
    error.textContent = "Enter a valid value.";
  } else {
    error.textContent = "Please check this field.";
  }
}

function validateStep(stepIndex, shouldFocus = true) {
  const fields = Array.from(steps[stepIndex].querySelectorAll("input, select, textarea"));
  let isValid = true;

  fields.forEach((field) => {
    clearFieldError(field);
    if (!field.checkValidity()) {
      showFieldError(field);
      isValid = false;
    }
  });

  if (!isValid && shouldFocus) {
    const firstInvalid = fields.find((field) => !field.checkValidity());
    firstInvalid?.focus();
  }

  return isValid;
}

function renderSummary() {
  const data = getFormData();
  summaryGrid.innerHTML = "";

  Object.entries(labels).forEach(([key, label]) => {
    const value = key.toLowerCase().includes("date") ? formatDate(data[key]) : data[key];
    const item = document.createElement("article");
    const labelElement = document.createElement("p");
    const valueElement = document.createElement("p");

    item.className = "summary-item";
    labelElement.className = "summary-label";
    valueElement.className = "summary-value";
    labelElement.textContent = label;
    valueElement.textContent = value || "Not provided";
    item.append(labelElement, valueElement);
    summaryGrid.appendChild(item);
  });
}

function updateUi(previousStep = currentStep) {
  const goingBack = currentStep < previousStep;

  steps.forEach((step, index) => {
    step.classList.toggle("active", index === currentStep);
    step.classList.toggle("leaving-left", goingBack && index === previousStep);
  });

  markers.forEach((marker, index) => {
    marker.classList.toggle("active", index === currentStep);
    marker.classList.toggle("complete", index < currentStep);
  });

  const percent = Math.round(((currentStep + 1) / steps.length) * 100);
  progressBar.style.width = `${percent}%`;
  progressPercent.textContent = `${percent}%`;
  stepLabel.textContent = `Step ${currentStep + 1} of ${steps.length}`;

  prevButton.disabled = currentStep === 0;
  nextButton.classList.toggle("hide", currentStep === steps.length - 1);
  submitButton.classList.toggle("visible", currentStep === steps.length - 1);

  if (currentStep === steps.length - 1) {
    renderSummary();
  }
}

function goToStep(nextStep) {
  if (nextStep === currentStep) return;
  const previousStep = currentStep;
  currentStep = Math.max(0, Math.min(nextStep, steps.length - 1));
  updateUi(previousStep);
  scheduleSave();
}

nextButton.addEventListener("click", () => {
  if (validateStep(currentStep)) {
    goToStep(currentStep + 1);
  }
});

prevButton.addEventListener("click", () => {
  goToStep(currentStep - 1);
});

clearButton.addEventListener("click", () => {
  form.reset();
  getFields().forEach(clearFieldError);
  window.localStorage.removeItem(STORAGE_KEY);
  successMessage.classList.remove("visible");
  successMessage.textContent = "";
  currentStep = 0;
  updateUi();
  setSaveStatus("Cleared");
});

form.addEventListener("input", (event) => {
  if (event.target.name) {
    clearFieldError(event.target);
    scheduleSave();
  }
});

form.addEventListener("change", (event) => {
  if (event.target.name) {
    clearFieldError(event.target);
    scheduleSave();
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const allValid = steps.slice(0, -1).every((_, index) => validateStep(index, false));
  if (!allValid) {
    const invalidStep = steps.findIndex((step) => step.querySelector(":invalid"));
    const stepToShow = Math.max(0, invalidStep);
    goToStep(stepToShow);
    validateStep(stepToShow);
    return;
  }

  renderSummary();
  window.localStorage.removeItem(STORAGE_KEY);
  setSaveStatus("Submitted");
  successMessage.textContent = "Submission received. Your draft has been cleared.";
  successMessage.classList.add("visible");
});

loadDraft();
updateUi();
