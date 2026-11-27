
(() => {
  "use strict";

  const MAX_INPUT_LENGTH = 100000;

  // ==========================================
  // 1. COMPILER ERRORS
  // ==========================================

  const compilerErrors = [
    {
      id: "COMPILER_CANNOT_FIND_SYMBOL",
      title: "Cannot Find Symbol",
      explanation: "The compiler cannot resolve a referenced variable, method, or class.",
      causes: [
        "A variable or method name is misspelled.",
        "The referenced variable is outside its scope.",
        "A required class or import is missing."
      ],
      steps: [
        "Read the symbol name in the compiler message.",
        "Check spelling and capitalization.",
        "Verify that the symbol is declared and accessible.",
        "Check imports and method signatures."
      ],
      incorrect: "int total = 10;\nSystem.out.println(totl);",
      corrected: "int total = 10;\nSystem.out.println(total);",
      pattern: /cannot find symbol/i
    },
    {
      id: "COMPILER_INCOMPATIBLE_TYPES",
      title: "Incompatible Types",
      explanation: "A value cannot be assigned or converted to the required type.",
      causes: [
        "The assigned value has an incompatible type.",
        "A method returns an unexpected type.",
        "A conversion requires an explicit cast or different logic."
      ],
      steps: [
        "Read the required and found types.",
        "Check the variable declaration.",
        "Check the expression or method return type.",
        "Use a valid conversion when appropriate."
      ],
      incorrect: 'int age = "20";',
      corrected: 'int age = Integer.parseInt("20");',
      pattern: /incompatible types:/i
    },
    {
      id: "COMPILER_SEMICOLON_EXPECTED",
      title: "Semicolon Expected",
      explanation: "The compiler expected a semicolon or encountered invalid syntax.",
      causes: [
        "A statement is missing its terminating semicolon.",
        "A nearby syntax mistake confused the parser."
      ],
      steps: [
        "Check the reported line and the line before it.",
        "Look for missing semicolons.",
        "Check parentheses, braces, and surrounding syntax.",
        "Compile again after correcting the statement."
      ],
      incorrect: "int number = 10\nSystem.out.println(number);",
      corrected: "int number = 10;\nSystem.out.println(number);",
      pattern: /';'\s*expected/i
    },
    {
      id: "COMPILER_MISSING_RETURN",
      title: "Missing Return Statement",
      explanation: "A method that must return a value does not return one on every required path.",
      causes: [
        "A return statement is missing.",
        "Only some branches return a value.",
        "A conditional path reaches the end of the method."
      ],
      steps: [
        "Check the method's declared return type.",
        "Review all if-else branches.",
        "Ensure every reachable path returns a compatible value.",
        "Use void only if the method should not return a value."
      ],
      incorrect: "static int getNumber() {\n    int number = 10;\n}",
      corrected: "static int getNumber() {\n    int number = 10;\n    return number;\n}",
      pattern: /missing return statement/i
    },
    {
      id: "COMPILER_UNINITIALIZED_VARIABLE",
      title: "Variable Might Not Have Been Initialized",
      explanation: "A local variable may be used before a value has been assigned.",
      causes: [
        "A local variable was declared without an initial value.",
        "A conditional branch does not assign the variable.",
        "The compiler cannot guarantee assignment before use."
      ],
      steps: [
        "Find the variable named in the compiler message.",
        "Check where it is declared.",
        "Ensure it receives a value on every path before use.",
        "Initialize it with a suitable value when appropriate."
      ],
      incorrect: "int score;\nSystem.out.println(score);",
      corrected: "int score = 0;\nSystem.out.println(score);",
      pattern: /variable\s+\S+\s+might not have been initialized/i
    },
    {
      id: "COMPILER_ILLEGAL_START",
      title: "Illegal Start of Expression",
      explanation: "The compiler encountered code that is not valid in the current location.",
      causes: [
        "A method was declared inside another method.",
        "A brace is missing or misplaced.",
        "An expression contains invalid Java syntax."
      ],
      steps: [
        "Check the reported line and the lines above it.",
        "Verify that braces and parentheses are balanced.",
        "Check whether methods and statements are placed correctly.",
        "Compile again after correcting the syntax."
      ],
      incorrect: "public void first() {\n    public void second() {}\n}",
      corrected: "public void first() {\n    second();\n}\npublic void second() {}",
      pattern: /illegal start of expression/i
    },
    {
      id: "COMPILER_REACHED_END_OF_FILE",
      title: "Reached End of File While Parsing",
      explanation: "The compiler reached the end of the source file while expecting more code.",
      causes: [
        "A closing brace is missing.",
        "A class or method body was not closed.",
        "An earlier syntax error left the code incomplete."
      ],
      steps: [
        "Check the opening and closing braces.",
        "Review the end of the file.",
        "Verify that every class and method body is closed.",
        "Compile again after fixing the incomplete structure."
      ],
      incorrect: 'class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello");\n    }\n',
      corrected: 'class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello");\n    }\n}',
      pattern: /reached end of file while parsing/i
    },
    {
      id: "COMPILER_NON_STATIC_REFERENCE",
      title: "Non-static Reference from Static Context",
      explanation: "An instance member was accessed without an object from a static context.",
      causes: [
        "An instance variable was accessed directly from a static method.",
        "An instance method was called without creating an object.",
        "Static and instance members were confused."
      ],
      steps: [
        "Identify whether the referenced member is static or instance-based.",
        "Create an object when accessing an instance member.",
        "Use static only when the member logically belongs to the class.",
        "Check the member declaration and the calling code."
      ],
      incorrect: "class Main {\n    int count = 10;\n    public static void main(String[] args) {\n        System.out.println(count);\n    }\n}",
      corrected: "class Main {\n    int count = 10;\n    public static void main(String[] args) {\n        Main obj = new Main();\n        System.out.println(obj.count);\n    }\n}",
      pattern: /non-static (?:variable|method)\s+.+?\s+cannot be referenced from a static context/i
    }
  ];

  // ==========================================
  // 2. RUNTIME ERRORS
  // ==========================================

  const runtimeErrors = [
    {
      id: "RUNTIME_NULL_POINTER",
      title: "Null Pointer Exception",
      explanation: "Your program attempted to use a reference whose value is null.",
      causes: [
        "An object was never initialized.",
        "A method returned null.",
        "A variable was explicitly assigned null."
      ],
      steps: [
        "Find the first relevant stack-trace line.",
        "Identify the reference being accessed.",
        "Check where that reference receives its value.",
        "Initialize the object or handle null safely."
      ],
      incorrect: 'String name = null;\nSystem.out.println(name.length());',
      corrected: 'String name = "Erriva";\nSystem.out.println(name.length());',
      pattern: /(?:^|\b)(?:java\.lang\.)?NullPointerException\b/i
    },
    {
      id: "RUNTIME_ARRAY_INDEX",
      title: "Array Index Out of Bounds Exception",
      explanation: "Your program tried to access an array using an invalid index.",
      causes: [
        "The index is negative.",
        "The index is greater than or equal to the array length.",
        "A loop uses an incorrect boundary."
      ],
      steps: [
        "Identify the invalid index.",
        "Check the array length.",
        "Remember that array indexes start at zero.",
        "Use index < array.length as the usual loop condition."
      ],
      incorrect: "int[] nums = {10, 20, 30};\nSystem.out.println(nums[3]);",
      corrected: "int[] nums = {10, 20, 30};\nSystem.out.println(nums[2]);",
      pattern: /(?:^|\b)(?:java\.lang\.)?ArrayIndexOutOfBoundsException\b/i
    },
    {
      id: "RUNTIME_ARITHMETIC",
      title: "Arithmetic Exception",
      explanation: "An arithmetic operation could not be completed.",
      causes: [
        "Integer division by zero.",
        "A remainder operation uses zero as its divisor."
      ],
      steps: [
        "Locate the arithmetic expression.",
        "Check the divisor's value.",
        "Handle zero before performing division or remainder."
      ],
      incorrect: "int result = 10 / 0;",
      corrected: "int divisor = 2;\nif (divisor != 0) {\n    int result = 10 / divisor;\n}",
      pattern: /(?:^|\b)(?:java\.lang\.)?ArithmeticException\b/i
    },
    {
      id: "RUNTIME_NUMBER_FORMAT",
      title: "Number Format Exception",
      explanation: "A string could not be converted into the requested numeric type.",
      causes: [
        "The string contains non-numeric characters.",
        "The string is empty.",
        "The number is outside the supported range."
      ],
      steps: [
        "Inspect the string being converted.",
        "Check the expected numeric format.",
        "Validate the input before parsing.",
        "Handle NumberFormatException when input may be invalid."
      ],
      incorrect: 'int number = Integer.parseInt("twenty");',
      corrected: 'try {\n    int number = Integer.parseInt("20");\n} catch (NumberFormatException ex) {\n    System.out.println("Invalid number");\n}',
      pattern: /(?:^|\b)(?:java\.lang\.)?NumberFormatException\b/i
    },
    {
      id: "RUNTIME_CLASS_CAST",
      title: "Class Cast Exception",
      explanation: "An object was cast to a type that is incompatible with its actual runtime type.",
      causes: [
        "The object's actual type differs from the expected type.",
        "An incorrect inheritance or casting assumption was made."
      ],
      steps: [
        "Check the object's actual runtime type.",
        "Verify that the target type is compatible.",
        "Use instanceof before casting when the type is uncertain."
      ],
      incorrect: 'Object value = "Hello";\nInteger number = (Integer) value;',
      corrected: 'Object value = "Hello";\nif (value instanceof String text) {\n    System.out.println(text);\n}',
      pattern: /(?:^|\b)(?:java\.lang\.)?ClassCastException\b/i
    }
  ];

  // ==========================================
  // 3. STACK TRACE PARSING
  // ==========================================

  function parseStackTrace(input) {
    const lines = input.split(/\r?\n/);

    const headerPattern =
      /^(?:Exception in thread "[^"]+"\s+)?([\p{ID_Start}_$][\p{ID_Continue}$]*(?:\.[\p{ID_Start}_$][\p{ID_Continue}$]*)*)(?::\s*(.*))?$/u;

    // Standard Java stack frame with source information.
    const framePattern = /^at\s+(.+)\.([^.(]+)\(([^()]*)\)$/;

    // Incomplete Java stack frame without parentheses.
    const incompleteFramePattern = /^at\s+(.+)\.([^.(]+)$/;

    const sharedFramesPattern = /^\.\.\.\s+(\d+)\s+more$/;

    function createNode(headerText) {
      const header = headerText.match(headerPattern);

      if (!header) return null;

      return {
        exceptionType: header[1],
        exceptionMessage: header[2] ?? null,
        frames: [],
        causes: [],
        suppressed: []
      };
    }

    function parseFrame(line) {
      const match = line.match(framePattern);
      const incompleteMatch = line.match(incompleteFramePattern);

      const frameMatch = match || incompleteMatch;

      if (!frameMatch) return null;

      let className = frameMatch[1];

      // Remove module or class-loader prefixes.
      const separator = className.lastIndexOf("/");

      if (separator >= 0) {
        className = className.slice(separator + 1);
      }

      const methodName = frameMatch[2];
      const source = match ? match[3] : null;

      let fileName = null;
      let lineNumber = -1;
      let sourceDescription = null;

      if (source === "Unknown Source" || source === "Native Method") {
        sourceDescription = source;
      } else if (source !== null) {
        const location = source.match(/^(.+\.java)(?::(\d+))?$/);

        if (!location) return null;

        fileName = location[1];

        if (location[2] !== undefined) {
          lineNumber = Number(location[2]);

          if (!Number.isSafeInteger(lineNumber) || lineNumber <= 0) {
            return null;
          }
        }
      }

      if (!className.trim() || !methodName.trim()) {
        return null;
      }

      return {
        className,
        methodName,
        fileName,
        lineNumber,
        sourceDescription,
        hasSourceLocation: fileName !== null && lineNumber > 0
      };
    }

    let root = null;
    let currentNode = null;
    let suppressedParent = null;
    let previousMarker = null;
    let activeParent = null;

    for (const rawLine of lines) {
      const line = rawLine.trim();

      if (!line) continue;

      // Underlying cause.
      if (line.startsWith("Caused by:")) {
        const cause = createNode(
          line.slice("Caused by:".length).trim()
        );

        if (!cause || !currentNode) continue;

        activeParent = currentNode;
        currentNode.causes.push(cause);
        currentNode = cause;

        suppressedParent = null;
        previousMarker = "cause";
        continue;
      }

      // Suppressed exception.
      if (line.startsWith("Suppressed:")) {
        const suppressed = createNode(
          line.slice("Suppressed:".length).trim()
        );

        if (!suppressed || !currentNode) continue;

        const parent =
          previousMarker === "suppressed" && suppressedParent
            ? suppressedParent
            : currentNode;

        activeParent = parent;
        parent.suppressed.push(suppressed);

        suppressedParent = parent;
        currentNode = suppressed;
        previousMarker = "suppressed";
        continue;
      }

      // Expand shared stack frames omitted by Java.
      const sharedMatch = line.match(sharedFramesPattern);

      if (sharedMatch && currentNode && activeParent) {
        const count = Number(sharedMatch[1]);

        if (
          Number.isSafeInteger(count) &&
          count > 0 &&
          count <= activeParent.frames.length
        ) {
          const sharedFrames = activeParent.frames.slice(-count);

          currentNode.frames.push(
            ...sharedFrames.map(frame => ({ ...frame }))
          );
        }

        continue;
      }

      // Primary exception.
      if (!root) {
        root = createNode(line);

        if (root) {
          currentNode = root;
        }

        continue;
      }

      // Stack frame belonging to the active exception.
      const frame = parseFrame(line);

      if (frame && currentNode) {
        currentNode.frames.push(frame);
      }
    }

    if (!root) {
      return {
        exceptionType: null,
        exceptionMessage: null,
        frames: [],
        causes: [],
        suppressed: []
      };
    }

    return {
      exceptionType: root.exceptionType,
      exceptionMessage: root.exceptionMessage,
      frames: root.frames,
      causes: root.causes,
      suppressed: root.suppressed
    };
  }

  // ==========================================
  // 4. UNKNOWN ERROR FALLBACK
  // ==========================================

  function makeUnknown(input, context) {
    return {
      originalMessage: input,
      category: "UNKNOWN",
      id: "UNKNOWN",
      title: "Unsupported Java Error",
      explanation: "Erriva could not identify a supported Java error in this message.",
      possibleCauses: [
        "The error type may not be supported yet.",
        "The message may not contain a recognizable Java diagnostic."
      ],
      debuggingSteps: [
        "Check the error name in the compiler message or stack trace.",
        "Include the complete error message and stack trace.",
        "Review the relevant line of Java code.",
        "Check the surrounding code for related mistakes."
      ],
      incorrectExample: "",
      correctedExample: "",
      context
    };
  }

  // ==========================================
  // 5. MAIN ANALYSIS FUNCTION
  // ==========================================

  function analyze(input) {
    if (typeof input !== "string" || input.trim().length === 0) {
      return {
        valid: false,
        message: "Please provide a Java error message."
      };
    }

    if (input.length > MAX_INPUT_LENGTH) {
      return {
        valid: false,
        message: "The error message exceeds the maximum allowed length of 100000 characters."
      };
    }

    const context = parseStackTrace(input);

    // Compiler diagnostics.
    const compilerMatch = compilerErrors.find(error =>
      error.pattern.test(input)
    );

    if (compilerMatch) {
      return {
        valid: true,
        analysis: {
          originalMessage: input,
          category: "COMPILER",
          ...compilerMatch,
          context
        }
      };
    }

    // Runtime exceptions.
    // Match only the top-level exception.
    // Nested causes and suppressed exceptions must not override it.
    const runtimeMatch = runtimeErrors.find(error =>
      error.pattern.test(context.exceptionType || "")
    );

    if (runtimeMatch) {
      return {
        valid: true,
        analysis: {
          originalMessage: input,
          category: "RUNTIME",
          ...runtimeMatch,
          context
        }
      };
    }

    return {
      valid: true,
      analysis: makeUnknown(input, context)
    };
  }

  // ==========================================
  // 6. PUBLIC API
  // ==========================================

  window.ErrivaDiagnosticEngine = Object.freeze({
    analyze,
    parseStackTrace,
    MAX_INPUT_LENGTH
  });
})();
