
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// ==========================================
// SETUP: LOAD ERRIVA DIAGNOSTIC ENGINE
// ==========================================

const enginePath = path.join(
  __dirname,
  "..",
  "js",
  "diagnostic-engine.js"
);

const source = fs.readFileSync(enginePath, "utf8");
const window = {};

vm.runInNewContext(source, { window });

const engine = window.ErrivaDiagnosticEngine;

// ==========================================
// COMMON DIAGNOSTIC CHECKS
// ==========================================

function checkDiagnostic(message, expectedId, expectedCategory) {
  const result = engine.analyze(message);

  assert.equal(result.valid, true);
  assert.equal(result.analysis.id, expectedId);
  assert.equal(result.analysis.category, expectedCategory);

  assert.ok(result.analysis.title);
  assert.ok(result.analysis.explanation);
  assert.ok(Array.isArray(result.analysis.causes));
  assert.ok(Array.isArray(result.analysis.steps));
  assert.ok(result.analysis.incorrect);
  assert.ok(result.analysis.corrected);
}

// ==========================================
// 1. COMPILER ERROR TESTS
// ==========================================

test("Cannot Find Symbol", () => {
  checkDiagnostic(
    "Main.java:5: error: cannot find symbol",
    "COMPILER_CANNOT_FIND_SYMBOL",
    "COMPILER"
  );
});

test("Incompatible Types", () => {
  checkDiagnostic(
    "error: incompatible types: String cannot be converted to int",
    "COMPILER_INCOMPATIBLE_TYPES",
    "COMPILER"
  );
});

test("Semicolon Expected", () => {
  checkDiagnostic(
    "error: ';' expected",
    "COMPILER_SEMICOLON_EXPECTED",
    "COMPILER"
  );
});

test("Missing Return Statement", () => {
  checkDiagnostic(
    "error: missing return statement",
    "COMPILER_MISSING_RETURN",
    "COMPILER"
  );
});

test("Uninitialized Variable", () => {
  checkDiagnostic(
    "error: variable score might not have been initialized",
    "COMPILER_UNINITIALIZED_VARIABLE",
    "COMPILER"
  );
});

test("Illegal Start of Expression", () => {
  checkDiagnostic(
    "error: illegal start of expression",
    "COMPILER_ILLEGAL_START",
    "COMPILER"
  );
});

test("Reached End of File", () => {
  checkDiagnostic(
    "error: reached end of file while parsing",
    "COMPILER_REACHED_END_OF_FILE",
    "COMPILER"
  );
});

test("Non-static Reference", () => {
  checkDiagnostic(
    "error: non-static variable count cannot be referenced from a static context",
    "COMPILER_NON_STATIC_REFERENCE",
    "COMPILER"
  );
});

// ==========================================
// 2. RUNTIME ERROR TESTS
// ==========================================

test("NullPointerException", () => {
  checkDiagnostic(
    "java.lang.NullPointerException: value is null",
    "RUNTIME_NULL_POINTER",
    "RUNTIME"
  );
});

test("ArrayIndexOutOfBoundsException", () => {
  checkDiagnostic(
    "java.lang.ArrayIndexOutOfBoundsException: Index 5 out of bounds for length 3",
    "RUNTIME_ARRAY_INDEX",
    "RUNTIME"
  );
});

test("ArithmeticException", () => {
  checkDiagnostic(
    "java.lang.ArithmeticException: / by zero",
    "RUNTIME_ARITHMETIC",
    "RUNTIME"
  );
});

test("NumberFormatException", () => {
  checkDiagnostic(
    'java.lang.NumberFormatException: For input string: "hello"',
    "RUNTIME_NUMBER_FORMAT",
    "RUNTIME"
  );
});

test("ClassCastException", () => {
  checkDiagnostic(
    "java.lang.ClassCastException: String cannot be cast to Integer",
    "RUNTIME_CLASS_CAST",
    "RUNTIME"
  );
});

// ==========================================
// 3. UNKNOWN ERROR TESTS
// ==========================================

test("Unsupported exception uses unknown fallback", () => {
  const result = engine.analyze(
    "java.lang.IllegalStateException: Unexpected state"
  );

  assert.equal(result.valid, true);
  assert.equal(result.analysis.category, "UNKNOWN");
  assert.equal(result.analysis.id, "UNKNOWN");
});

test("Ordinary text uses unknown fallback", () => {
  const result = engine.analyze(
    "Hello, this is ordinary text."
  );

  assert.equal(result.valid, true);
  assert.equal(result.analysis.category, "UNKNOWN");
});

// ==========================================
// 4. INPUT VALIDATION TESTS
// ==========================================

test("Rejects empty input", () => {
  assert.equal(engine.analyze("").valid, false);
});

test("Rejects whitespace-only input", () => {
  assert.equal(engine.analyze("     ").valid, false);
});

test("Rejects input exceeding maximum length", () => {
  const input = "a".repeat(engine.MAX_INPUT_LENGTH + 1);

  assert.equal(engine.analyze(input).valid, false);
});

test("Accepts input at maximum length", () => {
  const input = "a".repeat(engine.MAX_INPUT_LENGTH);

  assert.equal(engine.analyze(input).valid, true);
});

// ==========================================
// 5. BASIC STACK TRACE TESTS
// ==========================================

test("Recognizes exception without java.lang prefix", () => {
  checkDiagnostic(
    "NullPointerException: value is null",
    "RUNTIME_NULL_POINTER",
    "RUNTIME"
  );
});

test("Extracts stack trace source location", () => {
  const result = engine.parseStackTrace(
    "java.lang.NullPointerException: value is null\n" +
    "\tat Main.main(Main.java:5)"
  );

  assert.equal(
    result.exceptionType,
    "java.lang.NullPointerException"
  );

  assert.equal(result.frames.length, 1);
  assert.equal(result.frames[0].className, "Main");
  assert.equal(result.frames[0].methodName, "main");
  assert.equal(result.frames[0].fileName, "Main.java");
  assert.equal(result.frames[0].lineNumber, 5);
});

// ==========================================
// 6. ADVANCED STACK TRACE TESTS
// ==========================================

test("Extracts multiple stack frames", () => {
  const result = engine.parseStackTrace(
    "java.lang.NullPointerException: value is null\n" +
    "\tat Main.calculate(Main.java:15)\n" +
    "\tat Main.main(Main.java:8)"
  );

  assert.equal(result.exceptionType, "java.lang.NullPointerException");
  assert.equal(result.frames.length, 2);

  assert.equal(result.frames[0].methodName, "calculate");
  assert.equal(result.frames[0].lineNumber, 15);

  assert.equal(result.frames[1].methodName, "main");
  assert.equal(result.frames[1].lineNumber, 8);
});

test("Extracts the underlying cause and its stack frames", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.main(Main.java:10)\n" +
    "Caused by: java.lang.NullPointerException: value is null\n" +
    "\tat Main.calculate(Main.java:20)"
  );

  assert.equal(result.exceptionType, "java.lang.RuntimeException");
  assert.equal(result.frames.length, 1);
  assert.equal(result.frames[0].methodName, "main");

  assert.equal(result.causes.length, 1);
  assert.equal(
    result.causes[0].exceptionType,
    "java.lang.NullPointerException"
  );
  assert.equal(result.causes[0].exceptionMessage, "value is null");
  assert.equal(result.causes[0].frames.length, 1);
  assert.equal(result.causes[0].frames[0].methodName, "calculate");
});

test("Extracts suppressed exceptions and their stack frames", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Operation failed\n" +
    "\tat Main.main(Main.java:10)\n" +
    "\tSuppressed: java.io.IOException: Cleanup failed\n" +
    "\t\tat Main.close(Main.java:25)"
  );

  assert.equal(result.exceptionType, "java.lang.RuntimeException");
  assert.equal(result.frames.length, 1);

  assert.equal(result.suppressed.length, 1);
  assert.equal(
    result.suppressed[0].exceptionType,
    "java.io.IOException"
  );
  assert.equal(result.suppressed[0].exceptionMessage, "Cleanup failed");
  assert.equal(result.suppressed[0].frames.length, 1);
  assert.equal(result.suppressed[0].frames[0].methodName, "close");
});

test("Extracts nested causes", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.main(Main.java:10)\n" +
    "Caused by: java.io.IOException: File operation failed\n" +
    "\tat Main.read(Main.java:20)\n" +
    "Caused by: java.lang.NullPointerException: Missing file reference\n" +
    "\tat Main.open(Main.java:30)"
  );

  assert.equal(result.causes.length, 1);
  assert.equal(result.causes[0].exceptionType, "java.io.IOException");

  assert.equal(result.causes[0].causes.length, 1);
  assert.equal(
    result.causes[0].causes[0].exceptionType,
    "java.lang.NullPointerException"
  );
});

test("Handles Unknown Source stack frame", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Something failed\n" +
    "\tat Main.calculate(Unknown Source)"
  );

  assert.equal(result.frames.length, 1);
  assert.equal(result.frames[0].fileName, null);
  assert.equal(result.frames[0].lineNumber, -1);
  assert.equal(result.frames[0].hasSourceLocation, false);
});

test("Handles Native Method stack frame", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Native failure\n" +
    "\tat java.lang.Thread.currentThread(Native Method)"
  );

  assert.equal(result.frames.length, 1);
  assert.equal(result.frames[0].methodName, "currentThread");
  assert.equal(result.frames[0].fileName, null);
  assert.equal(result.frames[0].hasSourceLocation, false);
});

test("Removes Java module prefix from stack frame", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Module test\n" +
    "\tat java.base/java.lang.Thread.run(Thread.java:840)"
  );

  assert.equal(result.frames.length, 1);
  assert.equal(result.frames[0].className, "java.lang.Thread");
  assert.equal(result.frames[0].methodName, "run");
  assert.equal(result.frames[0].fileName, "Thread.java");
  assert.equal(result.frames[0].lineNumber, 840);
});

test("Recognizes custom exception header", () => {
  const result = engine.parseStackTrace(
    "com.example.PaymentException: Payment failed\n" +
    "\tat com.example.PaymentService.process(PaymentService.java:42)"
  );

  assert.equal(
    result.exceptionType,
    "com.example.PaymentException"
  );

  assert.equal(result.exceptionMessage, "Payment failed");
  assert.equal(result.frames.length, 1);
  assert.equal(result.frames[0].methodName, "process");
});

test("Ignores stack frames with invalid line numbers", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Invalid location\n" +
    "\tat Main.calculate(Main.java:0)\n" +
    "\tat Main.main(Main.java:10)"
  );

  assert.equal(result.frames.length, 1);
  assert.equal(result.frames[0].methodName, "main");
  assert.equal(result.frames[0].lineNumber, 10);
});

// ==========================================
// 7. ADDITIONAL STACK TRACE EDGE CASES
// ==========================================

test("Extracts multiple sibling suppressed exceptions", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Operation failed\n" +
    "\tat Main.run(Main.java:10)\n" +
    "\tSuppressed: java.io.IOException: First cleanup failed\n" +
    "\t\tat Main.closeFirst(Main.java:20)\n" +
    "\tSuppressed: java.sql.SQLException: Second cleanup failed\n" +
    "\t\tat Main.closeSecond(Main.java:30)"
  );

  assert.equal(result.suppressed.length, 2);

  assert.equal(
    result.suppressed[0].exceptionType,
    "java.io.IOException"
  );
  assert.equal(result.suppressed[0].frames[0].methodName, "closeFirst");

  assert.equal(
    result.suppressed[1].exceptionType,
    "java.sql.SQLException"
  );
  assert.equal(result.suppressed[1].frames[0].methodName, "closeSecond");
});

test("Extracts suppressed exceptions inside an underlying cause", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.main(Main.java:10)\n" +
    "Caused by: java.io.IOException: File operation failed\n" +
    "\tat Main.read(Main.java:20)\n" +
    "\tSuppressed: java.io.IOException: Resource cleanup failed\n" +
    "\t\tat Main.close(Main.java:30)"
  );

  assert.equal(result.causes.length, 1);

  const cause = result.causes[0];

  assert.equal(cause.exceptionType, "java.io.IOException");
  assert.equal(cause.suppressed.length, 1);

  assert.equal(
    cause.suppressed[0].exceptionType,
    "java.io.IOException"
  );
  assert.equal(cause.suppressed[0].frames[0].methodName, "close");
});

test("Expands shared stack frames from ... N more", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.main(Main.java:10)\n" +
    "\tat Main.process(Main.java:15)\n" +
    "Caused by: java.lang.IllegalArgumentException: Invalid value\n" +
    "\tat Main.validate(Main.java:25)\n" +
    "\t... 1 more"
  );

  assert.equal(result.frames.length, 2);
  assert.equal(result.causes.length, 1);

  const cause = result.causes[0];

  assert.equal(cause.frames.length, 2);
  assert.equal(cause.frames[0].methodName, "validate");
  assert.equal(cause.frames[1].methodName, "process");
  assert.equal(cause.frames[1].lineNumber, 15);
});

test("Ignores invalid shared stack frame counts", () => {
  const zeroCount = engine.parseStackTrace(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.main(Main.java:10)\n" +
    "Caused by: java.lang.IllegalArgumentException: Invalid value\n" +
    "\tat Main.validate(Main.java:25)\n" +
    "\t... 0 more"
  );

  assert.equal(zeroCount.causes[0].frames.length, 1);

  const excessiveCount = engine.parseStackTrace(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.main(Main.java:10)\n" +
    "Caused by: java.lang.IllegalArgumentException: Invalid value\n" +
    "\tat Main.validate(Main.java:25)\n" +
    "\t... 5 more"
  );

  assert.equal(excessiveCount.causes[0].frames.length, 1);
});

test("Expands shared stack frames inside suppressed exceptions", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.main(Main.java:10)\n" +
    "\tat Main.process(Main.java:15)\n" +
    "\tSuppressed: java.io.IOException: Cleanup failed\n" +
    "\t\tat Main.close(Main.java:25)\n" +
    "\t\t... 1 more"
  );

  assert.equal(result.suppressed.length, 1);

  const suppressed = result.suppressed[0];

  assert.equal(suppressed.frames.length, 2);
  assert.equal(suppressed.frames[0].methodName, "close");
  assert.equal(suppressed.frames[1].methodName, "process");
  assert.equal(suppressed.frames[1].lineNumber, 15);
});

test("Expands shared frames across nested causes", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.main(Main.java:10)\n" +
    "\tat Main.process(Main.java:15)\n" +
    "Caused by: java.io.IOException: File operation failed\n" +
    "\tat Main.read(Main.java:20)\n" +
    "\t... 1 more\n" +
    "Caused by: java.lang.IllegalArgumentException: Invalid value\n" +
    "\tat Main.validate(Main.java:30)\n" +
    "\t... 2 more"
  );

  assert.equal(result.causes.length, 1);

  const firstCause = result.causes[0];

  assert.equal(firstCause.frames.length, 2);
  assert.equal(firstCause.frames[0].methodName, "read");
  assert.equal(firstCause.frames[1].methodName, "process");

  assert.equal(firstCause.causes.length, 1);

  const secondCause = firstCause.causes[0];

  assert.equal(secondCause.frames.length, 3);
  assert.equal(secondCause.frames[0].methodName, "validate");
  assert.equal(secondCause.frames[1].methodName, "read");
  assert.equal(secondCause.frames[2].methodName, "process");
});

// ==========================================
// 8. NEW STACK TRACE REGRESSION TESTS
// ==========================================

test("Extracts source filename when line number is missing", () => {
  const result = engine.parseStackTrace(
    "java.lang.NullPointerException: Something went wrong\n" +
    "\tat com.example.Main.calculate(Main.java)"
  );

  assert.equal(result.frames.length, 1);

  const frame = result.frames[0];

  assert.equal(frame.className, "com.example.Main");
  assert.equal(frame.methodName, "calculate");
  assert.equal(frame.fileName, "Main.java");
  assert.equal(frame.lineNumber, -1);
  assert.equal(frame.hasSourceLocation, false);
  assert.equal(frame.sourceDescription, null);
});

test("Preserves Unknown Source description", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Something failed\n" +
    "\tat com.example.Main.run(Unknown Source)"
  );

  assert.equal(result.frames.length, 1);

  const frame = result.frames[0];

  assert.equal(frame.fileName, null);
  assert.equal(frame.lineNumber, -1);
  assert.equal(frame.sourceDescription, "Unknown Source");
  assert.equal(frame.hasSourceLocation, false);
});

test("Preserves Native Method description", () => {
  const result = engine.parseStackTrace(
    "java.lang.RuntimeException: Native failure\n" +
    "\tat java.lang.Thread.currentThread(Native Method)"
  );

  assert.equal(result.frames.length, 1);

  const frame = result.frames[0];

  assert.equal(frame.className, "java.lang.Thread");
  assert.equal(frame.methodName, "currentThread");
  assert.equal(frame.fileName, null);
  assert.equal(frame.lineNumber, -1);
  assert.equal(frame.sourceDescription, "Native Method");
  assert.equal(frame.hasSourceLocation, false);
});

test("Extracts incomplete stack frames without parentheses", () => {
  const result = engine.parseStackTrace(
    "java.lang.NullPointerException: Something went wrong\n" +
    "\tat com.example.Main.process\n" +
    "\tat com.example.Main.main"
  );

  assert.equal(result.frames.length, 2);

  assert.equal(result.frames[0].className, "com.example.Main");
  assert.equal(result.frames[0].methodName, "process");
  assert.equal(result.frames[0].fileName, null);
  assert.equal(result.frames[0].lineNumber, -1);
  assert.equal(result.frames[0].hasSourceLocation, false);

  assert.equal(result.frames[1].methodName, "main");
});

test("Preserves unsupported exception details and stack frames", () => {
  const result = engine.analyze(
    "java.lang.IllegalArgumentException: Invalid user input\n" +
    "\tat com.example.Main.validate(Main.java:25)\n" +
    "\tat com.example.Main.main(Main.java:10)"
  );

  assert.equal(result.valid, true);
  assert.equal(result.analysis.category, "UNKNOWN");

  const context = result.analysis.context;

  assert.equal(
    context.exceptionType,
    "java.lang.IllegalArgumentException"
  );

  assert.equal(
    context.exceptionMessage,
    "Invalid user input"
  );

  assert.equal(context.frames.length, 2);
  assert.equal(context.frames[0].methodName, "validate");
  assert.equal(context.frames[0].lineNumber, 25);
  assert.equal(context.frames[1].methodName, "main");
});

// ==========================================
// 9. TOP-LEVEL EXCEPTION PRIORITIZATION
// ==========================================

test("Top-level RuntimeException takes priority over nested NullPointerException", () => {
  const result = engine.analyze(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.start(Main.java:10)\n" +
    "Caused by: java.lang.NullPointerException: Missing object\n" +
    "\tat Main.find(Main.java:20)"
  );

  assert.equal(result.valid, true);
  assert.equal(result.analysis.category, "UNKNOWN");
  assert.equal(result.analysis.id, "UNKNOWN");

  assert.equal(
    result.analysis.context.exceptionType,
    "java.lang.RuntimeException"
  );

  assert.equal(result.analysis.context.causes.length, 1);

  assert.equal(
    result.analysis.context.causes[0].exceptionType,
    "java.lang.NullPointerException"
  );
});

test("Top-level IllegalStateException takes priority over nested NumberFormatException", () => {
  const result = engine.analyze(
    "java.lang.IllegalStateException: Invalid application state\n" +
    "\tat Main.start(Main.java:10)\n" +
    "Caused by: java.lang.NumberFormatException: Invalid number\n" +
    "\tat Main.parse(Main.java:20)"
  );

  assert.equal(result.valid, true);
  assert.equal(result.analysis.category, "UNKNOWN");
  assert.equal(result.analysis.id, "UNKNOWN");

  assert.equal(
    result.analysis.context.exceptionType,
    "java.lang.IllegalStateException"
  );

  assert.equal(
    result.analysis.context.causes[0].exceptionType,
    "java.lang.NumberFormatException"
  );
});

test("Top-level supported exception is diagnosed even when another exception is nested", () => {
  const result = engine.analyze(
    "java.lang.NullPointerException: Main object is null\n" +
    "\tat Main.start(Main.java:10)\n" +
    "Caused by: java.lang.IllegalStateException: Invalid state\n" +
    "\tat Main.find(Main.java:20)"
  );

  assert.equal(result.valid, true);
  assert.equal(result.analysis.category, "RUNTIME");
  assert.equal(result.analysis.id, "RUNTIME_NULL_POINTER");

  assert.equal(
    result.analysis.context.exceptionType,
    "java.lang.NullPointerException"
  );

  assert.equal(
    result.analysis.context.causes[0].exceptionType,
    "java.lang.IllegalStateException"
  );
});

test("Nested supported exception inside a suppressed exception does not override the main exception", () => {
  const result = engine.analyze(
    "java.lang.RuntimeException: Application failed\n" +
    "\tat Main.start(Main.java:10)\n" +
    "\tSuppressed: java.lang.NullPointerException: Cleanup failed\n" +
    "\t\tat Main.close(Main.java:20)"
  );

  assert.equal(result.valid, true);
  assert.equal(result.analysis.category, "UNKNOWN");
  assert.equal(result.analysis.id, "UNKNOWN");

  assert.equal(
    result.analysis.context.exceptionType,
    "java.lang.RuntimeException"
  );

  assert.equal(result.analysis.context.suppressed.length, 1);

  assert.equal(
    result.analysis.context.suppressed[0].exceptionType,
    "java.lang.NullPointerException"
  );
});
