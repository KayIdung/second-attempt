let birthdays = [
  {
    name: "Kay Idung",
    birthDate: "2002-06-26",
    photo: "kay.jpg"
  }
];

const dayMs = 24 * 60 * 60 * 1000;
const defaultTheme = {
  pink: "#ff5fa2",
  green: "#20c57a"
};

const refs = {
  heroPhoto: document.getElementById("heroPhoto"),
  heroName: document.getElementById("heroName"),
  heroTurning: document.getElementById("heroTurning"),
  heroDate: document.getElementById("heroDate"),
  daysValue: document.getElementById("daysValue"),
  hoursValue: document.getElementById("hoursValue"),
  minutesValue: document.getElementById("minutesValue"),
  secondsValue: document.getElementById("secondsValue"),
  birthdayList: document.getElementById("birthdayList"),
  startButton: document.getElementById("startCountdownBtn"),
  createForm: document.getElementById("createForm"),
  newName: document.getElementById("newName"),
  newBirthDate: document.getElementById("newBirthDate"),
  newPhotoFile: document.getElementById("newPhotoFile"),
  pinkColor: document.getElementById("pinkColor"),
  greenColor: document.getElementById("greenColor"),
  resetTheme: document.getElementById("resetTheme")
};

const state = {
  minuteStamp: null,
  activeName: "",
  selectedIds: new Set()
};

function personId(person) {
  return `${person.name}-${person.birthDate}`.toLowerCase().replace(/\s+/g, "-");
}

function startOfToday(now) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function nextBirthdayInfo(person, now) {
  const born = new Date(`${person.birthDate}T00:00:00`);
  const month = born.getMonth();
  const day = born.getDate();

  let next = new Date(now.getFullYear(), month, day);
  if (next < startOfToday(now)) {
    next = new Date(now.getFullYear() + 1, month, day);
  }

  const turningAge = next.getFullYear() - born.getFullYear();
  const daysRemaining = Math.ceil((next - startOfToday(now)) / dayMs);

  return {
    ...person,
    id: personId(person),
    nextBirthday: next,
    turningAge,
    daysRemaining,
    msRemaining: Math.max(0, next - now)
  };
}

function buildSortedBirthdays(now) {
  return birthdays
    .map((person) => nextBirthdayInfo(person, now))
    .sort((a, b) => a.nextBirthday - b.nextBirthday);
}

function formatDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });
}

function toTimeParts(msLeft) {
  const totalSeconds = Math.floor(msLeft / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

function popValue(el) {
  el.classList.remove("is-popping");
  void el.offsetWidth;
  el.classList.add("is-popping");
}

function setValue(el, value) {
  const text = String(value);
  if (el.textContent !== text) {
    el.textContent = text;
    popValue(el);
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Image read failed"));
    reader.readAsDataURL(file);
  });
}

function renderHero(nextPerson) {
  refs.heroPhoto.src = nextPerson.photo;
  refs.heroPhoto.alt = `${nextPerson.name} profile photo`;
  refs.heroName.textContent = nextPerson.name;
  refs.heroTurning.textContent = `Turning ${nextPerson.turningAge}`;
  refs.heroDate.textContent = formatDate(nextPerson.nextBirthday);

  const time = toTimeParts(nextPerson.msRemaining);
  setValue(refs.daysValue, time.days);
  setValue(refs.hoursValue, time.hours.toString().padStart(2, "0"));
  setValue(refs.minutesValue, time.minutes.toString().padStart(2, "0"));
  setValue(refs.secondsValue, time.seconds.toString().padStart(2, "0"));
}

function renderBirthdayCards(items) {
  refs.birthdayList.innerHTML = items
    .map(
      (person, index) => {
        const isLive = state.selectedIds.has(person.id);
        const live = toTimeParts(person.msRemaining);

        return `
        <article class="bday-card ${isLive ? "is-live" : ""}" data-person-id="${person.id}" tabindex="0" role="button" aria-pressed="${isLive}">
          <img class="bday-photo" src="${person.photo}" alt="${person.name} profile photo" />
          <div>
            <h3 class="bday-name">${person.name}</h3>
            <p class="bday-meta">Turning ${person.turningAge}</p>
            <p class="bday-days">
              <span class="pop-number" style="animation-delay:${index * 80}ms">${person.daysRemaining}</span>
              day${person.daysRemaining === 1 ? "" : "s"} left
            </p>
            ${
              isLive
                ? `<p class="card-live-countdown">
                    <strong>${live.days}</strong>d
                    <strong>${live.hours.toString().padStart(2, "0")}</strong>h
                    <strong>${live.minutes.toString().padStart(2, "0")}</strong>m
                    <strong>${live.seconds.toString().padStart(2, "0")}</strong>s
                  </p>`
                : `<p class="card-live-hint">Click card to run live countdown</p>`
            }
          </div>
        </article>
      `;
      }
    )
    .join("");
}

function saveTheme(pink, green) {
  localStorage.setItem("kay-theme", JSON.stringify({ pink, green }));
}

function applyTheme(pink, green) {
  document.documentElement.style.setProperty("--pink-500", pink);
  document.documentElement.style.setProperty("--green-500", green);
  document.documentElement.style.setProperty("--green-700", green);
}

function loadTheme() {
  const raw = localStorage.getItem("kay-theme");
  if (!raw) {
    refs.pinkColor.value = defaultTheme.pink;
    refs.greenColor.value = defaultTheme.green;
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    const pink = parsed.pink || defaultTheme.pink;
    const green = parsed.green || defaultTheme.green;
    refs.pinkColor.value = pink;
    refs.greenColor.value = green;
    applyTheme(pink, green);
  } catch {
    refs.pinkColor.value = defaultTheme.pink;
    refs.greenColor.value = defaultTheme.green;
  }
}

function attachEvents() {
  refs.startButton.addEventListener("click", () => {
    popValue(refs.daysValue);
    popValue(refs.hoursValue);
    popValue(refs.minutesValue);
    popValue(refs.secondsValue);
    refs.startButton.textContent = "Countdown Running";
    refs.startButton.disabled = true;
  });

  refs.birthdayList.addEventListener("click", (event) => {
    const card = event.target.closest(".bday-card");
    if (!card) {
      return;
    }

    const id = card.dataset.personId;
    if (!id) {
      return;
    }

    if (state.selectedIds.has(id)) {
      state.selectedIds.delete(id);
    } else {
      state.selectedIds.add(id);
    }
    tick(true);
  });

  refs.birthdayList.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    const card = event.target.closest(".bday-card");
    if (!card) {
      return;
    }

    event.preventDefault();
    card.click();
  });

  refs.createForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const selectedFile = refs.newPhotoFile.files && refs.newPhotoFile.files[0];
    if (!selectedFile) {
      return;
    }

    const photoDataUrl = await readFileAsDataUrl(selectedFile);
    birthdays.push({
      name: refs.newName.value.trim(),
      birthDate: refs.newBirthDate.value,
      photo: photoDataUrl
    });

    refs.createForm.reset();
    tick(true);
  });

  refs.pinkColor.addEventListener("input", () => {
    const pink = refs.pinkColor.value;
    const green = refs.greenColor.value;
    applyTheme(pink, green);
    saveTheme(pink, green);
  });

  refs.greenColor.addEventListener("input", () => {
    const pink = refs.pinkColor.value;
    const green = refs.greenColor.value;
    applyTheme(pink, green);
    saveTheme(pink, green);
  });

  refs.resetTheme.addEventListener("click", () => {
    refs.pinkColor.value = defaultTheme.pink;
    refs.greenColor.value = defaultTheme.green;
    applyTheme(defaultTheme.pink, defaultTheme.green);
    saveTheme(defaultTheme.pink, defaultTheme.green);
  });
}

function tick(forceCards = false) {
  const now = new Date();
  const sorted = buildSortedBirthdays(now);
  const next = sorted[0];

  renderHero(next);

  const currentMinute = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}-${now.getMinutes()}`;
  if (
    forceCards ||
    state.selectedIds.size > 0 ||
    state.minuteStamp !== currentMinute ||
    state.activeName !== next.name
  ) {
    state.minuteStamp = currentMinute;
    state.activeName = next.name;
    renderBirthdayCards(sorted);
  }
}

function init() {
  loadTheme();
  attachEvents();
  tick(true);
  setInterval(() => tick(false), 1000);
}

init();
