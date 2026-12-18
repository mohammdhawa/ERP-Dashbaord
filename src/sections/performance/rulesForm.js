// The company's rules by quarter (API doc §23.5). Always sent whole: the
// three tables by score and the five numbers. Pure, so `node --test` loads it.

export const RULE_SCORES = [5, 4, 3, 2];
export const RULE_TABLES = ["absences", "lateness", "tasks"];
export const RULE_NUMBERS = ["min_day_share", "min_weight_share", "entry_days", "review_days", "review_request_days"];

const text = (value) => (value == null ? "" : String(value));
const number = (value) => (value === "" || value == null ? null : Number(value));

export const rulesToForm = (rules = {}) => ({
  ...Object.fromEntries(
    RULE_TABLES.map((table) => [table, Object.fromEntries(RULE_SCORES.map((score) => [score, text(rules[table]?.[score])]))])
  ),
  ...Object.fromEntries(RULE_NUMBERS.map((key) => [key, text(rules[key])])),
});

export const rulesPayload = (form) => ({
  ...Object.fromEntries(
    RULE_TABLES.map((table) => [table, Object.fromEntries(RULE_SCORES.map((score) => [score, number(form[table]?.[score])]))])
  ),
  ...Object.fromEntries(RULE_NUMBERS.map((key) => [key, number(form[key])])),
});
