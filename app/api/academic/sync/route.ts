export async function POST() {
  return Response.json({ error: "Legacy academic sync is disabled. Use the admin grade import." }, { status: 410 });
}

export async function GET() {
  return Response.json({ error: "Legacy academic sync is disabled. Use the admin grade import." }, { status: 410 });
}
