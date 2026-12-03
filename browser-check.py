import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
  errors=[]; requests=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('request',lambda req: requests.append(req.url))
  page.goto(Path(__file__).with_name('index.html').resolve().as_uri())
  expect(page.locator('#ready')).to_have_text('2')
  expect(page.locator('#review')).to_have_text('4')
  expect(page.locator('#excluded')).to_have_text('3')
  expect(page.locator('#total')).to_have_text('$1,735.00')
  page.get_by_role('button',name='Needs review',exact=True).click()
  expect(page.locator('#jobs tr')).to_have_count(4)
  expect(page.get_by_text('Required PO missing')).to_be_visible()
  page.get_by_role('button',name='Ready',exact=True).click()
  with page.expect_download() as pending:
    page.get_by_role('button',name='Export this view as CSV').click()
  result=Path(pending.value.path()).read_text()
  assert all(k in result for k in ['HV-1040','HV-1041']) and 'HV-1042' not in result
  page.locator('#file').set_input_files({'name':'bad.csv','mimeType':'text/csv','buffer':b'wrong\nvalue'})
  expect(page.get_by_role('alert')).to_contain_text('Missing columns')
  expect(page.locator('#export')).to_be_disabled()
  page.locator('#file').set_input_files({'name':'test.csv','mimeType':'text/csv','buffer':b'job_id,customer,job_status,completed_on,amount_usd,po_required,po_number,invoice_status\nTest1,<img src=x onerror=alert(1)>,completed,2025-11-22,10,no,,not_sent'})
  expect(page.locator('#ready')).to_have_text('1')
  expect(page.get_by_text('<img src=x onerror=alert(1)>',exact=True)).to_be_visible()
  assert page.locator('#jobs img').count()==0
  page.get_by_role('button',name='Load fictional sample').click()
  assert page.evaluate('document.documentElement.scrollWidth === window.innerWidth')
  page.screenshot(path='/tmp/invoice-desk-mobile.png',full_page=True)
  page.set_viewport_size({'width':1280,'height':960})
  page.screenshot(path='/tmp/invoice-desk-desktop.png',full_page=True)
  assert not errors,errors
  assert not [u for u in requests if u.startswith(('https:','http:'))],requests
  browser.close()
  print('Browser acceptance passed: sample totals, filters, export, bad and good imports, literal text, phone and desktop viewports, zero network requests.')
