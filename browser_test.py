"""Optional live Playwright test. Run with Python Playwright and a Chromium binary."""
import os
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).parent.resolve()
phrase="یادداشت فرم ۱۴۰۵ — unsaved draft"
with subprocess.Popen(["node","serve.ts"],cwd=root,stdout=subprocess.PIPE,text=True) as server:
    try:
        base=server.stdout.readline().strip()
        assert base=="http://127.0.0.1:4175", base
        with sync_playwright() as pw:
            settings={"args":["--disable-gpu","--disable-dev-shm-usage","--no-sandbox"]}
            if os.environ.get("CHROMIUM_BIN"):
                settings["executable_path"]=os.environ["CHROMIUM_BIN"]
            browser=pw.chromium.launch(**settings)
            page=browser.new_page(viewport={"width":1200,"height":830})
            error=[]
            page.on("pageerror",lambda e:error.append(str(e)))
            result=page.locator("#result")
            page.goto(base)
            expect(page.locator("#page")).to_have_text("v1")
            page.locator("#draft").fill(phrase)
            page.locator("#deploy").click()
            expect(page.locator("#live")).to_have_text("v2")
            expect(page.locator("#page")).to_have_text("v1")
            with page.expect_response(lambda r:'/assets/next-' in r.url) as first:
                page.locator("#next").click()
            assert first.value.status==404
            expect(result).to_have_attribute("data-state","restored")
            expect(page.locator("#page")).to_have_text("v2")
            expect(page.locator("#draft")).to_have_value(phrase)
            with page.expect_response(lambda r:'/assets/next-' in r.url) as second:
                page.locator("#next").click()
            assert second.value.status==200
            assert second.value.url!=first.value.url
            expect(result).to_have_attribute("data-state","complete")
            if os.environ.get("CAPTURE_PREVIEW"):
                page.screenshot(path=str(root/"Deploy-Drift-Check.png"))
            page.locator("#reset").click()
            expect(page.locator("#page")).to_have_text("v1")
            page.locator("#draft").fill(phrase)
            page.locator("#recover").uncheck()
            page.locator("#deploy").click()
            page.locator("#next").click()
            expect(result).to_have_attribute("data-state","blocked")
            expect(page.locator("#page")).to_have_text("v1")
            expect(page.locator("#draft")).to_have_value(phrase)
            page.set_viewport_size({"width":390,"height":844})
            page.goto((root/"Deploy-Drift-Check-Preview.html").as_uri())
            expect(page.locator("#page")).to_have_text("v1")
            page.locator("#draft").fill(phrase)
            page.locator("#deploy").click()
            page.locator("#next").click()
            expect(result).to_have_attribute("data-state","restored")
            expect(page.locator("#draft")).to_have_value(phrase)
            page.locator("#next").click()
            expect(result).to_have_attribute("data-state","complete")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not error,error
            lines=[
                "PASS: live old hashed chunk 404 → reload → preserved draft → new hashed chunk 200.",
                "PASS: disabled recovery leaves old tab and draft intact.",
                "PASS: standalone offline interaction works at 390px without horizontal overflow.",
            ]
            print("\n".join(lines))
            if report:=os.environ.get("REPORT_PATH"):
                Path(report).write_text("# Deploy Drift Check · Test report\n\n"
                    +f"Chromium {browser.version} · local Vite release fixture\n\n"
                    +"\n".join("- "+line for line in lines)+"\n",
                    encoding="utf-8")
            browser.close()
    finally:
        server.terminate()
