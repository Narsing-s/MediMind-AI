export function syntheticPatientModeEnabled(): boolean {
  return process.env.NODE_ENV !== "production" &&
    process.env.MEDIMIND_ENABLE_SYNTHETIC_PATIENTS === "true";
}
