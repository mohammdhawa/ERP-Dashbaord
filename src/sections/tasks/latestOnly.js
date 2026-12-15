// Wraps an async function so that only the latest call answers: a call
// overtaken by a later one resolves to `undefined`, whether it succeeded or
// failed. A search box asks again on every pause in typing, and the earlier
// answer may arrive last. Pure.
export const latestOnly = (fn) => {
  let latest = 0;
  return async (...args) => {
    const mine = ++latest;
    try {
      const result = await fn(...args);
      return mine === latest ? result : undefined;
    } catch (error) {
      if (mine === latest) throw error;
      return undefined;
    }
  };
};
