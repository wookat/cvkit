// Post-deploy IndexNow submission script for cvkit (Bing + ChatGPT Search + Yandex instant re-indexing)
// Usage: node scripts/submit-indexnow.mjs
const HOST = 'codecv.zalize.com'
const ORIGIN = `https://${HOST}`
const KEY = '8f3a9d2e4c7b1056e2a9f4c8d1b7e30a'
const KEY_LOCATION = `${ORIGIN}/${KEY}.txt`

async function main() {
  const smRes = await fetch(`${ORIGIN}/sitemap.xml`)
  if (!smRes.ok) {
    throw new Error(`Failed to fetch sitemap.xml: HTTP ${smRes.status}`)
  }
  const xml = await smRes.text()
  const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g))
    .map(m => m[1].trim())
    .filter(u => u.startsWith(ORIGIN))

  // Always include machine-readable GEO manifests & flagship hubs first
  const priorityUrls = [
    `${ORIGIN}/`,
    `${ORIGIN}/master`,
    `${ORIGIN}/templates`,
    `${ORIGIN}/jianli`,
    `${ORIGIN}/gallery`,
    `${ORIGIN}/community`,
    `${ORIGIN}/docs`,
    `${ORIGIN}/docs/mcp-setup`,
    `${ORIGIN}/llms.txt`,
    `${ORIGIN}/llms-full.txt`,
  ]
  const uniqueUrls = Array.from(new Set([...priorityUrls, ...urls])).slice(0, 500)

  const keyRes = await fetch(KEY_LOCATION)
  const keyBody = (await keyRes.text()).trim()
  if (!keyRes.ok || keyBody !== KEY) {
    throw new Error(`IndexNow key file verification failed at ${KEY_LOCATION}: HTTP ${keyRes.status}`)
  }

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: uniqueUrls,
    }),
  })
  const text = await res.text()
  console.log(`IndexNow submitted ${uniqueUrls.length} URLs -> HTTP ${res.status} ${text}`)
  if (res.status < 200 || res.status >= 300) {
    process.exit(1)
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
