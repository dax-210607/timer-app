let USERS_DB = (function loadUsers() {
  const stored = localStorage.getItem('usersDB');
  if (stored) {
    return JSON.parse(stored);
  }
  return [
    { username: 'admin', password: 'password123' },
    { username: 'daksh', password: 'timer2026' },
    { username: 'guest', password: 'guest' }
  ];
})();

function saveUsersDB() {
  localStorage.setItem('usersDB', JSON.stringify(USERS_DB));
}

const loginScreen = document.getElementById('login-screen');
const loginForm = document.getElementById('login-form');
const loginUsername = document.getElementById('login-username');
const loginPassword = document.getElementById('login-password');
const loginError = document.getElementById('login-error');
const loginSubmitBtn = document.getElementById('login-submit-btn');
const appWrapper = document.getElementById('app-wrapper');

function checkSession() {
  const isLoggedIn = localStorage.getItem('isLoggedIn');

  if (isLoggedIn === 'true') {
    loginScreen.style.display = 'none';
    appWrapper.classList.remove('app-locked');
  }
}

function attemptLogin(event) {
  event.preventDefault();

  const enteredUser = loginUsername.value.trim();
  const enteredPass = loginPassword.value.trim();

  loginError.textContent = '';

  if (enteredUser === '' || enteredPass === '') {
    loginError.textContent = 'Please fill in both fields.';
    return;
  }

  const matchedUser = USERS_DB.find(function (user) {
    return user.username === enteredUser && user.password === enteredPass;
  });

  if (matchedUser) {
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('activeUser', matchedUser.username);
    loginScreen.classList.add('login-hidden');
    appWrapper.classList.remove('app-locked');
  } else {
    loginError.textContent = 'Invalid username or password. Try again.';
    loginError.style.animation = 'none';
    void loginError.offsetWidth;
    loginError.style.animation = 'fadeSlideIn 0.3s ease';
  }
}

loginForm.addEventListener('submit', attemptLogin);

const signupForm = document.getElementById('signup-form');
const signupUsername = document.getElementById('signup-username');
const signupPassword = document.getElementById('signup-password');
const signupConfirm = document.getElementById('signup-confirm');
const signupError = document.getElementById('signup-error');
const signupToggleBack = document.getElementById('signup-toggle-back');
const loginHintText = document.getElementById('login-hint-text');

function toggleAuthMode(event) {
  event.preventDefault();

  const loginVisible = !loginForm.classList.contains('hidden');

  if (loginVisible) {
    loginForm.classList.add('hidden');
    document.querySelector('.login-toggle').classList.add('hidden');
    loginHintText.classList.add('hidden');

    signupForm.classList.remove('hidden');
    signupToggleBack.classList.remove('hidden');

    document.querySelector('.login-title').textContent = 'Create Account';
    document.querySelector('.login-subtitle').textContent = 'Sign up for a new workspace';
  } else {
    signupForm.classList.add('hidden');
    signupToggleBack.classList.add('hidden');

    loginForm.classList.remove('hidden');
    document.querySelector('.login-toggle').classList.remove('hidden');
    loginHintText.classList.remove('hidden');

    document.querySelector('.login-title').textContent = 'Productivity Workspace';
    document.querySelector('.login-subtitle').textContent = 'Sign in to access your timer suite';
  }

  loginError.textContent = '';
  signupError.textContent = '';
  signupError.classList.remove('success-msg');
}


/**
 * handleSignup(event)
 * -------------------------------------------------------
 * Validates the sign-up form fields and, if valid, adds a
 * new user to USERS_DB + localStorage.  Then auto-switches
 * back to the login form so the user can sign in.
 */
function handleSignup(event) {
  event.preventDefault();

  const newUser = signupUsername.value.trim();
  const newPass = signupPassword.value.trim();
  const confirm = signupConfirm.value.trim();

  // Clear previous messages
  signupError.textContent = '';
  signupError.classList.remove('success-msg');

  // --- Validation Checks ---
  if (newUser === '' || newPass === '' || confirm === '') {
    signupError.textContent = 'Please fill in all fields.';
    return;
  }

  if (newUser.length < 3) {
    signupError.textContent = 'Username must be at least 3 characters.';
    return;
  }

  if (newPass.length < 4) {
    signupError.textContent = 'Password must be at least 4 characters.';
    return;
  }

  if (newPass !== confirm) {
    signupError.textContent = 'Passwords do not match.';
    return;
  }

  // Check if the username already exists in the database
  const exists = USERS_DB.find(function (u) {
    return u.username.toLowerCase() === newUser.toLowerCase();
  });

  if (exists) {
    signupError.textContent = 'That username is already taken.';
    return;
  }

  // --- All checks passed: create the account ---
  USERS_DB.push({ username: newUser, password: newPass });
  saveUsersDB(); // persist to localStorage

  // Show success message briefly, then auto-switch to login
  signupError.classList.add('success-msg');
  signupError.textContent = 'Account created! Switching to login...';

  // Clear signup fields
  signupUsername.value = '';
  signupPassword.value = '';
  signupConfirm.value = '';

  // After 1.5 seconds, switch back to login mode
  setTimeout(function () {
    // Simulate a click on the toggle to flip back
    toggleAuthMode(new Event('click'));
  }, 1500);
}

// Attach the sign-up handler to the signup form's submit event
signupForm.addEventListener('submit', handleSignup);


/**
 * handleLogout()
 * -------------------------------------------------------
 * Called when the user clicks the Logout button in the nav.
 * Clears the session from localStorage and hard-reloads the
 * page, which brings the login overlay back.
 */
function handleLogout() {
  // Remove session data (but keep usersDB so accounts persist)
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('activeUser');

  // Reload the page — the login screen will reappear because
  // checkSession() will find no 'isLoggedIn' key
  location.reload();
}

/* =============================================================
   1. STATE VARIABLES */

// ---- Pomodoro State ----
let pomoInterval = null;   // setInterval ID for the Pomodoro clock
let pomoRunning = false;  // true while the Pomodoro clock is ticking
let pomoSeconds = 25 * 60; // remaining seconds (default 25 min)
let pomoIsFocus = true;   // true = focus phase, false = rest phase
let pomoFocusMins = 25;     // user-chosen focus duration in minutes
let pomoRestMins = 5;      // user-chosen rest duration in minutes

// ---- Stopwatch State ----
let swInterval = null;   // setInterval ID for the stopwatch
let swRunning = false;  // true while the stopwatch is counting
let swElapsed = 0;      // total elapsed time in CENTISECONDS (1/100 s)
let swLapCount = 0;      // how many laps have been recorded
let swLapStart = 0;      // elapsed value at the start of the current lap

// ---- Countdown State ----
let cdInterval = null;   // setInterval ID for the countdown
let cdRunning = false;  // true while the countdown is ticking
let cdSeconds = 10 * 60; // remaining seconds (default 10 min)
let cdTotalMins = 10;     // user-chosen duration in minutes


/* =============================================================
   2. DOM REFERENCES */

// Navigation buttons
const navPomodoro = document.getElementById('nav-pomodoro');
const navStopwatch = document.getElementById('nav-stopwatch');
const navCountdown = document.getElementById('nav-countdown');

// Panel sections
const panelPomodoro = document.getElementById('panel-pomodoro');
const panelStopwatch = document.getElementById('panel-stopwatch');
const panelCountdown = document.getElementById('panel-countdown');

// Pomodoro elements
const pomoDisplay = document.getElementById('pomodoro-display');
const pomoStatus = document.getElementById('pomodoro-status');
const focusSlider = document.getElementById('focus-slider');
const restSlider = document.getElementById('rest-slider');
const focusValue = document.getElementById('focus-value');
const restValue = document.getElementById('rest-value');

// Stopwatch elements
const swDisplay = document.getElementById('stopwatch-display');
const lapsList = document.getElementById('laps-list');

// Countdown elements
const cdDisplay = document.getElementById('countdown-display');
const cdStatus = document.getElementById('countdown-status');
const cdSlider = document.getElementById('countdown-slider');
const cdValue = document.getElementById('countdown-value');

// Todo elements
const todoInput = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');

// Analytics elements
const statHoursEl = document.getElementById('stat-hours');
const statCyclesEl = document.getElementById('stat-cycles');
const statTasksEl = document.getElementById('stat-tasks');
const heatmapGrid = document.getElementById('pomo-heatmap-grid');


/* =============================================================
   3. COLOR PALETTE DEFINITIONS */
const PALETTES = {
  pomodoro: {
    '--bg-main': '#0e1e0e',   // Toned down Dark Green
    '--bg-card': '#163216',   // Toned down Pakistan Green
    '--accent-color': '#758d54',   // Toned down Reseda Green
    '--text-primary': '#E8F0E4'    // Soft green-white
  },
  stopwatch: {
    '--bg-main': '#072033',   // Toned down Ocean Midnight
    '--bg-card': '#124268',   // Toned down Slate Blue
    '--accent-color': '#82b5d4',   // Toned down Sky Blue
    '--text-primary': '#E0EEF8'    // Cool ice-white
  },
  countdown: {
    '--bg-main': '#4C1D3D',   // Deep Espresso Plum
    '--bg-card': '#852E4E',   // Rich Wine / Muted Velvet
    '--accent-color': '#FFBB94',   // Peach Accent
    '--text-primary': '#F5E6E0'    // Warm rose-white
  }
};


/* =============================================================
   4. switchMode(targetMode) */
function switchMode(targetMode) {

  // --- a) SAFETY: clear every running interval ---------------

  if (pomoInterval) {
    clearInterval(pomoInterval);
    pomoInterval = null;
    pomoRunning = false;
    // Remove pulse animation class from Pomodoro display
    pomoDisplay.classList.remove('timer-running');
  }
  if (swInterval) {
    clearInterval(swInterval);
    swInterval = null;
    swRunning = false;
    swDisplay.classList.remove('timer-running');
  }
  if (cdInterval) {
    clearInterval(cdInterval);
    cdInterval = null;
    cdRunning = false;
    cdDisplay.classList.remove('timer-running');
  }

  // --- b) PANEL VISIBILITY -----------------------------------
  // First hide all panels by adding the 'hidden' class …
  panelPomodoro.classList.add('hidden');
  panelStopwatch.classList.add('hidden');
  panelCountdown.classList.add('hidden');

  // … then reveal only the panel that matches the target mode.
  if (targetMode === 'pomodoro') panelPomodoro.classList.remove('hidden');
  if (targetMode === 'stopwatch') panelStopwatch.classList.remove('hidden');
  if (targetMode === 'countdown') panelCountdown.classList.remove('hidden');

  // --- c) NAV BUTTON ACTIVE STATE ----------------------------
  // Remove 'active' from all buttons, then add it to the target.
  navPomodoro.classList.remove('active');
  navStopwatch.classList.remove('active');
  navCountdown.classList.remove('active');

  if (targetMode === 'pomodoro') navPomodoro.classList.add('active');
  if (targetMode === 'stopwatch') navStopwatch.classList.add('active');
  if (targetMode === 'countdown') navCountdown.classList.add('active');

  // --- d) INJECT CSS PALETTE --------------------------------
  // Look up the palette object and set each CSS variable
  // on the <body> element's inline style.
  const palette = PALETTES[targetMode];
  for (const [property, value] of Object.entries(palette)) {
    document.body.style.setProperty(property, value);
  }
}


/* =============================================================
   5. POMODORO TIMER LOGIC
   ============================================================= */

/**
 * formatMMSS(totalSeconds)
 * -------------------------------------------------------
 * Converts a raw seconds count into a "MM:SS" string.
 *
 * Math breakdown:
 *   - Math.floor(totalSeconds / 60)  → whole minutes
 *   - totalSeconds % 60              → leftover seconds
 *     (the modulo operator returns the remainder after
 *      dividing by 60, giving us seconds within a minute)
 *   - .toString().padStart(2, '0')   → ensures two digits
 *     e.g.  3 → "03"
 */
function formatMMSS(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);  // full minutes
  const secs = totalSeconds % 60;              // remaining seconds
  return mins.toString().padStart(2, '0') + ':' +
    secs.toString().padStart(2, '0');
}

/**
 * pomoStart()
 * -------------------------------------------------------
 * Begins or resumes the Pomodoro countdown.
 * Guard: if already running, do nothing (prevents double-start).
 */
function pomoStart() {
  // Prevent double-acceleration: only start if not already running
  if (pomoRunning) return;
  pomoRunning = true;

  // Add a subtle pulse animation to the display
  pomoDisplay.classList.add('timer-running');

  // Disable sliders while the timer is running so the user
  // can't change durations mid-session
  focusSlider.disabled = true;
  restSlider.disabled = true;

  // Start a 1-second interval that decrements pomoSeconds
  pomoInterval = setInterval(function () {

    // Decrement remaining time by one second
    pomoSeconds--;

    // Update the on-screen display
    pomoDisplay.textContent = formatMMSS(pomoSeconds);

    // When the timer reaches zero, switch phase
    if (pomoSeconds <= 0) {

      // Clear the current interval before starting a new phase
      clearInterval(pomoInterval);
      pomoInterval = null;
      pomoRunning = false;
      pomoDisplay.classList.remove('timer-running');

      // Toggle between Focus and Rest
      if (pomoIsFocus) {
        // Finished focus → switch to rest
        // --- ANALYTICS: record the completed focus session ---
        recordFocusSession(pomoFocusMins * 60);

        pomoIsFocus = false;
        pomoSeconds = pomoRestMins * 60; // load rest duration
        pomoStatus.textContent = '☕ Rest Time';
        pomoDisplay.textContent = formatMMSS(pomoSeconds);
        // Auto-start the rest phase
        pomoStart();
      } else {
        // Finished rest → switch back to focus
        pomoIsFocus = true;
        pomoSeconds = pomoFocusMins * 60; // load focus duration
        pomoStatus.textContent = '🔥 Focus Time';
        pomoDisplay.textContent = formatMMSS(pomoSeconds);
        // Auto-start the focus phase
        pomoStart();
      }
    }
  }, 1000); // fire every 1 000 ms (1 second)
}

/**
 * pomoStop()
 * -------------------------------------------------------
 * Pauses the Pomodoro timer without resetting the remaining time.
 */
function pomoStop() {
  // Clear the interval so the timer stops decrementing
  clearInterval(pomoInterval);
  pomoInterval = null;
  pomoRunning = false;
  pomoDisplay.classList.remove('timer-running');
}

/**
 * pomoReset()
 * -------------------------------------------------------
 * Fully resets Pomodoro to its initial state using the
 * currently selected slider values.
 */
function pomoReset() {
  // Stop any running interval
  clearInterval(pomoInterval);
  pomoInterval = null;
  pomoRunning = false;
  pomoDisplay.classList.remove('timer-running');

  // Reset to focus phase with the currently selected focus duration
  pomoIsFocus = true;
  pomoFocusMins = parseInt(focusSlider.value, 10);
  pomoRestMins = parseInt(restSlider.value, 10);
  pomoSeconds = pomoFocusMins * 60;

  // Update the UI
  pomoDisplay.textContent = formatMMSS(pomoSeconds);
  pomoStatus.textContent = 'Focus Time';

  // Re-enable sliders
  focusSlider.disabled = false;
  restSlider.disabled = false;
}


/* =============================================================
   6. STOPWATCH LOGIC
   ============================================================= */

/**
 * formatStopwatch(centiseconds)
 * -------------------------------------------------------
 * Converts centiseconds (1/100 s) into "MM:SS.cs" format.
 *
 * Math breakdown:
 *   - cs % 100                       → centiseconds part
 *   - Math.floor(cs / 100)           → total whole seconds
 *   - totalSec % 60                  → seconds within minute
 *   - Math.floor(totalSec / 60)      → whole minutes
 */
function formatStopwatch(cs) {
  const centiseconds = cs % 100;                            // 0–99
  const totalSeconds = Math.floor(cs / 100);                // whole seconds
  const seconds = totalSeconds % 60;                   // 0–59
  const minutes = Math.floor(totalSeconds / 60);       // 0+

  return minutes.toString().padStart(2, '0') + ':' +
    seconds.toString().padStart(2, '0') + '.' +
    centiseconds.toString().padStart(2, '0');
}

/**
 * swStart()
 * -------------------------------------------------------
 * Starts or resumes the stopwatch.
 */
function swStart() {
  if (swRunning) return; // guard against double-start
  swRunning = true;
  swDisplay.classList.add('timer-running');

  // Tick every 10ms to count centiseconds
  swInterval = setInterval(function () {
    swElapsed++;  // increment centiseconds
    swDisplay.textContent = formatStopwatch(swElapsed);
  }, 10); // 10ms = 1 centisecond
}

/**
 * swStop()
 * -------------------------------------------------------
 * Pauses the stopwatch without resetting elapsed time.
 */
function swStop() {
  clearInterval(swInterval);
  swInterval = null;
  swRunning = false;
  swDisplay.classList.remove('timer-running');
}

/**
 * swLap()
 * -------------------------------------------------------
 * Records the current lap split time and appends it to the
 * laps list.  The "lap time" is the interval since the last
 * lap (or since the start if no laps recorded yet).
 */
function swLap() {
  // Only allow laps when the stopwatch has been used
  if (swElapsed === 0) return;

  swLapCount++;

  // Calculate this lap's interval (difference since last lap)
  const lapInterval = swElapsed - swLapStart;
  swLapStart = swElapsed; // update the lap start marker

  // Create a new list item element for this lap
  const li = document.createElement('li');

  // Build inner HTML showing both the lap time and the total elapsed
  // We use <span> elements for styling flexibility
  li.innerHTML =
    '<span class="lap-interval">' + formatStopwatch(lapInterval) + '</span>' +
    '<span class="lap-total" style="margin-left:auto; opacity:0.5; font-size:0.82rem;">' +
    'Total: ' + formatStopwatch(swElapsed) +
    '</span>';

  // Prepend so newest lap appears at the top of the list
  lapsList.prepend(li);
}

/**
 * swReset()
 * -------------------------------------------------------
 * Fully resets the stopwatch and clears all recorded laps.
 */
function swReset() {
  // Stop the interval
  clearInterval(swInterval);
  swInterval = null;
  swRunning = false;
  swDisplay.classList.remove('timer-running');

  // Reset state
  swElapsed = 0;
  swLapCount = 0;
  swLapStart = 0;

  // Clear the display
  swDisplay.textContent = '00:00.00';

  // Remove all lap items from the list
  lapsList.innerHTML = '';
}


/* =============================================================
   7. COUNTDOWN TIMER LOGIC
   ============================================================= */

/**
 * cdStart()
 * -------------------------------------------------------
 * Starts or resumes the countdown timer.
 */
function cdStart() {
  if (cdRunning) return; // prevent double-start
  if (cdSeconds <= 0) return; // nothing to count down from
  cdRunning = true;
  cdDisplay.classList.add('timer-running');

  // Disable the slider while the countdown is active
  cdSlider.disabled = true;

  cdInterval = setInterval(function () {
    cdSeconds--;
    cdDisplay.textContent = formatMMSS(cdSeconds);

    // When the countdown hits zero, stop and alert the user
    if (cdSeconds <= 0) {
      clearInterval(cdInterval);
      cdInterval = null;
      cdRunning = false;
      cdDisplay.classList.remove('timer-running');
      cdStatus.textContent = '\u{1F389} Time\'s Up!';

      // Brief visual flash to indicate completion
      cdDisplay.style.color = '#FFBB94';
      setTimeout(function () {
        cdDisplay.style.color = ''; // reset to CSS variable
      }, 2000);
    }
  }, 1000);
}

/**
 * cdStop()
 * -------------------------------------------------------
 * Pauses the countdown timer without resetting.
 */
function cdStop() {
  clearInterval(cdInterval);
  cdInterval = null;
  cdRunning = false;
  cdDisplay.classList.remove('timer-running');
}

/**
 * cdReset()
 * -------------------------------------------------------
 * Fully resets the countdown to the currently selected duration.
 */
function cdReset() {
  clearInterval(cdInterval);
  cdInterval = null;
  cdRunning = false;
  cdDisplay.classList.remove('timer-running');

  // Read the current slider value and reset
  cdTotalMins = parseInt(cdSlider.value, 10);
  cdSeconds = cdTotalMins * 60;

  // Update the display
  cdDisplay.textContent = formatMMSS(cdSeconds);
  cdStatus.textContent = 'Countdown Timer';

  // Re-enable the slider
  cdSlider.disabled = false;
}


/* =============================================================
   8. SLIDER LABEL UPDATE HELPERS
   ----------------------------------------------------------
   These functions are called via the `oninput` attribute on
   each range slider so the adjacent label updates in real-time
   as the user drags the thumb.
   ============================================================= */

/**
 * updateFocusLabel(val)
 * Called when the user drags the Focus Duration slider.
 * Updates the label AND resets the Pomodoro display if idle.
 */
function updateFocusLabel(val) {
  focusValue.textContent = val + ' min';  // e.g. "25 min"

  // If the timer isn't actively running, update the display
  // and internal state to reflect the new selection immediately.
  if (!pomoRunning) {
    pomoFocusMins = parseInt(val, 10);
    if (pomoIsFocus) {
      pomoSeconds = pomoFocusMins * 60;
      pomoDisplay.textContent = formatMMSS(pomoSeconds);
    }
  }
}

/**
 * updateRestLabel(val)
 * Called when the user drags the Rest Duration slider.
 */
function updateRestLabel(val) {
  restValue.textContent = val + ' min';

  if (!pomoRunning) {
    pomoRestMins = parseInt(val, 10);
    if (!pomoIsFocus) {
      pomoSeconds = pomoRestMins * 60;
      pomoDisplay.textContent = formatMMSS(pomoSeconds);
    }
  }
}

/**
 * updateCountdownLabel(val)
 * Called when the user drags the Countdown Duration slider.
 */
function updateCountdownLabel(val) {
  cdValue.textContent = val + ' min';

  if (!cdRunning) {
    cdTotalMins = parseInt(val, 10);
    cdSeconds = cdTotalMins * 60;
    cdDisplay.textContent = formatMMSS(cdSeconds);
  }
}


/* =============================================================
   9. TODO CHECKLIST LOGIC
   ============================================================= */

/**
 * addTodo()
 * -------------------------------------------------------
 * Reads the text from the input field, creates a new list
 * item with a checkbox and delete button, and appends it
 * to the #todo-list.
 */
function addTodo() {
  // Trim whitespace and guard against empty input
  const text = todoInput.value.trim();
  if (text === '') return;

  // --- Build the <li> element ---
  const li = document.createElement('li');

  // Checkbox — toggles the "completed" class on the <li>
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.addEventListener('change', function () {
    // When checked, add 'completed' class; when unchecked, remove it
    if (checkbox.checked) {
      li.classList.add('completed');
      // --- ANALYTICS: increment task completion counter ---
      incrementTaskCounter();
    } else {
      li.classList.remove('completed');
    }
  });

  // Task text wrapped in a <span> for styling control
  const span = document.createElement('span');
  span.classList.add('todo-text');
  span.textContent = text;

  // Delete button — removes the <li> from the DOM entirely
  const delBtn = document.createElement('button');
  delBtn.classList.add('todo-delete');
  delBtn.textContent = '✕';
  delBtn.setAttribute('aria-label', 'Delete task');
  delBtn.addEventListener('click', function () {
    li.remove(); // remove this task from the list
  });

  // Assemble the list item
  li.appendChild(checkbox);
  li.appendChild(span);
  li.appendChild(delBtn);

  // Append to the list
  todoList.appendChild(li);

  // Clear the input field so the user can type another task
  todoInput.value = '';

  // Return focus to the input for rapid entry
  todoInput.focus();
}


/* =============================================================
   10. ANALYTICS ENGINE
   ----------------------------------------------------------
   Persists productivity stats in localStorage and drives:
     - Numeric stat counter readouts (hours, cycles, tasks)
     - A monthly heatmap grid rendered from daily focus data

   localStorage keys used:
     'totalFocusSeconds'      → number (aggregate)
     'totalPomodoroCycles'    → number (aggregate)
     'completedTasksCounter'  → number (aggregate)
     'pomo-activity-data'     → JSON object { "YYYY-MM-DD": seconds }
   ============================================================= */

/**
 * getTodayKey()
 * -------------------------------------------------------
 * Returns today's date as a "YYYY-MM-DD" string using the
 * native Date object.  This is the key format used in our
 * daily activity dictionary.
 *
 * Example return value: "2026-05-18"
 */
function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();                           // e.g. 2026
  const m = (now.getMonth() + 1).toString().padStart(2, '0'); // 01–12
  const d = now.getDate().toString().padStart(2, '0');   // 01–31
  return y + '-' + m + '-' + d;
}


/**
 * recordFocusSession(elapsedSeconds)
 * -------------------------------------------------------
 * Called when a focus Pomodoro session successfully reaches 0.
 *
 * Steps:
 *   1. Add elapsedSeconds to the global 'totalFocusSeconds'.
 *   2. Increment 'totalPomodoroCycles' by 1.
 *   3. Add elapsedSeconds to today's entry in the daily
 *      activity dictionary (pomo-activity-data).
 *   4. Save everything to localStorage.
 *   5. Refresh the on-screen stat counters and heatmap.
 */
function recordFocusSession(elapsedSeconds) {
  // --- 1) Update aggregate focus seconds ---
  let totalSecs = parseInt(localStorage.getItem('totalFocusSeconds') || '0', 10);
  totalSecs += elapsedSeconds;
  localStorage.setItem('totalFocusSeconds', totalSecs.toString());

  // --- 2) Increment cycle count ---
  let totalCycles = parseInt(localStorage.getItem('totalPomodoroCycles') || '0', 10);
  totalCycles += 1;
  localStorage.setItem('totalPomodoroCycles', totalCycles.toString());

  // --- 3) Update today's daily record ---
  // Load the existing activity dictionary (or create an empty one)
  let activityData = JSON.parse(localStorage.getItem('pomo-activity-data') || '{}');
  const todayKey = getTodayKey();  // e.g. "2026-05-18"

  // If today already has logged seconds, add to them;
  // otherwise start from 0.
  if (activityData[todayKey]) {
    activityData[todayKey] += elapsedSeconds;
  } else {
    activityData[todayKey] = elapsedSeconds;
  }

  // --- 4) Persist the dictionary back to localStorage ---
  localStorage.setItem('pomo-activity-data', JSON.stringify(activityData));

  // --- 5) Refresh the UI ---
  refreshAnalyticsUI();
  renderMonthlyHeatmap();
}


/**
 * incrementTaskCounter()
 * -------------------------------------------------------
 * Called when a task checkbox is toggled ON (completed).
 * Increments the completed-tasks aggregate in localStorage
 * and updates the stat readout.
 */
function incrementTaskCounter() {
  let count = parseInt(localStorage.getItem('completedTasksCounter') || '0', 10);
  count += 1;
  localStorage.setItem('completedTasksCounter', count.toString());

  // Update the on-screen counter
  statTasksEl.textContent = count.toString();
}


/**
 * refreshAnalyticsUI()
 * -------------------------------------------------------
 * Reads the aggregate stats from localStorage and pushes
 * the current values into the three stat counter elements.
 */
function refreshAnalyticsUI() {
  // Total focus hours
  const totalSecs = parseInt(localStorage.getItem('totalFocusSeconds') || '0', 10);
  // Convert seconds to hours with one decimal place:
  //   3600 seconds = 1 hour
  //   toFixed(1) gives us e.g. "2.5"
  const hours = (totalSecs / 3600).toFixed(1);
  statHoursEl.textContent = hours;

  // Total Pomodoro cycles completed
  const cycles = localStorage.getItem('totalPomodoroCycles') || '0';
  statCyclesEl.textContent = cycles;

  // Total tasks checked off
  const tasks = localStorage.getItem('completedTasksCounter') || '0';
  statTasksEl.textContent = tasks;
}


/**
 * renderMonthlyHeatmap()
 * -------------------------------------------------------
 * Dynamically generates the heatmap grid for the CURRENT
 * calendar month.  Uses native Date objects to determine
 * how many days are in the month, then loops from day 1
 * to the last day.
 *
 * For each day:
 *   1. Build a date key string "YYYY-MM-DD".
 *   2. Look up that key in the pomo-activity-data dictionary.
 *   3. Evaluate total focus seconds for that day.
 *   4. Assign an intensity tier:
 *        0  =  0 seconds          (no focus)
 *        1  =  1–3599 seconds     (under 1 hour)
 *        2  =  3600–10799 seconds (1–3 hours)
 *        3  =  10800+ seconds     (3+ hours)
 *   5. Create a <div> with the matching class and append it
 *      to the #pomo-heatmap-grid container.
 */
function renderMonthlyHeatmap() {
  // Clear any existing day blocks from the grid
  heatmapGrid.innerHTML = '';

  // Get the current year and month (0-indexed)
  const now = new Date();
  const year = now.getFullYear();     // e.g. 2026
  const month = now.getMonth();        // 0 = Jan, 4 = May, etc.

  // Determine how many days are in this month.
  // Trick: new Date(year, month + 1, 0) gives the LAST day
  // of the current month (day 0 of the next month = last day
  // of this month).
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Load the daily activity dictionary
  const activityData = JSON.parse(localStorage.getItem('pomo-activity-data') || '{}');

  // --- Determine padding for the first day of the month ---
  // We want the grid to align with real weekdays.
  // getDay() returns 0 = Sunday, 1 = Monday, etc.
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  // Add empty placeholder divs for days before the 1st
  for (let pad = 0; pad < firstDayOfWeek; pad++) {
    const emptyDiv = document.createElement('div');
    heatmapGrid.appendChild(emptyDiv);
  }

  // --- Loop through every day of the month ---
  for (let day = 1; day <= daysInMonth; day++) {

    // Build the date key in "YYYY-MM-DD" format
    // month + 1 because getMonth() is 0-indexed
    const dateKey = year + '-' +
      (month + 1).toString().padStart(2, '0') + '-' +
      day.toString().padStart(2, '0');

    // Look up this day's total focus seconds (default 0)
    const daySeconds = activityData[dateKey] || 0;

    // Determine intensity tier based on total seconds
    let tier = 0;
    if (daySeconds >= 10800) {
      // 10 800 seconds = 3 hours → tier 3 (high)
      tier = 3;
    } else if (daySeconds >= 3600) {
      // 3 600 seconds = 1 hour → tier 2 (medium)
      tier = 2;
    } else if (daySeconds > 0) {
      // Any positive amount under 1 hour → tier 1 (light)
      tier = 1;
    }
    // tier stays 0 if daySeconds is 0

    // Create the day block <div>
    const dayDiv = document.createElement('div');
    dayDiv.classList.add('heat-day', 'heat-' + tier);

    // Add a tooltip showing the date and focus time
    const mins = Math.round(daySeconds / 60);
    dayDiv.title = dateKey + ': ' + mins + ' min';

    // Append to the grid
    heatmapGrid.appendChild(dayDiv);
  }
}


/* =============================================================
   11. INITIALISATION
   ----------------------------------------------------------
   Set the initial palette on page load so CSS variables match
   the default Pomodoro mode.  Also check for an existing
   login session so authenticated users bypass the login wall.
   Finally, load analytics data and render the heatmap.
   ============================================================= */
(function init() {
  // --- a) Check localStorage for an existing session ---
  // If the user already logged in previously, skip the login screen.
  checkSession();

  // --- b) Apply Pomodoro color palette on load ---
  const palette = PALETTES['pomodoro'];
  for (const [property, value] of Object.entries(palette)) {
    document.body.style.setProperty(property, value);
  }

  // --- c) Load analytics data and render UI ---
  refreshAnalyticsUI();
  renderMonthlyHeatmap();
})();
