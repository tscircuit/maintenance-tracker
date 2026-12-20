import { afterEach, describe, expect, test } from "bun:test"
import React from "react"
import { renderToString } from "react-dom/server"
import { StatusGrid } from "../components/StatusGrid"
import { UptimeGraph } from "../components/UptimeGraph"
import { getOutages } from "../lib/get-outages"
import type { StatusCheck } from "../lib/types"
import { checkSnippetsPlaywrightTestHealth } from "../status-checks/check-snippets-playwright-test-health"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe("StatusGrid", () => {
  test("renders safely when checks array is empty", () => {
    expect(() => renderToString(<StatusGrid checks={[]} />)).not.toThrow()
  })
})

describe("UptimeGraph", () => {
  test("renders safely when checks array is empty", () => {
    expect(() => renderToString(<UptimeGraph checks={[]} />)).not.toThrow()
  })

  test("does not mark hours without data for a service as 100% error (bg-red-200) and discovers later-added services", () => {
    const checks: StatusCheck[] = [
      {
        timestamp: "2026-12-19T10:00:00.000Z",
        checks: [{ service: "svc-a", status: "ok" }],
      },
      {
        timestamp: "2026-12-19T11:00:00.000Z",
        checks: [
          { service: "svc-a", status: "ok" },
          { service: "svc-b", status: "ok" },
        ],
      },
    ]

    const html = renderToString(<UptimeGraph checks={checks} />)
    expect(html).toContain("svc-a")
    expect(html).toContain("svc-b")
    // svc-b has no checks in hour 10:00; vacuous every() previously painted it bg-red-200
    expect(html).not.toContain("bg-red-200")
  })
})

describe("getOutages", () => {
  test("ignores checks with invalid timestamps instead of emitting NaN outage durations", () => {
    const outages = getOutages([
      {
        timestamp: "not-a-date",
        checks: [{ service: "svc-a", status: "error" }],
      },
      {
        timestamp: "2026-12-19T10:00:00.000Z",
        checks: [{ service: "svc-a", status: "error" }],
      },
      {
        timestamp: "2026-12-19T10:15:00.000Z",
        checks: [{ service: "svc-a", status: "ok" }],
      },
    ])

    expect(outages).toHaveLength(1)
    expect(outages[0].duration).toBe(15 * 60 * 1000)
    expect(Number.isFinite(outages[0].duration)).toBe(true)
  })
})

describe("checkSnippetsPlaywrightTestHealth", () => {
  test("reports failure when GitHub returns an empty check_runs array", async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ check_runs: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as unknown as typeof fetch

    const result = await checkSnippetsPlaywrightTestHealth()
    expect(result.ok).toBe(false)
  })
})
