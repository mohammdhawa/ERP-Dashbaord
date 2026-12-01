// The units' stamps and the letterhead (backend API doc §20.3, §20.4). Pure.

const IMAGE_TYPES = ["image/png", "image/jpeg"];
const MAX_BYTES = 2 * 1024 * 1024;

const imageOk = ({ type, size }) => IMAGE_TYPES.includes(type) && size <= MAX_BYTES;

export const stampFileProblem = (file) =>
  imageOk(file) ? null : "الختم يجب أن يكون صورة PNG أو JPG لا يتجاوز حجمها 2 ميغابايت.";

export const letterheadFileProblem = (file) =>
  imageOk(file) ? null : "الصورة يجب أن تكون PNG أو JPG لا يتجاوز حجمها 2 ميغابايت.";

// The server's flat, root-first list as a tree in reading order, each unit
// with its depth. A unit whose parent is not in the list (the «بلا ختم» filter
// leaves parents out) is placed at the top.
export const indentedUnits = (units) => {
  const list = units ?? [];
  const ids = new Set(list.map((u) => u.id));
  const children = new Map();
  for (const unit of list) {
    const parent = ids.has(unit.parent_id) ? unit.parent_id : null;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(unit);
  }
  const out = [];
  const walk = (parent, depth) => {
    for (const unit of children.get(parent) ?? []) {
      out.push({ ...unit, depth });
      walk(unit.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
};
