import { expect, test } from '@playwright/test';

const selectors = [
  '.calculator-card',
  '[data-first-value]',
  '[data-operation]',
  '[data-second-value]',
  '[data-calculate]',
  '[data-errors]',
  '[data-result]',
  '[data-reuse-result]'
];

function channelToLinear(value) {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

function parseColor(color) {
  const channels = color.match(/[\d.]+/g)?.map(Number);
  if (!channels || channels.length < 3) throw new Error(`Cor CSS não suportada: ${color}`);
  const alpha = channels[3] ?? 1;
  return { channels: channels.slice(0, 3), alpha };
}

function composite(foreground, background) {
  return foreground.channels.map((channel, index) =>
    channel * foreground.alpha + background.channels[index] * (1 - foreground.alpha));
}

function contrastRatio(foreground, background) {
  const foregroundColor = parseColor(foreground);
  const backgroundColor = parseColor(background);
  const [foregroundRgb, backgroundRgb] = foregroundColor.alpha < 1
    ? [composite(foregroundColor, backgroundColor), backgroundColor.channels]
    : [foregroundColor.channels, backgroundColor.channels];
  const luminance = (rgb) => rgb
    .map(channelToLinear)
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
  const [lighter, darker] = [luminance(foregroundRgb), luminance(backgroundRgb)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function intersects(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

const geometryTolerance = 0.5;

function expectAlignedHorizontally(actual, expected) {
  expect(Math.abs(actual.left - expected.left)).toBeLessThanOrEqual(geometryTolerance);
  expect(Math.abs(actual.right - expected.right)).toBeLessThanOrEqual(geometryTolerance);
  expect(Math.abs((actual.right - actual.left) - (expected.right - expected.left)))
    .toBeLessThanOrEqual(geometryTolerance);
}

async function renderedColors(locator) {
  return locator.evaluate((element) => {
    const parse = (color) => {
      const values = color.match(/[\d.]+/g)?.map(Number);
      if (!values || values.length < 3) throw new Error(`Cor CSS não suportada: ${color}`);
      return { channels: values.slice(0, 3), alpha: values[3] ?? 1 };
    };
    const over = (foreground, background) => ({
      channels: foreground.channels.map((channel, index) =>
        channel * foreground.alpha + background.channels[index] * (1 - foreground.alpha)),
      alpha: foreground.alpha + background.alpha * (1 - foreground.alpha)
    });
    const effectiveBackground = (start) => {
      const layers = [];
      for (let current = start; current; current = current.parentElement) {
        layers.push(parse(getComputedStyle(current).backgroundColor));
      }
      let rendered = { channels: [255, 255, 255], alpha: 1 };
      for (const layer of layers.reverse()) rendered = over(layer, rendered);
      return `rgb(${rendered.channels.join(' ')})`;
    };
    const style = getComputedStyle(element);
    return {
      color: style.color,
      borderColor: style.borderTopColor,
      borderStyle: style.borderTopStyle,
      backgroundColor: effectiveBackground(element),
      outerBackgroundColor: effectiveBackground(element.parentElement)
    };
  });
}

async function boxes(page, selectorList = selectors) {
  return page.evaluate((items) => Object.fromEntries(items.map((selector) => {
    const rect = document.querySelector(selector).getBoundingClientRect();
    return [selector, { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }];
  })), selectorList);
}

test.describe('layout responsivo e acessível', () => {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 320, height: 568 }]) {
    test(`contém a interface sem overflow ou sobreposição em ${viewport.width} × ${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');

      const geometry = await boxes(page);
      const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        main: document.querySelector('main').getBoundingClientRect().bottom,
        footerTop: document.querySelector('footer').getBoundingClientRect().top,
        footerLeft: document.querySelector('footer').getBoundingClientRect().left,
        footerRight: document.querySelector('footer').getBoundingClientRect().right
      }));

      expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
      for (const rect of Object.values(geometry)) {
        expect(rect.left).toBeGreaterThanOrEqual(0);
        expect(rect.right).toBeLessThanOrEqual(viewport.width);
      }
      expect(intersects(geometry['[data-operation]'], geometry['[data-second-value]'])).toBe(false);
      expect(geometry['[data-operation]'].right).toBeLessThanOrEqual(geometry['[data-second-value]'].left);
      expect(intersects(geometry['[data-calculate]'], geometry['[data-result]'])).toBe(false);
      expect(geometry['[data-calculate]'].right).toBeLessThanOrEqual(geometry['[data-result]'].left);
      expect(geometry['[data-reuse-result]'].top).toBeGreaterThanOrEqual(geometry['[data-result]'].bottom);
      expect(dimensions.footerTop).toBeGreaterThanOrEqual(dimensions.main);
      expect(dimensions.footerLeft).toBeGreaterThanOrEqual(0);
      expect(dimensions.footerRight).toBeLessThanOrEqual(viewport.width);
      await expect(page.locator('footer')).toHaveText('home developer');
    });
  }

  for (const viewport of [
    { width: 320, height: 568 },
    { width: 544, height: 700 },
    { width: 1280, height: 800 }
  ]) {
    test(`alinha e contém a reutilização habilitada em ${viewport.width} × ${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');

      await page.getByLabel('Primeiro valor').fill('5');
      await page.getByLabel('Operação').selectOption('addition');
      await page.getByLabel('Segundo valor').fill('3');
      await page.getByRole('button', { name: 'Calcular' }).click();

      const reuse = page.locator('[data-reuse-result]');
      await expect(reuse).toBeEnabled();
      await expect(reuse).toHaveText(/Aplicar ao primeiro campo/);

      const geometry = await boxes(page, ['.calculator-card', '[data-result]', '[data-reuse-result]']);
      expectAlignedHorizontally(geometry['[data-reuse-result]'], geometry['[data-result]']);

      const dimensions = await page.evaluate(() => {
        const button = document.querySelector('[data-reuse-result]');
        return {
          pageClientWidth: document.documentElement.clientWidth,
          pageScrollWidth: document.documentElement.scrollWidth,
          buttonClientWidth: button.clientWidth,
          buttonScrollWidth: button.scrollWidth
        };
      });
      expect(dimensions.pageScrollWidth).toBeLessThanOrEqual(dimensions.pageClientWidth);
      expect(dimensions.buttonScrollWidth).toBeLessThanOrEqual(dimensions.buttonClientWidth);

      await page.getByRole('button', { name: 'Calcular' }).focus();
      await page.keyboard.press('Tab');
      await expect(reuse).toBeFocused();
      const focus = await reuse.evaluate((button) => {
        const buttonRect = button.getBoundingClientRect();
        const cardRect = button.closest('.calculator-card').getBoundingClientRect();
        const style = getComputedStyle(button);
        const footprint = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
        return {
          left: buttonRect.left - footprint,
          right: buttonRect.right + footprint,
          cardLeft: cardRect.left,
          cardRight: cardRect.right,
          outlineStyle: style.outlineStyle,
          outlineWidth: parseFloat(style.outlineWidth)
        };
      });
      expect(focus.outlineStyle).not.toBe('none');
      expect(focus.outlineWidth).toBeGreaterThanOrEqual(2);
      expect(focus.left).toBeGreaterThanOrEqual(focus.cardLeft);
      expect(focus.right).toBeLessThanOrEqual(focus.cardRight);
      expect(focus.left).toBeGreaterThanOrEqual(0);
      expect(focus.right).toBeLessThanOrEqual(viewport.width);
    });
  }

  test('preserva a ordem de foco e os nomes acessíveis na viewport estreita', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');

    await expect(page.getByLabel('Primeiro valor')).toHaveAttribute('data-first-value', '');
    await expect(page.getByLabel('Operação')).toHaveAttribute('data-operation', '');
    await expect(page.getByLabel('Segundo valor')).toHaveAttribute('data-second-value', '');
    await expect(page.getByRole('button', { name: 'Calcular' })).toHaveAttribute('data-calculate', '');
    await expect(page.getByRole('button', { name: /Aplicar ao primeiro campo/ })).toBeDisabled();

    for (const selector of ['[data-first-value]', '[data-operation]', '[data-second-value]', '[data-calculate]']) {
      await page.keyboard.press('Tab');
      await expect(page.locator(selector)).toBeFocused();
    }

    await page.locator('[data-reuse-result]').evaluate((button) => { button.disabled = false; });
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-reuse-result]')).toBeFocused();
  });

  test('indicadores de foco possuem espessura e contraste suficientes', async ({ page }) => {
    await page.goto('/');

    await page.locator('[data-reuse-result]').evaluate((button) => { button.disabled = false; });

    for (const selector of ['[data-first-value]', '[data-operation]', '[data-second-value]', '[data-calculate]', '[data-reuse-result]']) {
      const control = page.locator(selector);
      await control.focus();
      const style = await control.evaluate((element) => {
        const computed = getComputedStyle(element);
        let parent = element.parentElement;
        let adjacentColor = getComputedStyle(parent).backgroundColor;
        while (adjacentColor === 'rgba(0, 0, 0, 0)' && parent.parentElement) {
          parent = parent.parentElement;
          adjacentColor = getComputedStyle(parent).backgroundColor;
        }
        return {
          outlineColor: computed.outlineColor,
          outlineWidth: parseFloat(computed.outlineWidth),
          adjacentColor
        };
      });
      expect(style.outlineWidth).toBeGreaterThanOrEqual(2);
      expect(contrastRatio(style.outlineColor, style.adjacentColor)).toBeGreaterThanOrEqual(3);
    }
  });

  test('contraste de texto e bordas essenciais atende WCAG', async ({ page }) => {
    await page.goto('/');

    await page.locator('[data-errors]').evaluate((region) => {
      region.textContent = 'Primeiro valor inválido.';
    });

    const samples = await page.locator('h1, header p, label, .control-label, .reuse-hint, footer, [data-errors], [data-result]').evaluateAll((elements) =>
      elements.map((element) => {
        const style = getComputedStyle(element);
        let parent = element;
        let backgroundColor = style.backgroundColor;
        while (backgroundColor === 'rgba(0, 0, 0, 0)' && parent.parentElement) {
          parent = parent.parentElement;
          backgroundColor = getComputedStyle(parent).backgroundColor;
        }
        return { color: style.color, backgroundColor, fontSize: parseFloat(style.fontSize), fontWeight: Number(style.fontWeight) || 400 };
      }));
    for (const sample of samples) {
      const threshold = sample.fontSize >= 24 || (sample.fontSize >= 18.66 && sample.fontWeight >= 700) ? 3 : 4.5;
      expect(contrastRatio(sample.color, sample.backgroundColor)).toBeGreaterThanOrEqual(threshold);
    }

    for (const selector of ['[data-first-value]', '[data-operation]', '[data-second-value]']) {
      const style = await renderedColors(page.locator(selector));
      expect(contrastRatio(style.borderColor, style.backgroundColor)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(style.borderColor, style.outerBackgroundColor)).toBeGreaterThanOrEqual(3);
    }

    const calculateStyle = await renderedColors(page.locator('[data-calculate]'));
    expect(contrastRatio(calculateStyle.backgroundColor, calculateStyle.outerBackgroundColor)).toBeGreaterThanOrEqual(3);

    const reuseStyle = await renderedColors(page.locator('[data-reuse-result]'));
    expect(reuseStyle.borderStyle).toBe('dashed');
    // A borda desabilitada é um indicador necessário: seu contraste é calculado
    // explicitamente contra os dois fundos adjacentes, e não inferido por opacidade.
    expect(contrastRatio(reuseStyle.borderColor, reuseStyle.backgroundColor)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(reuseStyle.borderColor, reuseStyle.outerBackgroundColor)).toBeGreaterThanOrEqual(3);
  });

  test('estado inválido mantém valor e associação textual não cromática', async ({ page }) => {
    await page.goto('/');
    const input = page.locator('[data-first-value]');
    await input.fill('valor inválido');
    await input.evaluate((element) => {
      element.setAttribute('aria-invalid', 'true');
      document.querySelector('[data-errors]').textContent = 'Primeiro valor inválido.';
    });

    await expect(input).toHaveValue('valor inválido');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAttribute('aria-describedby', /calculator-errors/);
    await expect(page.locator('[data-errors]')).toBeVisible();
    await expect(page.locator('[data-errors]')).toHaveText('Primeiro valor inválido.');
    await expect(page.getByText('Resultado', { exact: true })).toBeVisible();
  });

  test('fluxo por teclado responde em menos de um segundo e mantém somente o último sucesso', async ({ page }) => {
    await page.goto('/');

    await page.keyboard.press('Tab');
    await page.keyboard.type('5');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Tab');
    await page.keyboard.type('3');

    const elapsedMilliseconds = await page.locator('[data-calculator-form]').evaluate((form) => {
      const startedAt = performance.now();
      form.requestSubmit();
      return performance.now() - startedAt;
    });
    expect(elapsedMilliseconds).toBeLessThan(1_000);
    await expect(page.locator('[data-result]')).toHaveText('8');
    await expect(page.locator('[data-reuse-result]')).toBeEnabled();

    await page.getByLabel('Primeiro valor').fill('99');
    await page.getByLabel('Operação').selectOption('division');
    await page.getByLabel('Segundo valor').fill('0');
    await page.getByRole('button', { name: 'Calcular' }).press('Enter');
    await expect(page.locator('[data-errors]')).toContainText('divisão por zero');
    await expect(page.locator('[data-result]')).toHaveText('8');

    await page.getByRole('button', { name: /Aplicar ao primeiro campo/ }).press('Enter');
    await expect(page.getByLabel('Primeiro valor')).toHaveValue('8');
    await expect(page.getByLabel('Segundo valor')).toHaveValue('0');
    await expect(page.getByLabel('Operação')).toHaveValue('division');
    await expect(page.locator('[data-result]')).toHaveText('8');

    await page.reload();
    await expect(page.locator('[data-result]')).toBeEmpty();
    await expect(page.locator('[data-reuse-result]')).toBeDisabled();
    await expect(page.locator('body')).not.toContainText(/histórico|memória/i);
    await expect(page.locator('[data-second-value] + [data-reuse-result]')).toHaveCount(0);
  });
});
