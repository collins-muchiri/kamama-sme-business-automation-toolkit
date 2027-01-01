import { test,expect } from "@playwright/test";
test("anonymous redirect, demo login, seeded dashboard, protected quotation PDF",async({page})=>{
 await page.goto("/");
 await expect(page).toHaveURL(/login/);
 await page.getByLabel("Email").fill(process.env.ADMIN_EMAIL!);
 await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD!);
 await page.getByRole("button",{name:"Sign in"}).click();
 await expect(page.getByRole("heading",{name:"Overview"})).toBeVisible();
 await expect(page.getByText("DEMO-HW-01-Q",{exact:true})).toBeVisible();
 const url=await page.getByRole("link",{name:"Download quote PDF"}).first().getAttribute("href");
 const response=await page.request.get(url!);
 expect(response.headers()["content-type"]).toBe("application/pdf");
 expect((await response.body()).subarray(0,4).toString()).toBe("%PDF");
 await page.getByRole("button",{name:"Sign out"}).click();
 await expect(page).toHaveURL(/login/);
});
