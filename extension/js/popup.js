
"use strict";

const input = document.getElementById("error-input");
const characterCount = document.getElementById("character-count");
const clearButton = document.getElementById("clear-button");
const analyzeButton = document.getElementById("analyze-button");
const validationMessage = document.getElementById("validation-message");
const resultSection = document.getElementById("result-section");
const resultContent = document.getElementById("result-content");

// ==========================================
// 1. DOM HELPERS
// ==========================================

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

function addList(parent, items) {
  const list = document.createElement("ul");
  const safeItems = Array.isArray(items) ? items : [];

  for (const item of safeItems) {
    list.appendChild(createElement("li", "", item));
  }

  if (safeItems.length === 0) {
    list.appendChild(
      createElement(
        "li",
        "",
        "No additional information available."
      )
    );
  }

  parent.appendChild(list);
}

function addSection(parent, title, items, className = "") {
  const section = createElement(
    "section",
    `diagnosis-section ${className}`
  );

  section.appendChild(
    createElement("h3", "diagnosis-heading", title)
  );

  if (typeof items === "string") {
    section.appendChild(
      createElement("p", "diagnosis-description", items)
    );
  } else {
    addList(section, items);
  }

  parent.appendChild(section);
}

// ==========================================
// 2. CODE EXAMPLES
// ==========================================

function addCodeExamples(parent, analysis) {
  const incorrectCode =
    analysis.incorrect ?? analysis.incorrectExample;

  const correctedCode =
    analysis.corrected ?? analysis.correctedExample;

  if (!incorrectCode && !correctedCode) {
    return;
  }

  const section = createElement("section", "fix-card");

  section.appendChild(
    createElement(
      "h3",
      "diagnosis-heading",
      "Your correction"
    )
  );

  if (incorrectCode) {
    section.appendChild(
      createElement(
        "p",
        "example-label example-before",
        "BEFORE"
      )
    );

    section.appendChild(
      createElement("pre", "code-example", incorrectCode)
    );
  }

  if (correctedCode) {
    section.appendChild(
      createElement(
        "p",
        "example-label example-after",
        "AFTER"
      )
    );

    section.appendChild(
      createElement("pre", "code-example", correctedCode)
    );
  }

  parent.appendChild(section);
}

// ==========================================
// 3. EXCEPTION DETAIL CHECK
// ==========================================

function hasExceptionDetails(exception) {
  if (!exception || typeof exception !== "object") {
    return false;
  }

  const frames = Array.isArray(exception.frames)
    ? exception.frames
    : [];

  if (
    exception.exceptionType ||
    exception.exceptionMessage ||
    frames.length > 0
  ) {
    return true;
  }

  const causes = Array.isArray(exception.causes)
    ? exception.causes
    : [];

  const suppressed = Array.isArray(exception.suppressed)
    ? exception.suppressed
    : [];

  return (
    causes.some(hasExceptionDetails) ||
    suppressed.some(hasExceptionDetails)
  );
}

// ==========================================
// 4. STACK FRAME DISPLAY
// ==========================================

function getFrameLocation(frame) {
  if (frame.sourceDescription) {
    return frame.sourceDescription;
  }

  if (frame.hasSourceLocation) {
    return `${frame.fileName}:${frame.lineNumber}`;
  }

  if (frame.fileName) {
    return frame.fileName;
  }

  return "Source location unavailable";
}

function addStackFrames(parent, frames) {
  if (!Array.isArray(frames) || frames.length === 0) {
    return;
  }

  const list = document.createElement("ul");

  for (const frame of frames) {
    const className = frame.className || "Unknown class";
    const methodName = frame.methodName || "Unknown method";
    const location = getFrameLocation(frame);

    list.appendChild(
      createElement(
        "li",
        "",
        `${className}.${methodName} — ${location}`
      )
    );
  }

  parent.appendChild(list);
}

// ==========================================
// 5. RECURSIVE EXCEPTION DISPLAY
// ==========================================

function addExceptionNode(parent, exception, relationship = "") {
  if (!exception || typeof exception !== "object") {
    return;
  }

  const node = relationship
    ? createElement("div", "diagnosis-section")
    : parent;

  const exceptionType = exception.exceptionType || "Exception";

  if (relationship) {
    node.appendChild(
      createElement(
        "h3",
        "diagnosis-heading",
        `${relationship}: ${exceptionType}`
      )
    );
  } else if (exception.exceptionType) {
    node.appendChild(
      createElement(
        "p",
        "diagnosis-description",
        `Exception: ${exception.exceptionType}`
      )
    );
  }

  if (exception.exceptionMessage) {
    node.appendChild(
      createElement(
        "p",
        "diagnosis-description",
        `Message: ${exception.exceptionMessage}`
      )
    );
  }

  addStackFrames(node, exception.frames);

  const causes = Array.isArray(exception.causes)
    ? exception.causes
    : [];

  for (const cause of causes) {
    addExceptionNode(node, cause, "Caused by");
  }

  const suppressed = Array.isArray(exception.suppressed)
    ? exception.suppressed
    : [];

  for (const suppressedException of suppressed) {
    addExceptionNode(
      node,
      suppressedException,
      "Suppressed"
    );
  }

  if (relationship) {
    parent.appendChild(node);
  }
}

// ==========================================
// 6. STACK TRACE CONTEXT
// ==========================================

function addContext(parent, context) {
  if (!context || !hasExceptionDetails(context)) {
    return;
  }

  const section = createElement("section", "context-card");

  section.appendChild(
    createElement(
      "h3",
      "diagnosis-heading",
      "Stack-trace context"
    )
  );

  addExceptionNode(section, context);

  parent.appendChild(section);
}

// ==========================================
// 7. RESULT RENDERING
// ==========================================

function renderResult(analysis) {
  resultContent.replaceChildren();

  const card = createElement(
    "article",
    "result-card diagnosis-card"
  );

  const categoryName =
    analysis.category === "COMPILER"
      ? "COMPILER ERROR"
      : analysis.category === "RUNTIME"
        ? "RUNTIME ERROR"
        : "UNRECOGNIZED ERROR";

  card.appendChild(
    createElement(
      "span",
      `category-label category-${analysis.category.toLowerCase()}`,
      categoryName
    )
  );

  card.appendChild(
    createElement("h2", "result-title", analysis.title)
  );

  addSection(
    card,
    "What went wrong?",
    analysis.explanation,
    "explanation-section"
  );

  addSection(
    card,
    "Why did this happen?",
    analysis.causes ?? analysis.possibleCauses
  );

  addCodeExamples(card, analysis);

  addSection(
    card,
    "How to fix it",
    analysis.steps ?? analysis.debuggingSteps
  );

  // Runtime and unsupported exceptions can both
  // contain useful stack-trace information.
  if (
    analysis.category === "RUNTIME" ||
    analysis.category === "UNKNOWN"
  ) {
    addContext(card, analysis.context);
  }

  card.appendChild(
    createElement(
      "p",
      "diagnosis-footer",
      "Diagnosis complete · Analyzed locally"
    )
  );

  resultContent.appendChild(card);
  resultSection.hidden = false;
}

// ==========================================
// 8. CHARACTER COUNT
// ==========================================

function updateCharacterCount() {
  characterCount.textContent =
    `${input.value.length} / ${ErrivaDiagnosticEngine.MAX_INPUT_LENGTH}`;
}

input.addEventListener("input", updateCharacterCount);

// ==========================================
// 9. CLEAR BUTTON
// ==========================================

clearButton.addEventListener("click", () => {
  input.value = "";
  validationMessage.textContent = "";

  resultContent.replaceChildren();
  resultSection.hidden = true;

  updateCharacterCount();
  input.focus();
});

// ==========================================
// 10. ANALYZE BUTTON
// ==========================================

analyzeButton.addEventListener("click", () => {
  validationMessage.textContent = "";
  resultContent.replaceChildren();
  resultSection.hidden = true;

  const result = ErrivaDiagnosticEngine.analyze(input.value);

  if (!result.valid) {
    validationMessage.textContent = result.message;
    input.focus();
    return;
  }

  renderResult(result.analysis);
});

// ==========================================
// 11. INITIALIZATION
// ==========================================

updateCharacterCount();
