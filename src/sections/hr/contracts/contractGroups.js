// A record's contracts as its tab shows them (contracts design §11.1), each
// group newest first, as they come. Pure.
export const contractGroups = (contracts, today) => ({
  current: contracts.find((contract) => contract.in_force) ?? null,
  upcoming: contracts.filter((contract) => contract.starts_on > today),
  earlier: contracts.filter((contract) => !contract.in_force && contract.starts_on <= today),
});
