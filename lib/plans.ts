export const PLAN_LIMITS = {
  free: { workspaces: 1, staff: 300, robloxIntegrations: 2, discordIntegrations: 2 },
  premium: { workspaces: Infinity, staff: Infinity, robloxIntegrations: Infinity, discordIntegrations: Infinity },
} as const;

export type Plan = keyof typeof PLAN_LIMITS;

export function canUseFeature(plan: Plan, feature: "customBranding" | "advancedPermissions" | "applications" | "activityTracking") {
  return plan === "premium";
}