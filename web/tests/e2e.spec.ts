import { test, expect } from '@playwright/test'
test('guided tour, investigation, review, persistence and audit',async({page})=>{
 await page.goto('/');await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Skip tour'}).click();await expect(page.getByRole('dialog')).not.toBeVisible()
 await page.getByRole('button',{name:'Guided tour'}).click();await page.getByRole('button',{name:'Start tour'}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Skip tour'}).click()
 await page.getByRole('button',{name:'Investigations',exact:true}).click();await page.getByRole('button',{name:'Run evidence analysis'}).click();await expect(page.getByText('Analysis prepared',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Help: Recommendation'}).click();await expect(page.getByRole('note')).toContainText('no execution authority')
 await page.getByRole('button',{name:/^Approve/}).click();await page.getByLabel('Decision rationale').fill('Verified synthetic observations.');await page.getByRole('button',{name:'Record decision'}).click();await expect(page.getByText('Approved for follow-up').first()).toBeVisible()
 await page.reload();await expect(page.getByText('Approved for follow-up').first()).toBeVisible()
 await page.getByRole('button',{name:'Audit trail',exact:true}).click();await expect(page.getByText('SHA-256 chain verified')).toBeVisible();await page.getByLabel('Search audit events').fill('CASE-1042');await expect(page.getByText('Review: approve')).toBeVisible()
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Export audit JSON'}).click();expect((await download).suggestedFilename()).toBe('secevidence-audit.json')
})
test('blocked delivery, keyboard dismissal, responsive and theme',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible()
 await page.getByRole('button',{name:'Open menu'}).click();await page.getByRole('complementary',{name:'Main navigation'}).getByRole('button',{name:'Secure delivery',exact:true}).click();await page.getByText('CI-030',{exact:true}).click();await page.getByRole('button',{name:'Prepare & validate proposal'}).click();await expect(page.getByRole('button',{name:/^Approve/})).toBeDisabled()
 await expect(page.getByText('Approval is blocked because a required policy check failed.')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
 await page.getByRole('button',{name:'Use dark theme'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
})

test('live intelligence displays API evidence and supports accessible filtering, export and mobile',async({page})=>{
 const records=[
  {cve:'CVE-2025-12345',vendor:'Example A',product:'Product One',added:'2026-01-03',due:'2026-02-01',ransomware:'Known',reference:'https://www.cve.org/CVERecord?id=CVE-2025-12345'},
  {cve:'CVE-2025-12346',vendor:'Example B',product:'Product Two',added:'2026-01-02',due:'2026-01-30',ransomware:'Unknown',reference:'https://www.cve.org/CVERecord?id=CVE-2025-12346'}
 ]
 const health={ok:true,version:'0.3.0',database:'postgresql',model_provider:'gateway',kubernetes_enabled:false}
 const data={catalog:{status:'cached',source:'CISA KEV',source_url:'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',retrieved_from:'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',fetched_at:'2026-01-03T10:00:00Z',catalog_version:'2026.1',catalog_date:'2026-01-03',catalog_count:1000,records,digest:'a'.repeat(64)},brief:{mode:'live-llm',provider:'gateway',model:'openai/gpt-4o-mini',generation_id:'gen-fixture',generated_at:'2026-01-03T10:01:00Z',latency_ms:900,usage:{prompt_tokens:100,completion_tokens:50,total_tokens:150},summary:'Verify inventory and consult official vendor guidance.',priorities:['Verify asset inventory.'],citations:['CVE-2025-12345'],limitations:'Catalog membership does not establish affected assets.'},model_provider:'gateway',requests_used:1,request_limit:8}
 await page.route('https://secevidence-live.vercel.app/api/health',r=>r.fulfill({json:health,headers:{'access-control-allow-origin':'*'}}))
 await page.route('https://secevidence-live.vercel.app/api/public/intelligence',r=>r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}}))
 await page.goto('/#live');await page.getByRole('button',{name:'Skip tour'}).click()
 await expect(page.getByText('Connected to production API')).toBeVisible()
 await expect(page.getByRole('heading',{name:'PostgreSQL'})).toBeVisible()
 await expect(page.getByText('Showing 2 of 2 loaded records')).toBeVisible()
 await expect(page.getByText('1,000',{exact:true})).toBeVisible()
 await page.getByRole('checkbox',{name:'Known ransomware use'}).check()
 await expect(page.getByText('Showing 1 of 2 loaded records')).toBeVisible()
 await page.getByRole('button',{name:'Inspect CVE-2025-12345'}).click()
 await expect(page.getByRole('heading',{name:'CVE-2025-12345 · Example A'})).toBeVisible()
 await page.getByRole('button',{name:'Reset filters'}).click()
 await page.getByLabel('Search latest CISA records').fill('does not exist')
 await expect(page.getByRole('heading',{name:'No matching records'})).toBeVisible()
 await page.getByRole('button',{name:'Clear filters'}).click()
 await page.getByLabel('Sort records').selectOption('due')
 await expect(page.getByRole('table').getByRole('row').nth(1)).toContainText('CVE-2025-12346')
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Export JSON'}).click();expect((await download).suggestedFilename()).toBe('secevidence-public-kev.json')
 await page.getByText('Generation evidence',{exact:true}).click()
 await expect(page.getByText('gen-fixture',{exact:true})).toBeVisible()
 await page.setViewportSize({width:390,height:844})
 await page.reload()
 await expect(page.getByText('Showing 2 of 2 loaded records')).toBeVisible()
 const viewport=await page.evaluate(()=>({inner:innerWidth,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>document.documentElement.clientWidth+1&&getComputedStyle(e).display!=='none'&&!(e.closest('.table-scroll')&&e!==e.closest('.table-scroll'))}).slice(0,30).map(e=>({tag:e.tagName,cls:typeof e.className==='string'?e.className:'',width:Math.round(e.getBoundingClientRect().width),right:Math.round(e.getBoundingClientRect().right)}))}))
 expect(viewport.scroll,JSON.stringify(viewport)).toBeLessThanOrEqual(390)
 const table=page.locator('.intel-table')
 await expect(table).toBeVisible()
 expect(await table.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy()
 await expect(page.getByRole('button',{name:'Inspect CVE-2025-12345'})).toBeVisible()

})
