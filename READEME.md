# CadenceLock Lite
## Keystroke Rhythm Authenticator

CadenceLock Lite is a browser-based keystroke rhythm authentication application built using **HTML, CSS, and Vanilla JavaScript**.

It enrolls a user's typing rhythm through three repetitions of a custom passphrase and uses the recorded timing pattern to evaluate subsequent verification attempts.

## Features

- Custom passphrase creation
- Three-repetition rhythm enrollment
- High-resolution keystroke timing using `performance.now()`
- Keyboard event handling with `keydown`
- Ignores held-key repeats using `event.repeat`
- Backspace and Delete key handling
- Clipboard paste and drop prevention
- LocalStorage profile persistence
- Configurable similarity threshold
- Normalized Rhythm Mode
- Strict Millisecond Mode
- Expected vs. actual cadence visualization
- Numeric similarity score
- Success and failure feedback
- History of the last five verification attempts
- Responsive user interface

## Technologies Used

- HTML5
- CSS3
- Vanilla JavaScript
- Browser LocalStorage API
- Performance Timing API

## How to Run

1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` using Live Server.
4. Enter a custom passphrase.
5. Complete the three enrollment repetitions.
6. Wait for the profile to be saved.
7. Start verification and type the same passphrase again.
8. View the similarity score and authentication result.

## How It Works

### 1. Enrollment

The user creates a custom passphrase and types it three times.

The application records the timestamp of each accepted character using:

`performance.now()`

It calculates the interval between consecutive keystrokes and averages the three enrollment samples to create an expected rhythm profile.

The profile is saved in browser LocalStorage.

### 2. Verification

During verification, the application records a new sequence of keystroke intervals.

It compares the new rhythm with the stored profile using the selected comparison mode.

The resulting similarity score is checked against the configured threshold.

- If the score meets or exceeds the threshold, verification is accepted.
- If the score is below the threshold, verification is denied.

### 3. Similarity Calculation

CadenceLock supports two comparison modes.

**Normalized Rhythm Mode**

This mode compares relative typing patterns rather than absolute typing speeds.

Each interval is divided by the average interval of its attempt. The application then calculates the average absolute difference between corresponding normalized intervals.

The final score is:

`Similarity = max(0, min(100, 100 × (1 − averageDifference)))`

**Strict Millisecond Mode**

This mode compares actual timing differences in milliseconds.

For each interval, the difference is divided by the greater of the expected interval and 50 milliseconds. The differences are capped at 1 before calculating the average.

The final score is:

`Similarity = max(0, min(100, 100 × (1 − averageDifference)))`

## Organizer Questions and Answers

### Q1. If a user types 5 letters, presses Backspace twice, and then holds Shift for a capital letter, how does the keydown handler keep timestamps synchronized? Show where.

The application maintains two parallel arrays:

- `typedCharacters` stores the accepted characters.
- `timestamps` stores their corresponding timestamps.

When Backspace is pressed, the keydown handler removes the last character and its corresponding timestamp:

```javascript
typedCharacters.pop();
timestamps.pop();

intervals = calculateIntervals(timestamps);
```

This ensures that both arrays remain synchronized.

The application also ignores non-character keys using:

```javascript
if (event.key.length !== 1) return;
```

Therefore, pressing Shift itself does not add a character or timestamp. When a capital letter is entered,