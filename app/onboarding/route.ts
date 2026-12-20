
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in again." },
      { status: 401 }
    );
  }

  let body: {
    draft?: Record<string, unknown>;
    currentStep?: number;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }

  if (
    !body.draft ||
    typeof body.draft !== "object" ||
    Array.isArray(body.draft) ||
    !Number.isInteger(body.currentStep) ||
    (body.currentStep as number) < 1 ||
    (body.currentStep as number) > 7
  ) {
    return NextResponse.json(
      { error: "Your onboarding information is incomplete or invalid." },
      { status: 400 }
    );
  }

  const { data: existing, error: lookupError } = await supabase
    .from("workspace_onboarding")
    .select("completed_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (lookupError) {
    console.error("Onboarding lookup failed:", lookupError.message);
    return NextResponse.json(
      { error: "Unable to check your onboarding progress." },
      { status: 500 }
    );
  }

  if (existing?.completed_at) {
    return NextResponse.json(
      { error: "Your workspace setup has already been completed." },
      { status: 409 }
    );
  }

  const { error } = await supabase
    .from("workspace_onboarding")
    .upsert(
      {
        user_id: user.id,
        draft: body.draft,
        current_step: body.currentStep,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

  if (error) {
    console.error("Onboarding save failed:", error.message);
    return NextResponse.json(
      { error: "We couldn't save your progress. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
