export function GET() {
  return Response.json({ error: "The HTTP sample-data seeder is disabled." }, { status: 410 });
}

export function POST() {
  return Response.json({ error: "The HTTP sample-data seeder is disabled." }, { status: 410 });
}
