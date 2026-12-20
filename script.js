
// =============================================
// CADENCELOCK LITE v2.0
// Keystroke Rhythm Authenticator
// =============================================


// 1. SELECT HTML ELEMENTS
// =============================================

const newPassphrase = document.getElementById("newPassphrase");
const input = document.getElementById("passphrase");

const createProfileBtn = document.getElementById("createProfileBtn");
const enrollBtn = document.getElementById("enrollBtn");
const verifyBtn = document.getElementById("verifyBtn");
const resetBtn = document.getElementById("resetBtn");

const status = document.getElementById("status");
const statusMessage = document.getElementById("statusMessage");
const statusIndicator = document.getElementById("statusIndicator");

const instruction = document.getElementById("instruction");
const feedback = document.getElementById("feedback");

const charCount = document.getElementById("charCount");
const intervalCount = document.getElementById("intervalCount");
const lastInterval = document.getElementById("lastInterval");
const scoreDisplay = document.getElementById("score");

const progressBar = document.getElementById("progressBar");
const enrollmentCount = document.getElementById("enrollmentCount");

const rhythmBars = document.getElementById("rhythmBars");
const expectedBars = document.getElementById("expectedBars");

const thresholdInput = document.getElementById("threshold");
const thresholdValue = document.getElementById("thresholdValue");

const historyContainer = document.getElementById("history");


// 2. CONFIGURATION
// =============================================

const STORAGE_KEY = "cadencelock_profile";
const HISTORY_KEY = "cadencelock_history";

const REQUIRED_REPETITIONS = 3;
const MIN_PASSPHRASE_LENGTH = 6;


// 3. APPLICATION STATE
// =============================================

let passphrase = "";

let isRecording = false;
let isEnrolled = false;

let recordingMode = "enroll";

let typedCharacters = [];
let timestamps = [];
let intervals = [];

let enrollmentSamples = [];
let enrolledRhythm = [];

let verificationHistory = [];


// 4. LOCAL STORAGE HELPERS
// =============================================

function saveProfile() {

    const profile = {
        passphrase: passphrase,
        rhythm: enrolledRhythm,
        enrolledAt: new Date().toISOString()
    };

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(profile)
        );

        return true;

    } catch (error) {

        console.error("Profile storage error:", error);

        showStatus(
            "Storage error",
            "Could not save your profile.",
            "error"
        );

        return false;

    }

}


function loadProfile() {

    try {

        const saved = localStorage.getItem(STORAGE_KEY);

        if (!saved) return null;

        return JSON.parse(saved);

    } catch (error) {

        console.error("Profile loading error:", error);

        return null;

    }

}


function saveHistory() {

    try {

        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(verificationHistory)
        );

    } catch (error) {

        console.error("History storage error:", error);

    }

}


// 5. STATUS FEEDBACK
// =============================================

function showStatus(title, message, type = "normal") {

    status.textContent = title;
    statusMessage.textContent = message;

    statusIndicator.className = "status-indicator";

    if (type === "success") {

        statusIndicator.classList.add("success");

    } else if (type === "error") {

        statusIndicator.classList.add("error");

    }

}


// 6. CREATE CUSTOM PROFILE
// =============================================

createProfileBtn.addEventListener("click", function() {

    const value = newPassphrase.value;

    if (value.length < MIN_PASSPHRASE_LENGTH) {

        feedback.textContent =
            "Passphrase must contain at least 6 characters.";

        return;

    }

    if (/\s/.test(value)) {

        feedback.textContent =
            "Please use a passphrase without spaces.";

        return;

    }

    // Start a fresh enrollment
    passphrase = value;

    isEnrolled = false;

    enrollmentSamples = [];
    enrolledRhythm = [];

    // Do not keep an older profile active
    try {

        localStorage.removeItem(STORAGE_KEY);

    } catch (error) {

        console.error("Could not clear old profile:", error);

    }

    enrollBtn.disabled = false;
    verifyBtn.disabled = true;

    input.disabled = true;

    instruction.textContent =
        "Click Start Enrollment to record your first rhythm sample.";

    feedback.textContent =
        "Profile created. Complete 3 successful repetitions.";

    enrollmentCount.textContent = "0 / 3";

    progressBar.style.width = "0%";

    scoreDisplay.textContent = "--";

    showStatus(
        "Profile created",
        "Complete three rhythm enrollment repetitions."
    );

});


// 7. START A RECORDING SESSION
// =============================================

function startRecording(mode) {

    if (!passphrase) return;

    recordingMode = mode;

    typedCharacters = [];
    timestamps = [];
    intervals = [];

    isRecording = true;

    input.value = "";
    input.disabled = false;

    scoreDisplay.textContent = "--";

    feedback.textContent = "Type your passphrase...";

    input.focus();

    updateDisplay();

}


// 8. CALCULATE KEYSTROKE INTERVALS
// =============================================

function calculateIntervals(times) {

    const result = [];

    for (let i = 1; i < times.length; i++) {

        const difference = times[i] - times[i - 1];

        result.push(difference);

    }

    return result;

}


// 9. KEYBOARD EVENT HANDLING
// =============================================

input.addEventListener("keydown", function(event) {

    if (!isRecording) return;


    // Ignore repeated key events
    if (event.repeat) {

        event.preventDefault();

        return;

    }


    // Block Ctrl+V and Cmd+V
    if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "v"
    ) {

        event.preventDefault();

        feedback.textContent = "Pasting is not allowed.";

        return;

    }


    // Handle Ctrl+A / Cmd+A
    if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "a"
    ) {

        event.preventDefault();

        typedCharacters = [];
        timestamps = [];
        intervals = [];

        input.value = "";

        updateDisplay();

        feedback.textContent = "Input cleared.";

        return;

    }


    // Handle Enter
    if (event.key === "Enter") {

        event.preventDefault();

        if (typedCharacters.length === passphrase.length) {

            completeRecording();

        } else {

            feedback.textContent =
                "Please complete your passphrase first.";

        }

        return;

    }


    // Handle Backspace
    if (event.key === "Backspace") {

        event.preventDefault();

        if (typedCharacters.length > 0) {

            typedCharacters.pop();

            timestamps.pop();

            // Recalculate timing after correction
            intervals = calculateIntervals(timestamps);

        }

        input.value = typedCharacters.join("");

        updateDisplay();

        return;

    }


    // Handle Delete
    if (event.key === "Delete") {

        event.preventDefault();

        typedCharacters = [];
        timestamps = [];
        intervals = [];

        input.value = "";

        updateDisplay();

        feedback.textContent = "Input cleared.";

        return;

    }


    // Ignore non-printable keys
    if (event.key.length !== 1) return;


    // Prevent extra characters
    if (typedCharacters.length >= passphrase.length) {

        event.preventDefault();

        return;

    }


    // Record high-resolution timestamp
    const currentTime = performance.now();


    // Save character and timestamp
    typedCharacters.push(event.key);

    timestamps.push(currentTime);


    // Calculate inter-keystroke latency
    intervals = calculateIntervals(timestamps);


    // Update the input manually
    input.value = typedCharacters.join("");

    updateDisplay();

});


// 10. BLOCK CLIPBOARD AND DROP
// =============================================

input.addEventListener("paste", function(event) {

    event.preventDefault();

    feedback.textContent = "Clipboard paste is blocked.";

});


input.addEventListener("drop", function(event) {

    event.preventDefault();

    feedback.textContent = "Drag and drop is blocked.";

});


input.addEventListener("beforeinput", function(event) {

    if (
        event.inputType === "insertFromPaste" ||
        event.inputType === "insertFromDrop"
    ) {

        event.preventDefault();

    }

});


// 11. PROTECT INPUT FROM UNEXPECTED CHANGES
// =============================================

input.addEventListener("input", function() {

    if (!isRecording) return;

    const expectedValue = typedCharacters.join("");

    if (input.value !== expectedValue) {

        input.value = expectedValue;

        feedback.textContent =
            "Please use your keyboard to enter the passphrase.";

    }

});


// 12. UPDATE LIVE DATA
// =============================================

function updateDisplay() {

    charCount.textContent = typedCharacters.length;

    intervalCount.textContent = intervals.length;

    const last = intervals[intervals.length - 1];

    lastInterval.textContent =
        last !== undefined
            ? last.toFixed(2) + " ms"
            : "--";

    const progress =
        (typedCharacters.length / passphrase.length) * 100;

    progressBar.style.width = progress + "%";

    displayBars(
        rhythmBars,
        intervals,
        "actual"
    );

}


// 13. DRAW CADENCE BARS
// =============================================

function displayBars(container, values, type) {

    container.innerHTML = "";

    const maximum = Math.max(...values, 1);

    values.forEach(function(value) {

        const bar = document.createElement("div");

        bar.classList.add("bar");

        if (type === "expected") {

            bar.classList.add("expected");

        }

        const height = Math.max(
            5,
            (value / maximum) * 100
        );

        bar.style.height = height + "%";

        bar.title = value.toFixed(2) + " ms";

        container.appendChild(bar);

    });

}


// 14. START ENROLLMENT
// =============================================

enrollBtn.addEventListener("click", function() {

    if (!passphrase) return;

    if (isEnrolled) {

        const confirmed = confirm(
            "Starting a new enrollment will replace your existing profile. Continue?"
        );

        if (!confirmed) return;

        isEnrolled = false;
        enrollmentSamples = [];
        enrolledRhythm = [];

        try {

            localStorage.removeItem(STORAGE_KEY);

        } catch (error) {

            console.error(error);

        }

    }

    if (enrollmentSamples.length >= REQUIRED_REPETITIONS) {

        feedback.textContent = "Enrollment is already complete.";

        return;

    }

    const repetition = enrollmentSamples.length + 1;

    instruction.textContent =
        `Enrollment repetition ${repetition} of ${REQUIRED_REPETITIONS}.`;

    showStatus(
        "Enrollment in progress",
        `Complete repetition ${repetition} of 3.`
    );

    startRecording("enroll");

});


// 15. START VERIFICATION
// =============================================

verifyBtn.addEventListener("click", function() {

    if (!isEnrolled) return;

    instruction.textContent =
        "Type your passphrase using your usual typing rhythm.";

    showStatus(
        "Verification in progress",
        "Comparing your typing rhythm."
    );

    startRecording("verify");

});


// 16. COMPLETE RECORDING
// =============================================

function completeRecording() {

    if (!isRecording) return;

    isRecording = false;

    input.disabled = true;

    const entered = typedCharacters.join("");


    // Check passphrase
    if (entered !== passphrase) {

        feedback.textContent = "Incorrect passphrase.";

        showStatus(
            "Access denied",
            "The passphrase does not match.",
            "error"
        );

        return;

    }


    // Check timing information
    if (intervals.length !== passphrase.length - 1) {

        feedback.textContent = "Incomplete timing data.";

        showStatus(
            "Recording failed",
            "Please try again.",
            "error"
        );

        return;

    }


    // ENROLLMENT MODE
    if (recordingMode === "enroll") {

        enrollmentSamples.push([...intervals]);

        enrollmentCount.textContent =
            `${enrollmentSamples.length} / ${REQUIRED_REPETITIONS}`;


        // Wait for all three successful samples
        if (enrollmentSamples.length < REQUIRED_REPETITIONS) {

            const remaining =
                REQUIRED_REPETITIONS - enrollmentSamples.length;

            feedback.textContent =
                `Sample saved! ${remaining} more repetition(s) required.`;

            instruction.textContent =
                `Enrollment repetition ${enrollmentSamples.length + 1} of 3.`;

            progressBar.style.width =
                (enrollmentSamples.length / REQUIRED_REPETITIONS) * 100 + "%";

            showStatus(
                "Sample recorded",
                `${enrollmentSamples.length} of 3 samples completed.`,
                "success"
            );

            return;

        }


        // Calculate average rhythm from all three samples
        enrolledRhythm = averageSamples(enrollmentSamples);


        // Save profile to localStorage
        if (!saveProfile()) {

            isEnrolled = false;

            return;

        }

        isEnrolled = true;

        verifyBtn.disabled = false;

        progressBar.style.width = "100%";

        displayBars(
            expectedBars,
            enrolledRhythm,
            "expected"
        );

        feedback.textContent =
            "Your rhythm profile has been saved successfully!";

        instruction.textContent =
            "Enrollment complete. You can now verify your identity.";

        showStatus(
            "Enrollment successful",
            "Your three-sample rhythm profile is saved.",
            "success"
        );

        return;

    }


    // VERIFICATION MODE
    if (recordingMode === "verify") {

        verifyIdentity();

    }

}


// 17. AVERAGE THREE ENROLLMENT SAMPLES
// =============================================

function averageSamples(samples) {

    const averages = [];

    const intervalCount = samples[0].length;

    for (let i = 0; i < intervalCount; i++) {

        let total = 0;

        for (let j = 0; j < samples.length; j++) {

            total += samples[j][i];

        }

        averages.push(total / samples.length);

    }

    return averages;

}


// 18. GET SELECTED COMPARISON MODE
// =============================================

function getComparisonMode() {

    const selected = document.querySelector(
        'input[name="mode"]:checked'
    );

    return selected ? selected.value : "normalized";

}


// 19. CALCULATE SIMILARITY
// =============================================

function calculateSimilarity(expected, actual, mode) {

    if (
        expected.length !== actual.length ||
        expected.length === 0
    ) {

        return 0;

    }


    let totalDifference = 0;


    if (mode === "normalized") {

        // Compare relative typing speed

        const expectedMean =
            expected.reduce((sum, value) => sum + value, 0)
            / expected.length;

        const actualMean =
            actual.reduce((sum, value) => sum + value, 0)
            / actual.length;

        if (expectedMean === 0 || actualMean === 0) {

            return 0;

        }

        for (let i = 0; i < expected.length; i++) {

            const expectedValue = expected[i] / expectedMean;

            const actualValue = actual[i] / actualMean;

            totalDifference += Math.abs(
                expectedValue - actualValue
            );

        }

        const averageDifference =
            totalDifference / expected.length;

        return Math.max(
            0,
            Math.min(100, 100 * (1 - averageDifference))
        );

    }


    // Strict millisecond mode
    for (let i = 0; i < expected.length; i++) {

        const difference = Math.abs(
            expected[i] - actual[i]
        );

        const relativeDifference =
            difference / Math.max(expected[i], 50);

        totalDifference += Math.min(
            relativeDifference,
            1
        );

    }

    const averageDifference =
        totalDifference / expected.length;

    return Math.max(
        0,
        Math.min(100, 100 * (1 - averageDifference))
    );

}


// 20. VERIFY IDENTITY
// =============================================

function verifyIdentity() {

    const mode = getComparisonMode();

    const score = calculateSimilarity(
        enrolledRhythm,
        intervals,
        mode
    );

    const threshold = Number(thresholdInput.value);

    scoreDisplay.textContent = score.toFixed(2) + "%";


    // Show expected and actual bars
    displayBars(
        expectedBars,
        enrolledRhythm,
        "expected"
    );

    displayBars(
        rhythmBars,
        intervals,
        "actual"
    );


    const accepted = score >= threshold;


    // Save attempt history
    addHistory(score, accepted, mode);


    if (accepted) {

        feedback.textContent =
            `Identity verified! Similarity: ${score.toFixed(2)}%`;

        showStatus(
            "Access granted",
            "Your passphrase and typing rhythm matched.",
            "success"
        );

    } else {

        feedback.textContent =
            `Access denied. Similarity: ${score.toFixed(2)}%`;

        showStatus(
            "Access denied",
            "Your typing rhythm did not meet the required threshold.",
            "error"
        );

    }

}


// 21. THRESHOLD SLIDER
// =============================================

thresholdInput.addEventListener("input", function() {

    thresholdValue.textContent = this.value + "%";

});


// 22. ATTEMPT HISTORY
// =============================================

function addHistory(score, accepted, mode) {

    const attempt = {

        date: new Date().toLocaleString(),

        score: score.toFixed(2),

        result: accepted ? "Unlocked" : "Denied",

        mode: mode

    };

    verificationHistory.unshift(attempt);

    // Keep only the last five attempts
    verificationHistory =
        verificationHistory.slice(0, 5);

    saveHistory();

    displayHistory();

}


function displayHistory() {

    historyContainer.innerHTML = "";

    if (verificationHistory.length === 0) {

        historyContainer.textContent =
            "No verification attempts yet.";

        return;

    }

    verificationHistory.forEach(function(attempt) {

        const item = document.createElement("div");

        item.classList.add("history-item");

        const details = document.createElement("div");

        const date = document.createElement("small");

        date.textContent = attempt.date;

        const mode = document.createElement("div");

        mode.textContent = attempt.mode;

        details.append(date, mode);

        const result = document.createElement("strong");

        result.textContent =
            `${attempt.result} · ${attempt.score}%`;

        result.className =
            attempt.result === "Unlocked"
                ? "history-success"
                : "history-failed";

        item.append(details, result);

        historyContainer.appendChild(item);

    });

}


// 23. LOAD SAVED PROFILE
// =============================================

function initializeApp() {

    const savedProfile = loadProfile();

    if (
        savedProfile &&
        typeof savedProfile.passphrase === "string" &&
        Array.isArray(savedProfile.rhythm) &&
        savedProfile.rhythm.length === savedProfile.passphrase.length - 1 &&
        savedProfile.rhythm.every(
            value => Number.isFinite(value) && value > 0
        )
    ) {

        passphrase = savedProfile.passphrase;

        enrolledRhythm = savedProfile.rhythm;

        isEnrolled = true;

        newPassphrase.value = "";

        newPassphrase.disabled = true;

        createProfileBtn.disabled = true;

        enrollBtn.disabled = true;

        verifyBtn.disabled = false;

        displayBars(
            expectedBars,
            enrolledRhythm,
            "expected"
        );

        enrollmentCount.textContent = "3 / 3";

        progressBar.style.width = "100%";

        instruction.textContent =
            "Your saved rhythm profile is ready for verification.";

        feedback.textContent =
            "Existing profile loaded from localStorage.";

        showStatus(
            "Profile loaded",
            "Your saved rhythm profile is ready.",
            "success"
        );

    } else if (savedProfile) {

        localStorage.removeItem(STORAGE_KEY);

        feedback.textContent =
            "Saved profile was invalid. Please enroll again.";

    }


    try {

        const savedHistory = JSON.parse(
            localStorage.getItem(HISTORY_KEY) || "[]"
        );

        if (Array.isArray(savedHistory)) {

            verificationHistory = savedHistory.slice(0, 5);

        }

    } catch (error) {

        verificationHistory = [];

        console.error("History loading error:", error);

    }

    displayHistory();

}


// 24. RESET PROFILE
// =============================================

resetBtn.addEventListener("click", function() {

    const confirmed = confirm(
        "Are you sure you want to delete your profile and attempt history?"
    );

    if (!confirmed) return;


    isRecording = false;

    isEnrolled = false;

    passphrase = "";

    typedCharacters = [];
    timestamps = [];
    intervals = [];

    enrollmentSamples = [];
    enrolledRhythm = [];

    verificationHistory = [];


    try {

        localStorage.removeItem(STORAGE_KEY);

        localStorage.removeItem(HISTORY_KEY);

    } catch (error) {

        console.error("Reset error:", error);

    }


    input.value = "";

    input.disabled = true;

    newPassphrase.value = "";

    newPassphrase.disabled = false;

    createProfileBtn.disabled = false;

    enrollBtn.disabled = true;

    verifyBtn.disabled = true;


    enrollmentCount.textContent = "0 / 3";

    scoreDisplay.textContent = "--";

    thresholdInput.value = 65;

    thresholdValue.textContent = "65%";

    progressBar.style.width = "0%";


    instruction.textContent =
        "Create a new profile to begin.";

    feedback.textContent =
        "Waiting for input...";

    showStatus(
        "No profile enrolled",
        "Create your typing profile to get started."
    );


    displayHistory();

    updateDisplay();

    displayBars(expectedBars, [], "expected");

});


// 25. APPLICATION INITIALIZATION
// =============================================

initializeApp();

updateDisplay();

displayBars(expectedBars, [], "expected");

