import fs from "node:fs"

async function generateReadme() {
  const content = await Bun.file("./statuses.jsonl").text()
  const lines = content.trim().split("\n").filter(Boolean)
  if (lines.length === 0) return
  const lastCheck = JSON.parse(lines[lines.length - 1])

  const readmeContent = await Bun.file("./README.md").text()

  const sanitizeCell = (text: string) =>
    text.replace(/\r?\n/g, " ").replace(/\|/g, "\\|")

  const statusTable = `| Service               | Current Status |
| --------------------- | -------------- |
${lastCheck.checks
  .map(
    (check: any) =>
      `| \`${sanitizeCell(String(check.service))}\` | ${
        check.status === "ok"
          ? "✅ Operational"
          : `❌ ${sanitizeCell(String(check.error || "Error"))}`
      } |`,
  )
  .join("\n")}`

  const newContent = readmeContent.replace(
    /<!-- START_STATUS_TABLE -->[\s\S]*<!-- END_STATUS_TABLE -->/,
    () =>
      `<!-- START_STATUS_TABLE -->\n\n${statusTable}\n\n<!-- END_STATUS_TABLE -->`,
  )

  await Bun.write("./README.md", newContent)
}

generateReadme().catch(console.error)
