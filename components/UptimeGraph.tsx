import React from "react"
import { renderToString } from "react-dom/server"
import { getOutages } from "../lib/get-outages"
import type { StatusCheck } from "lib/types"

export function UptimeGraph({ checks }: { checks: StatusCheck[] }) {
  const services = Array.from(
    new Set(checks.flatMap((check) => check.checks.map((c) => c.service))),
  )

  // Create a map of ISO UTC hour keys to checks for deterministic locale-independent sorting
  const hourChecksMap = new Map<string, StatusCheck[]>()
  const hours: string[] = []

  // Build the map and hours array in a single pass through checks
  for (const check of checks) {
    const date = new Date(check.timestamp)
    if (Number.isNaN(date.getTime())) continue
    const hourKey = `${date.toISOString().slice(0, 13)}:00:00.000Z`

    if (!hourChecksMap.has(hourKey)) {
      hourChecksMap.set(hourKey, [])
      hours.push(hourKey)
    }
    hourChecksMap.get(hourKey)!.push(check)
  }

  // Sort ISO UTC hour strings chronologically
  hours.sort()

  console.log("rendering uptime graph...", hours.length)

  return (
    <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 overflow-hidden">
      <h3 className="text-lg font-semibold mb-4">Uptime History</h3>
      <div className="space-y-4 sm:overflow-visible overflow-x-auto pb-2">
        {services.map((service) => (
          <div key={service} className="relative">
            <div className="text-sm font-medium mb-1">{service}</div>
            <div className="grid grid-flow-col auto-cols-fr gap-px w-full sm:overflow-visible overflow-x-auto">
              {hours.map((hour) => {
                const hourChecks = hourChecksMap.get(hour) || []
                const serviceChecks = hourChecks.flatMap((check) =>
                  check.checks.filter((c) => c.service === service),
                )
                const hasChecks = serviceChecks.length > 0
                const hasError = serviceChecks.some(
                  (check) => check.status === "error",
                )
                const allErrors =
                  hasChecks &&
                  serviceChecks.every((check) => check.status === "error")

                return (
                  <div
                    key={hour}
                    className={`h-6 sm:h-8 min-w-[12px] ${
                      !hasChecks
                        ? "bg-gray-200"
                        : allErrors
                          ? "bg-red-200"
                          : hasError
                            ? "bg-yellow-200"
                            : "bg-green-200"
                    }`}
                    title={`${hour}\n${hourChecks
                      .map((check) => {
                        const match = check.checks.find(
                          (c) => c.service === service,
                        )
                        const label = !match
                          ? "No Data"
                          : match.status === "error"
                            ? "Issues Detected"
                            : "Operational"
                        return `${new Date(check.timestamp).toLocaleString()}: ${label}`
                      })
                      .join("\n")}`}
                  />
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
