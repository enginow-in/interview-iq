export const isPlainObject = (value) => {
  return value !== null && typeof value === "object" && !Array.isArray(value);
};

export const validateNonEmptyString = (value, fieldName, { minLen = 1, maxLen = 5000 } = {}) => {
  if (typeof value !== "string") {
    return { field: fieldName, message: `${fieldName} must be a string.` };
  }
  const trimmed = value.trim();
  if (trimmed.length < minLen) {
    return { field: fieldName, message: `${fieldName} must be at least ${minLen} characters.` };
  }
  if (trimmed.length > maxLen) {
    return { field: fieldName, message: `${fieldName} must be at most ${maxLen} characters.` };
  }
  return null;
};

export const validateOptionalString = (value, fieldName, opts) => {
  if (value === undefined || value === null) return null;
  return validateNonEmptyString(value, fieldName, opts);
};

export const validateRequiredNumber = (value, fieldName, { min = -Infinity, max = Infinity, integer = false } = {}) => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return { field: fieldName, message: `${fieldName} must be a number.` };
  }
  if (value < min || value > max) {
    return { field: fieldName, message: `${fieldName} must be between ${min} and ${max}.` };
  }
  if (integer && !Number.isInteger(value)) {
    return { field: fieldName, message: `${fieldName} must be an integer.` };
  }
  return null;
};

export const validateOptionalArray = (value, fieldName) => {
  if (value === undefined || value === null) return null;
  if (!Array.isArray(value)) {
    return { field: fieldName, message: `${fieldName} must be an array.` };
  }
  return null;
};

export const validateArrayOfStrings = (value, fieldName, { minLen = 1, maxLen = 2000 } = {}) => {
  const err = validateOptionalArray(value, fieldName);
  if (err) return err;
  if (!Array.isArray(value)) return null;

  for (let i = 0; i < value.length; i++) {
    const item = value[i];
    if (typeof item !== "string") {
      return { field: fieldName, message: `${fieldName}[${i}] must be a string.` };
    }
    if (item.trim().length < minLen) {
      return { field: fieldName, message: `${fieldName}[${i}] must be at least ${minLen} characters.` };
    }
    if (item.trim().length > maxLen) {
      return { field: fieldName, message: `${fieldName}[${i}] must be at most ${maxLen} characters.` };
    }
  }

  return null;
};

export const validateInterviewQuestionIndex = (questionIndex, interviewQuestionsLength) => {
  if (typeof questionIndex !== "number" || Number.isNaN(questionIndex)) {
    return { field: "questionIndex", message: "questionIndex must be a number." };
  }
  if (!Number.isInteger(questionIndex)) {
    return { field: "questionIndex", message: "questionIndex must be an integer." };
  }
  if (questionIndex < 0 || questionIndex >= interviewQuestionsLength) {
    return {
      field: "questionIndex",
      message: `questionIndex must be between 0 and ${Math.max(0, interviewQuestionsLength - 1)}.`,
    };
  }
  return null;
};

export const validateNonNegativeNumber = (value, fieldName, { integer = false } = {}) => {
  return validateRequiredNumber(value, fieldName, { min: 0, max: Infinity, integer });
};

