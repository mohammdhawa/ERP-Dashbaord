// The kinds of paper, from `types` of GET /hr/paper-requirements (API doc
// §8.8): the server says what each asks and which permission reads it, so no
// list is kept here. `has(permission)` is the reader's. Pure.
//
// This narrows what is OFFERED. Which rows and types a reader reaches is the
// server's, decided per employee.
export const readableTypes = (types, has) => types.filter(({ needs }) => !needs || has(needs));

/** What HR may put on a record, or accept a sent paper as. */
export const addableTypes = (types, has) => readableTypes(types, has).filter((type) => type.hr_adds);

/** What a tab's filter offers. */
export const offeredTypes = (tab, types, has) => (tab === "review" ? addableTypes : readableTypes)(types, has);

/** The query without a type its tab does not offer: the filter could neither show nor clear it. */
export const withOffered = (query, offered) => (offered.some(({ value }) => String(value) === query.type) ? query : { ...query, type: "" });

/** The names of the kinds this reader is not shown (design §8). */
export const hiddenLabels = (types, has) => types.filter(({ needs }) => needs && !has(needs)).map(({ label }) => label);

export const typeOf = (types, value) => types.find((type) => type.value === Number(value));

/** False for one that takes no last day: when a contract ends is said on the contract itself (API doc §8.9). */
export const takesExpiry = (types, value) => typeOf(types, value)?.has_expiry !== false;
