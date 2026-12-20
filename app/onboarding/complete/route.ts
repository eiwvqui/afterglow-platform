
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

  let body: { draft?: Record<string, unknown> };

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
    Array.isArray(body.draft)
  ) {
    return NextResponse.json(
      { error: "Your workspace information is invalid." },
      { status: 400 }
    );
  }

  const { data: workspaceId, error } = await supabase.rpc(
    "complete_workspace_onboarding",
    { input_draft: body.draft }
  );

  if (error || !workspaceId) {
    console.error("Workspace creation failed:", error?.message);

    return NextResponse.json(
      {
        error:
          error?.message ||
          "We couldn't create your workspace. Please review your information and try again.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    workspaceId,
  });
}
