// Run against an isolated instance with the preset provider and templates.
const { chromium } = require('../../work-tests/browser/node_modules/playwright');
const assert = require('node:assert/strict');
const base = process.env.VIDEONOTE_TEST_URL || 'http://localhost:5189';
(async () => {
    const browser = await chromium.launch({ channel: 'msedge', headless: true });
    try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.setDefaultTimeout(10000);
        const button = name => page.getByRole('button', { name, exact: true });
        const snapshot = async (name, theme) => {
            for (const width of [1360, 1024, 768, 390, 320]) {
                await page.setViewportSize({ width, height: 844 });
                const size = await page.evaluate(() => document.documentElement.scrollWidth);
                assert.ok(size <= width, theme + ' ' + name + ' at ' + width + ' overflowed to ' + size);
                if (width === 1360 || width === 390)
                    await page.screenshot({ path: 'work-tests/browser/' + name + '-' + theme + '-' + width + '.png' });
            }
        };
        await page.goto(base);
        await page.locator('.quick-links').waitFor();
        for (const [theme, label] of [['dark', '深色'], ['light', '浅色']]) {
            await button(label).click();
            await page.locator('html[data-theme=' + theme + ']').waitFor();
            await page.reload();
            await page.locator('.quick-links').waitFor();
            assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
            await snapshot('home', theme);
            await page.getByRole('link', { name: '摘要', exact: true }).click();
            await page.locator('#task-prompt-content:not(:disabled)').waitFor();
            assert.ok(await page.locator('#task-prompt-content').inputValue());
            assert.match(await page.locator('#task-prompt option:checked').innerText(), /摘要/);
            await snapshot('create', theme);
            await button('上传并创建任务').click();
            await page.getByText('请先选择视频。').waitFor();
            await page.locator('#video-file').setInputFiles({
                name: '测试文件'.repeat(40) + '.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(0)
            });
            await page.getByText('文件为空，请更换视频。').waitFor();
            await snapshot('invalid', theme);
            await button('移除所选文件').click();
            await page.locator('.dropzone').waitFor();
            for (const [link, selector, name] of [
                ['任务列表', '.empty', 'tasks'], ['提示词模板', '.templates', 'prompts'], ['模型设置', '#conversation-model', 'settings']
            ]) {
                await page.getByRole('navigation').getByRole('link', { name: link }).click();
                await page.locator(selector).first().waitFor();
                await snapshot(name, theme);
                if (name === 'prompts') {
                    await button('新建模板').click();
                    await button('保存模板').click();
                    await page.getByText('请填写模板内容。').waitFor();
                    await page.keyboard.press('Escape');
                    await page.locator('dialog').waitFor({state:'detached'});
                }
            }
            await button('编辑提供商').click();
            await page.getByLabel('密钥来源').selectOption('key');
            assert.equal(await page.locator('#provider-env').count(), 0);
            assert.equal(await page.locator('#provider-key').getAttribute('type'), 'password');
            await snapshot('edit', theme);
            await button('取消').click();
            await page.getByRole('navigation').getByRole('link', {name:'工作台'}).click();
            await page.locator('.quick-links').waitFor();
            await page.getByRole('link', {name:/已完成/}).click();
            await page.locator('.filter-chip[aria-pressed=true]').filter({hasText:'已完成'}).waitFor();
            await page.getByRole('navigation').getByRole('link', {name:'工作台'}).click();
            await page.locator('.quick-links').waitFor();
        }
        await page.setViewportSize({ width: 1360, height: 844 });
        await page.getByRole('navigation').getByRole('link', { name: '新建任务' }).click();
        await page.locator('#task-model').selectOption({ index: 1 });
        const transfer = await page.evaluateHandle(() => {
            const files = new DataTransfer();
            files.items.add(new File(['placeholder'], 'cancel-test.mp4', {type:'video/mp4'}));
            return files;
        });
        await page.locator('.dropzone').dispatchEvent('drop', { dataTransfer: transfer });
        await page.locator('.filename').waitFor();
        assert.equal(await page.locator('.filename').textContent(), 'cancel-test.mp4');
        let finish;
        const hold = new Promise(resolve => { finish = resolve; });
        await page.route(base + '/api/tasks/upload', async route => {
            await hold;
            await route.abort();
        });
        try {
            await button('上传并创建任务').click();
            await button('取消上传').click();
            await page.getByText('上传已取消。', { exact: true }).waitFor();
            assert.equal(await page.locator('.filename').textContent(), 'cancel-test.mp4');
            assert.ok(await page.locator('#task-model').inputValue());
        } finally { finish(); }
        assert.deepEqual(errors, []);
        console.log('PASS: theme persistence, five widths, template shortcuts, validation, Escape, key source, navigation, drop and cancel');
    } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
