"""Optional Chromium smoke tests. Requires Python Playwright with Chromium installed."""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URLS = sys.argv[1:] or [(ROOT / name).as_uri() for name in ('index.html', 'Close-Review.html')]


def check(page, base, width):
    page.set_viewport_size({'width': width, 'height': 780})
    page.goto(base + '#workflow')
    page.reload()
    page.set_default_timeout(6000)
    choose = page.locator
    def click(selector):
        choose(selector).first.click()
    def text(selector):
        return choose(selector).first.inner_text()
    def layout():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (page.url,width)
    def move(step):
        click(f'nav a[href="#{step}"]')
        page.wait_for_selector('body[data-page="'+step+'"]')
        layout()
    def advance():
        click('#primary')
        layout()
    def replay():
        click('[data-action=replay]')
        click('[data-action=confirmReplay]')
        page.wait_for_selector('[data-action=approve]')

    for branch, title in [('valid','Reminder stopped'),('partial','Fresh approval required'),
                          ('duplicate','Repeated page'),('mismatch','Account mismatch'),
                          ('none','Release simulated')]:
        if page.url.split('#')[-1].split('/')[0] != 'workflow':
            move('workflow')
        click('[data-pick='+branch+']')
        page.wait_for_selector('[data-pick='+branch+'][aria-current]')
        layout()
        click('.flowCard:last-child' if branch=='partial' else '[data-action=trycase].primary')
        page.wait_for_selector('[data-action=approve]')
        advance()
        assert 'Your case' in text('#primary') and choose('#primary').get_attribute('data-action')==branch
        advance()
        if branch=='none':
            assert 'Approved at' in text('.inset') and 'operating account' in text('.inset')
            click('[data-action=pauseOptions]')
            click('[data-pause=contact]')
            advance()
            advance()
            click('[data-action=none]')
            assert 'D2' in text('.inset')
        advance()
        assert title in text('.decision h2'), (title, text('.decision h2'))
        if branch=='partial':
            click('[data-action=pauseOptions]')
            click('[data-pause=partner]')
            advance()
            assert 'two of three' in text('.decision')
            advance()
            click('[data-action=valid]')
            advance()
            assert 'stopped' in text('.decision h2')
        if branch in ('duplicate','mismatch'):
            assert '9614' not in text('.workspace')
            if branch=='duplicate':
                assert '1 · 2 · 2' in text('.paper')
            advance()
            assert '1 · 2 · 3' in text('.paper') and 'Check pending' in text('.proof')
            advance()
            assert 'stopped' in text('.decision h2')
        if branch=='none':
            click('[data-action=retry]')
            assert 'Duplicate suppressed' in text('dialog')
            page.keyboard.press('Escape')
        click('[data-action=history]')
        assert 'Cedar' not in text('dialog')
        page.keyboard.press('Escape')
        click('a.client[href="#cedar"]')
        page.wait_for_selector('body[data-page=cedar]')
        click('[data-action=history]')
        assert 'Harbor' not in text('dialog') and 'Cedar' in text('dialog')
        page.keyboard.press('Escape')
        advance()
        replay()
        print(width,branch,'OK',flush=True)
    advance()
    click('[data-action=wrong]')
    advance()
    assert 'September' in text('.decision')
    click('[data-action=pauseOptions]')
    click('[data-pause=source]')
    assert 'Request on hold' in text('.decision')
    move('workflow')
    click('.flowActions .primary')
    click('.runs [data-action=close]')
    move('review')
    assert 'Request on hold' in text('.decision')
    advance()
    assert 'September' in text('.summary')
    move('lab')
    click('[data-value=duplicate]')
    assert 'Hold' in text('.labresult h2') and 'missing' in text('.labresult')
    click('[data-action=packet]')
    case=choose('#packet').input_value().split('Review this synthetic packet now.')[1]
    assert '1, 2, 2' in case and 'Cedar' not in case and 'decision' not in case
    page.keyboard.press('Escape')
    click('[data-field=match][data-value=false]')
    click('[data-action=packet]')
    case=choose('#packet').input_value()
    assert '9614' not in case and 'withheldReason' in case and '1, 2, 2' not in case
    page.keyboard.press('Escape')
    move('pilot')
    click('[aria-controls=skipNotes]')
    assert choose('#skipNotes li').count()==5
    click('[data-next=improved]')
    assert 'partner review' in text('.verdict h2')
    assert '$720' in text('.pooled')
    click('[data-month=incident]')
    assert text('#firms').count('Stop')>=2
    click('.projection summary')
    choose('#adoption').fill('0')
    assert '-$300' in text('#net')
    click('[data-action=defaults]')
    assert '$600' in text('#net') and choose('.verdict').get_attribute('data-case')=='incident'
    click('.reviewer-training summary')
    for i in [0,0,2,1]:
        choose('.training-answers button').nth(i).click()
        click('.training-feedback button')
    assert '2 of 3' in text('.training-body')
    layout()
    move('review')
    assert 'September' in text('.summary')
    print(width,'wrong, holds, scoped history, exercise, AI packet, forecast, pilot OK',flush=True)


with sync_playwright() as p:
    opts = {'executable_path': os.environ['CHROMIUM']} if 'CHROMIUM' in os.environ else {}
    browser = p.chromium.launch(**opts)
    errors = []
    for url in URLS:
        print('Checking',url,flush=True)
        tab = browser.new_page(reduced_motion='reduce')
        tab.on('pageerror', lambda e: errors.append(str(e)))
        for size in (1366, 390, 320):
            check(tab, url, size)
        tab.close()
    browser.close()
    assert not errors,errors
