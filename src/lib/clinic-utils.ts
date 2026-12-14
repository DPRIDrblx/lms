export function isOnlineClinic(clinic: any): boolean {
  if (!clinic) return false;
  if (Boolean(clinic.is_online)) return true;
  const branchName = String(clinic.branch?.name || "").toLowerCase();
  return branchName.includes("online") || branchName.includes("nto");
}
