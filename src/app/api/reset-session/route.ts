import { NextResponse } from "next/server";
import { getSessionRepository } from "@/lib/tony_beta3";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const sessionId = (body.session_id || body.sessionId || "").trim();
    const isTestMode = process.env.USA_AUTOPARTSBOT_TEST_MODE === "true";

    if (!sessionId) {
      return NextResponse.json(
        { reset: false, error: "Session ID is required" },
        { status: 400 }
      );
    }

    // Update Firebase session status to reset only when NOT in test mode
    if (!isTestMode) {
      try {
        const { db } = await import("../../lib/firebase");
        const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
        const sessionRef = doc(db, "quinbot_sessions", sessionId);
        await setDoc(sessionRef, {
          sessionId,
          status: "reset",
          updatedAt: serverTimestamp(),
        });
      } catch (fbErr) {
        console.error("[Reset API] Firebase reset update error (non-blocking):", fbErr);
      }
    }

    // Directly delete session in Tony Beta 3 repository (usaautopartsbot_chat_sessions)
    let deleted = false;
    let deleteError: string | null = null;
    try {
      deleted = await getSessionRepository().deleteSession(sessionId);
    } catch (err: any) {
      deleteError = err?.message || "Failed to delete session";
      console.error("[Reset API] Session deletion error:", err);
    }

    return NextResponse.json({
      reset: !deleteError,
      session_id: sessionId,
      deleted,
      ...(deleteError ? { error: deleteError } : {}),
    });
  } catch (err: any) {
    console.error("[Reset API] Unexpected reset error:", err);
    return NextResponse.json(
      { reset: false, error: err?.message || "Internal server error during session reset" },
      { status: 500 }
    );
  }
}
