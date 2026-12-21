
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

  let body: { displayName?: string };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }

  if (typeof body.displayName !== "string") {
    return NextResponse.json(
      { error: "A valid display name is required." },
      { status: 400 }
    );
  }

  const displayName = body.displayName.trim();

  if (displayName.length < 2 || displayName.length > 40) {
    return NextResponse.json(
      { error: "Your display name must be between 2 and 40 characters." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
    })
    .eq("id", user.id)
    .select("display_name")
    .single();

  if (error || !data) {
    console.error("Account profile update failed:", error?.message);

    return NextResponse.json(
      { error: "We couldn't update your profile. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    displayName: data.display_name,
  });
}
