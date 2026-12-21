import { NextResponse } from "next/server";
export async function GET() {
  return NextResponse.json({
    data: {
      status: "ok",
      application: "LokaSponsor",
      databaseConfigured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
      paymentConfigured: Boolean(process.env.FINTAR_SECRET_KEY),
    },
    error: null,
  });
}
