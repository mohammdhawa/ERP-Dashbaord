// The absence page's filter state (API doc §14.4): one day's, with which of two
// states it lists. Kept apart from the screen so what a hand-edited URL may
// mean is testable under plain Node.
import { ABSENT_SORT_KEYS, NOT_YET_STATE } from "../../redux/actions/attendanceParams.js";
import { dailyFiltersFromSearch, defaultDailyFilters } from "./dailyFilters.js";

// "" is those whose shift has ended, the server's own default.
export const ABSENT_STATES = [
  { value: "", label: "غائبون" },
  { value: NOT_YET_STATE, label: "لم يسجّلوا بعد" },
];

export const defaultAbsentFilters = (now = new Date()) => ({ ...defaultDailyFilters(now), state: "" });

/** What an empty page may say: of that day alone, and of these filters. */
export const absentEmptyMessage = ({ state, date }, today) => {
  if (state === "") return "لا يوجد غائبون في هذا اليوم ضمن الفلاتر المحددة";
  return date < today
    ? "انتهى دوام ذلك اليوم، ومن لم يحضر تجده في «غائبون»."
    : "لا أحد بدأ دوامه ولم يسجّل حضوره ضمن الفلاتر المحددة.";
};

export const absentFiltersFromSearch = (get, defaults) => ({
  ...dailyFiltersFromSearch(get, defaults, ABSENT_SORT_KEYS),
  state: get("state") === NOT_YET_STATE ? NOT_YET_STATE : "",
});
