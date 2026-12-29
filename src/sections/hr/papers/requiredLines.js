// «الأوراق المطلوبة» as it is edited: the whole list, saved at once (API doc
// §8.8). A line names a type, and everyone or some job titles. Pure.

export const linesFrom = (requirements) =>
  requirements.map(({ type, for_everyone, job_titles }) => ({
    type: type.value,
    for_everyone,
    job_titles: job_titles.map(({ id, name }) => ({ value: id, label: name })),
  }));

export const newLine = () => ({ type: "", for_everyone: true, job_titles: [] });

/** { index: message }. A line whose titles were all deleted is asked for one: it would require nothing. */
export const lineProblems = (lines) => {
  const problems = {};
  lines.forEach(({ type, for_everyone, job_titles }, index) => {
    if (type === "") problems[index] = "نوع الورقة مطلوب.";
    else if (lines.findIndex((line) => line.type === type) < index) problems[index] = "كل نوع يرد مرة واحدة في القائمة.";
    else if (!for_everyone && job_titles.length === 0) problems[index] = "اختر مسمى وظيفياً واحداً على الأقل، أو اجعلها للجميع.";
  });
  return problems;
};

export const toPut = (lines) => ({
  requirements: lines.map(({ type, for_everyone, job_titles }) => ({
    type,
    for_everyone,
    ...(for_everyone ? {} : { job_title_ids: job_titles.map(({ value }) => value) }),
  })),
});

const signature = (lines) =>
  toPut(lines)
    .requirements.map(({ type, job_title_ids }) => `${type}:${job_title_ids ? [...job_title_ids].sort((a, b) => a - b) : "*"}`)
    .sort()
    .join("|");

/** Whether they ask the same, whatever the order. */
export const sameLines = (a, b) => signature(a) === signature(b);

/** A 422's `requirements.{index}.…` keys as { index: first message }. */
export const serverProblems = (errors) => {
  const problems = {};
  for (const [key, messages] of Object.entries(errors ?? {})) {
    const index = /^requirements\.(\d+)\./.exec(key)?.[1];
    if (index !== undefined) problems[index] ??= [messages].flat()[0];
  }
  return problems;
};
