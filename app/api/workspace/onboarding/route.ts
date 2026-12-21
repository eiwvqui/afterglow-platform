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
    typeof body.currentStep !== "number" ||
    !Number.isInteger(body.currentStep) ||
    body.currentStep < 1 ||
    body.currentStep > 7
  ) {
    return NextResponse.json(
      { error: "Invalid workspace information." },
      { status: 400 }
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
        completed_at: null,
      },
      { onConflict: "user_id" }
    );

  if (error) {
    console.error(
      "Workspace autosave failed:",
      error.message
    );

    return NextResponse.json(
      {
        error:
          "We couldn't save your progress. Please try again.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
  });
}