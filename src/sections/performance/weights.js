// A template's weights (API doc §23.4): eight whole numbers keyed by criterion,
// 0 leaving a criterion out, summing to 100. Pure, so `node --test` loads it.

export const WEIGHT_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8"];

const asNumber = (value) => (value === "" || value == null ? 0 : Number(value));

export const weightTotal = (weights = {}) => WEIGHT_KEYS.reduce((sum, key) => sum + asNumber(weights[key]), 0);

export const weightsReady = (weights = {}) =>
  WEIGHT_KEYS.every((key) => {
    const value = weights[key];
    if (value === "" || value == null) return false;
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 && n <= 100;
  }) && weightTotal(weights) === 100;

export const weightsPayload = (weights = {}) =>
  Object.fromEntries(WEIGHT_KEYS.map((key) => [key, asNumber(weights[key])]));
