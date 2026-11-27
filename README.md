# Erriva

### Understand the error. Own the fix.

Erriva is an offline-first Java error explanation project designed to help beginner Java programmers understand errors and learn how to debug them.

Rather than simply identifying an error, Erriva explains what went wrong, why it might have happened, and what steps can help resolve it.

## Project Overview

- **Language focus:** Java
- **Project type:** Chrome Extension + Java Analysis Engine
- **Java version:** Java 21
- **Chrome extension:** Manifest V3
- **Release version:** 1.0.0
- **Development:** Release preparation

## Features

### Chrome Extension

- **Compiler Error Recognition:** Identifies supported Java compiler errors.
- **Runtime Error Recognition:** Explains supported Java runtime exceptions.
- **Simple Explanations:** Describes errors in beginner-friendly language.
- **Possible Causes:** Explains common reasons behind errors.
- **Fix Guidance:** Provides practical debugging steps.
- **Before & After Examples:** Demonstrates possible corrections using Java examples.
- **Stack Trace Analysis:** Extracts exception details, causes, suppressed exceptions, and stack frames.
- **Unknown Error Handling:** Provides a fallback when an error cannot be confidently recognized.
- **Input Validation:** Handles empty and oversized input.
- **Offline Processing:** Analyzes error messages locally without requiring a backend server.

### Java Analysis Engine

- Object-oriented error analysis.
- Compiler and runtime error recognition.
- Stack trace parsing and context extraction.
- Unified error analysis services.
- Concurrent batch analysis using Java ExecutorService.
- Structured analysis results and Markdown reports.

## Technology Stack

| Area | Technologies |
|---|---|
| Java Engine | Java 21, OOP, ExecutorService |
| Build System | Maven |
| Java Testing | JUnit |
| Extension | HTML5, CSS3, JavaScript |
| Browser Platform | Chrome Manifest V3 |
| Browser API | Chrome Storage API |
| Development | Visual Studio Code, Git, GitHub |

## Project Structure

```text
Erriva/
├── java-engine/
│   ├── src/
│   └── pom.xml
├── extension/
│   ├── assets/
│   ├── data/
│   ├── js/
│   │   ├── diagnostic-engine.js
│   │   └── popup.js
│   ├── tests/
│   │   └── diagnostic-engine.test.js
│   ├── manifest.json
│   ├── popup.html
│   └── popup.css
├── shared/
├── docs/
├── README.md
├── LICENSE
└── .gitignore
```

## How to Use Erriva

1. Copy a Java compiler error or runtime stack trace.
2. Open the Erriva Chrome extension.
3. Paste the error into the input area.
4. Click **Analyze error**.
5. Review the diagnosis, possible causes, debugging guidance, and suggested correction.
6. Apply the relevant changes to your Java code.

## Installation

Erriva can be loaded into Google Chrome as an unpacked extension.

1. Clone or download this repository.
2. Open `chrome://extensions/` in Google Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the repository's `extension` folder.
6. Open Erriva from the Chrome extensions menu.

No backend server is required to use the browser extension.

## Testing

### Java Engine

Run the Java test suite from the repository root:

```powershell
mvn -f .\java-engine\pom.xml clean test
```

### Chrome Extension

Check JavaScript syntax:

```powershell
node --check .\extension\js\diagnostic-engine.js
node --check .\extension\js\popup.js
```

Run extension tests:

```powershell
node --test .\extension\tests\diagnostic-engine.test.js
```

## Project Scope

Erriva is an educational error explanation tool, not an automatic Java code fixer or Java compiler.

The Chrome extension analyzes supplied error messages and stack traces using local JavaScript logic and structured error knowledge. It does not execute Java source code.

The separate Java engine demonstrates object-oriented error analysis and concurrent batch processing.

Because Erriva analyzes error information rather than executing the user's program, it cannot always determine the exact underlying cause or guarantee a correction for every situation.

## Future Improvements

Potential future improvements include:

- Expanding supported Java error patterns.
- Improving diagnostic accuracy and context extraction.
- Adding more real-world error examples.
- Exploring local error history and browser integration.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
