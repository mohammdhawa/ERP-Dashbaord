// Which صادر register the screen opens (backend API doc §20.16): a
// documents.view holder's pick, else the caller's own when they are its
// إدارة's manager (§20.18 `reads_register`), else none. Pure.
export const registerToOpen = ({ abilities, canViewAll, picked }) => {
  if (canViewAll && /^[1-9]\d*$/.test(String(picked ?? ""))) return Number(picked);
  if (abilities?.reads_register && abilities.register) return abilities.register.id;
  if (canViewAll && abilities?.register) return abilities.register.id;
  return null;
};
