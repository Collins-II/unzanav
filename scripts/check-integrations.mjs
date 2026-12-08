import nextEnv from "@next/env";
import { serviceUrl } from "../lib/service-url.mjs";

nextEnv.loadEnvConfig(process.cwd(), process.argv.includes("--development"));

const probeStudent = "integration-connectivity-check";
const services = [
  {
    name: "Central admin",
    url: process.env.ADMIN_APP_URL,
    headers: { "x-student-app-key": process.env.STUDENT_APP_API_KEY },
    prefix: "/api/integration/",
    endpoints: [
      { path: "programmes", arrays: ["programmes"] },
      { path: "campus", arrays: ["timetable", "announcements", "departments"] },
      { path: `bookings?studentId=${probeStudent}`, arrays: ["bookings"], student: true },
      { path: `assessments?studentId=${probeStudent}`, arrays: ["assessments"], student: true },
    ],
  },
  {
    name: "InternBridge",
    url: process.env.INTERNBRIDGE_URL,
    headers: { Authorization: process.env.INTERNBRIDGE_API_KEY ? `Bearer ${process.env.INTERNBRIDGE_API_KEY}` : undefined },
    prefix: "/api/v1/",
    endpoints: [
      { path: "opportunities?page=1&limit=1", arrays: ["data"], paginated: true },
      { path: `applications?studentId=${probeStudent}`, arrays: ["data"] },
    ],
  },
];

let failures = 0;
for (const service of services) {
  let base;
  try {
    const url = serviceUrl(service.url);
    if (!url || Object.values(service.headers).some(value => !value?.trim())) throw new Error();
    base = new URL(`${url}${service.prefix}`);
  } catch {
    console.error(`FAIL ${service.name}: configure an HTTPS service URL (HTTP allowed only on loopback) and server-only API key.`);
    failures++;
    continue;
  }
  console.log(`${service.name}: ${base.origin}`);
  for (const endpoint of service.endpoints) {
    const label = endpoint.path.split("?")[0];
    try {
      const response = await fetch(new URL(endpoint.path, base), {
        headers: service.headers,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(25000),
      });
      const body = await response.json();
      if (endpoint.student && response.status === 404 && body.code === "STUDENT_NOT_FOUND") {
        console.log(`PASS ${label}: authenticated; diagnostic student correctly not found.`);
        continue;
      }
      if (!response.ok || !endpoint.arrays.every(key => Array.isArray(body?.[key])) ||
        (endpoint.paginated && (!Number.isSafeInteger(body.meta?.total) || body.meta.total < 0))) {
        console.error(`FAIL ${label}: HTTP ${response.status}; unexpected service response.`);
        failures++;
      } else {
        console.log(`PASS ${label}: HTTP ${response.status}; response contract verified.`);
      }
    } catch (error) {
      console.error(`FAIL ${label}: ${error.cause?.code || error.name}. Check the service logs and URL/TLS configuration.`);
      failures++;
    }
  }
}
console.log("Read-only checks only. No bookings, applications, assessments or profiles were written.");
console.log("Student-specific eligibility and write workflows require an authenticated test account.");
process.exitCode = failures ? 1 : 0;
