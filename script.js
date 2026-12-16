// ==========================================================================
// Modern Calculator Logic (Vanilla JavaScript)
// ==========================================================================

const previousDisplay = document.getElementById("previous-operand");
const currentDisplay = document.getElementById("current-operand");
const buttonsContainer = document.querySelector(".buttons");
const operatorButtons = document.querySelectorAll("[data-operator]");

// Calculator state
const state = {
  currentValue: "0",
  previousValue: "",
  operator: null,
  shouldResetCurrent: false,
  hasError: false,
};

/**
 * Formats a numeric string for display while preserving trailing decimals
 * while the user is still typing (e.g., "12." or "0.00").
 */
function formatDisplayNumber(value) {
  if (state.hasError) {
    return value;
  }

  if (value === "" || value === "-") {
    return value || "0";
  }

  // Keep scientific notation (e.g., 1e-7 or 1e+21) intact
  if (value.includes("e") || value.includes("E")) {
    return value;
  }

  const isNegative = value.startsWith("-");
  const unsignedValue = isNegative ? value.slice(1) : value;
  const [integerPart, decimalPart] = unsignedValue.split(".");
  const parsedInteger = Number(integerPart);

  if (Number.isNaN(parsedInteger)) {
    return value;
  }

  const formattedInteger = `${isNegative ? "-" : ""}${parsedInteger.toLocaleString("en-US")}`;

  if (decimalPart !== undefined) {
    return `${formattedInteger}.${decimalPart}`;
  }

  return formattedInteger;
}

/**
 * Rounds floating-point results cleanly so expressions like 0.1 + 0.2
 * evaluate to 0.3 instead of 0.30000000000000004.
 */
function cleanFloat(num) {
  if (!Number.isFinite(num)) {
    return num;
  }
  const rounded = Number(num.toPrecision(12));
  return rounded === 0 ? 0 : rounded;
}

/**
 * Updates the calculator screen and highlights any active operator.
 */
function updateDisplay() {
  currentDisplay.textContent = formatDisplayNumber(state.currentValue);
  currentDisplay.classList.toggle("is-error", state.hasError);

  if (state.operator && state.previousValue !== "") {
    previousDisplay.textContent = `${formatDisplayNumber(state.previousValue)} ${state.operator}`;
  } else {
    previousDisplay.textContent = "";
  }

  operatorButtons.forEach((button) => {
    const isActive =
      button.dataset.operator === state.operator && state.shouldResetCurrent;
    button.classList.toggle("is-active", isActive);
  });
}

/**
 * Resets all state back to initial defaults (AC).
 */
function clearAll() {
  state.currentValue = "0";
  state.previousValue = "";
  state.operator = null;
  state.shouldResetCurrent = false;
  state.hasError = false;
  updateDisplay();
}

/**
 * Appends a digit (0-9) to the current input.
 */
function appendNumber(digit) {
  if (state.hasError) {
    clearAll();
  }

  if (state.shouldResetCurrent) {
    state.currentValue = digit;
    state.shouldResetCurrent = false;
    updateDisplay();
    return;
  }

  if (state.currentValue === "0") {
    state.currentValue = digit;
  } else if (state.currentValue.length < 16) {
    state.currentValue += digit;
  }

  updateDisplay();
}

/**
 * Appends a decimal point if one does not already exist in the current number.
 */
function appendDecimal() {
  if (state.hasError) {
    clearAll();
  }

  if (state.shouldResetCurrent) {
    state.currentValue = "0.";
    state.shouldResetCurrent = false;
    updateDisplay();
    return;
  }

  if (!state.currentValue.includes(".")) {
    state.currentValue += ".";
    updateDisplay();
  }
}

/**
 * Deletes the last entered character (DEL).
 */
function deleteLastDigit() {
  if (state.hasError) {
    clearAll();
    return;
  }

  if (state.shouldResetCurrent) {
    state.currentValue = "0";
    state.shouldResetCurrent = false;
    updateDisplay();
    return;
  }

  if (state.currentValue.length <= 1) {
    state.currentValue = "0";
  } else {
    state.currentValue = state.currentValue.slice(0, -1);
  }

  updateDisplay();
}

/**
 * Converts the current number to a percentage (divides by 100).
 */
function applyPercentage() {
  if (state.hasError) {
    return;
  }

  const numericValue = parseFloat(state.currentValue);
  if (Number.isNaN(numericValue)) {
    return;
  }

  state.currentValue = String(cleanFloat(numericValue / 100));
  updateDisplay();
}

/**
 * Performs the binary math operation between previousValue and currentValue.
 */
function performCalculation(first, second, operator) {
  switch (operator) {
    case "+":
      return cleanFloat(first + second);
    case "-":
      return cleanFloat(first - second);
    case "×":
      return cleanFloat(first * second);
    case "÷":
      if (second === 0) {
        return null;
      }
      return cleanFloat(first / second);
    default:
      return second;
  }
}

/**
 * Sets the selected operator (+, -, ×, ÷) and chains pending calculations.
 */
function chooseOperator(nextOperator) {
  if (state.hasError) {
    clearAll();
  }

  // Allow switching operators before entering the second number
  if (state.operator && state.shouldResetCurrent) {
    state.operator = nextOperator;
    updateDisplay();
    return;
  }

  if (state.previousValue !== "" && state.operator !== null) {
    const result = evaluateCurrentExpression();
    if (result === null) {
      return;
    }
  }

  state.previousValue = state.currentValue;
  state.operator = nextOperator;
  state.shouldResetCurrent = true;
  updateDisplay();
}

/**
 * Computes the current expression and updates state with the result or error.
 */
function evaluateCurrentExpression() {
  if (state.operator === null || state.previousValue === "") {
    return state.currentValue;
  }

  const first = parseFloat(state.previousValue);
  const second = parseFloat(state.currentValue);

  if (Number.isNaN(first) || Number.isNaN(second)) {
    return null;
  }

  const result = performCalculation(first, second, state.operator);

  if (result === null || !Number.isFinite(result)) {
    state.currentValue = "Cannot divide by 0";
    state.previousValue = "";
    state.operator = null;
    state.shouldResetCurrent = true;
    state.hasError = true;
    updateDisplay();
    return null;
  }

  state.currentValue = String(result);
  state.previousValue = "";
  state.operator = null;
  state.shouldResetCurrent = true;
  updateDisplay();
  return state.currentValue;
}

/**
 * Handles button clicks using event delegation.
 */
buttonsContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) {
    return;
  }

  const { number, operator, action } = button.dataset;

  if (number !== undefined) {
    appendNumber(number);
  } else if (operator !== undefined) {
    chooseOperator(operator);
  } else if (action === "decimal") {
    appendDecimal();
  } else if (action === "clear") {
    clearAll();
  } else if (action === "delete") {
    deleteLastDigit();
  } else if (action === "percent") {
    applyPercentage();
  } else if (action === "equals") {
    evaluateCurrentExpression();
  }
});

/**
 * Adds full keyboard support for fast desktop input.
 */
document.addEventListener("keydown", (event) => {
  const { key } = event;
  let matchingSelector = null;

  if (/^[0-9]$/.test(key)) {
    appendNumber(key);
    matchingSelector = `[data-number="${key}"]`;
  } else if (key === ".") {
    appendDecimal();
    matchingSelector = '[data-action="decimal"]';
  } else if (key === "+" || key === "-") {
    chooseOperator(key);
    matchingSelector = `[data-operator="${key}"]`;
  } else if (key === "*") {
    chooseOperator("×");
    matchingSelector = '[data-operator="×"]';
  } else if (key === "/") {
    event.preventDefault();
    chooseOperator("÷");
    matchingSelector = '[data-operator="÷"]';
  } else if (key === "%") {
    applyPercentage();
    matchingSelector = '[data-action="percent"]';
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    evaluateCurrentExpression();
    matchingSelector = '[data-action="equals"]';
  } else if (key === "Backspace") {
    deleteLastDigit();
    matchingSelector = '[data-action="delete"]';
  } else if (key === "Escape") {
    clearAll();
    matchingSelector = '[data-action="clear"]';
  }

  if (matchingSelector) {
    const activeButton = document.querySelector(matchingSelector);
    if (activeButton) {
      activeButton.classList.add("is-pressed");
      setTimeout(() => activeButton.classList.remove("is-pressed"), 120);
    }
  }
});

// Initialize display on first load
updateDisplay();
