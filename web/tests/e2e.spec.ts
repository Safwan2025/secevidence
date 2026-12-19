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
