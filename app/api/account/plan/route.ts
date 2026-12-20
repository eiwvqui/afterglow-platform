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

  let body: { plan?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }

  if (body.plan !== "free") {
    return NextResponse.json(
      {
        error:
          "Only the Free plan can currently be activated. Premium checkout is coming soon.",
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabase.rpc("select_free_account_plan");

  if (error) {
    console.error("Free plan selection failed:", error.message);
    return NextResponse.json(
      {
        error:
          "We couldn't save your plan. Please try again after setup is complete.",
      },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      {
        error:
          "A plan has already been selected for this account. Please refresh the page.",
      },
      { status: 409 }
    );
  }

  return NextResponse.json({ success: true, plan: "free" });
}
