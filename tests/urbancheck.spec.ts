import { expect, test } from '@playwright/test';

test('painel, filtros, busca e listagem completa', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sua cidade, seu olhar.' })).toBeVisible();
  await expect(page.locator('.report-card')).toHaveCount(3);
  await expect(page.locator('img')).toHaveCount(5);
  await page.getByRole('button', { name: /^Resolvidas/ }).click();
  await expect(page.locator('.report-card')).toHaveCount(1);
  await expect(page.locator('.report-card')).toContainText('Descarte irregular de lixo');
  await page.getByRole('button', { name: 'Ver todas', exact: true }).click();
  await expect(page.locator('.report-card')).toHaveCount(6);
  await page.getByRole('button', { name: 'Filtros', exact: true }).click();
  await page.getByLabel('Buscar', { exact: true }).fill('iluminacao');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page.locator('.report-card')).toHaveCount(1);
  await page.getByRole('button', { name: /Filtros/ }).click();
  await page.getByLabel('Buscar', { exact: true }).fill('sem-resultado');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page.getByText('Nenhuma ocorrência encontrada')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(page.locator('.report-card')).toHaveCount(6);
});

test('criar com fotografia e GPS, persistir, editar e excluir', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: -25.4342, longitude: -49.2728 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Nova ocorrência' }).click();
  await page.getByLabel('Selecionar arquivo de imagem').setInputFiles('public/images/asfalto.jpg');
  await page.getByLabel('Título da ocorrência', { exact: true }).fill('Reparo de teste na calçada');
  await page
    .getByLabel('Descrição', { exact: true })
    .fill('Piso danificado na entrada da praça, registro de teste.');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByLabel('Endereço ou ponto de referência').fill('Praça Osório, Centro');
  await page.getByRole('button', { name: 'Usar meu GPS' }).click();
  await expect(page.getByText('-25.434200', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Registrar ocorrência' }).click();
  const card = page.getByRole('button', {
    name: 'Ver ocorrência: Reparo de teste na calçada',
    exact: true,
  });
  await expect(card).toBeVisible();
  await page.reload();
  await card.click();
  await expect(page.getByRole('dialog')).toContainText('-25.434200, -49.272800');
  await page.getByRole('button', { name: 'Editar ocorrência' }).click();
  await page.getByLabel('Situação', { exact: true }).selectOption('resolved');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(card).toContainText('Resolvida');
  await card.click();
  await page.getByRole('button', { name: 'Excluir', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.report-card')).toHaveCount(3);
  await expect(card).toHaveCount(0);
});

test('conta local isolada, rotas protegidas e login', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu do perfil' }).click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await page.goto('/#/mapa');
  await expect(page.getByRole('heading', { name: 'Boas-vindas de volta' })).toBeVisible();
  await page.getByRole('button', { name: 'Cadastre-se' }).click();
  await page.getByLabel('Nome completo').fill('Pessoa de Teste');
  await page.getByLabel('E-mail', { exact: true }).fill('teste@exemplo.com');
  await page.getByLabel('Senha', { exact: true }).fill('teste-local-123');
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await page.getByRole('link', { name: 'Visão geral', exact: true }).click();
  await expect(page.getByText('Seu primeiro registro começa aqui')).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menu do perfil' }).click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await page.getByLabel('E-mail', { exact: true }).fill('teste@exemplo.com');
  await page.getByLabel('Senha', { exact: true }).fill('incorreta');
  await page.getByRole('button', { name: 'Entrar na minha conta' }).click();
  await expect(page.getByRole('alert')).toContainText('E-mail ou senha incorretos');
  await page.getByLabel('Senha', { exact: true }).fill('teste-local-123');
  await page.getByRole('button', { name: 'Entrar na minha conta' }).click();
  await expect(page.getByText('Seu primeiro registro começa aqui')).toBeVisible();
});

test('câmera web, validação e coordenadas manuais', async ({ page, context }) => {
  await context.grantPermissions(['camera']);
  await page.goto('/');
  await page.getByRole('button', { name: 'Nova ocorrência' }).click();
  await page.getByLabel('Título da ocorrência', { exact: true }).fill('Fotografia de teste');
  await page
    .getByLabel('Descrição', { exact: true })
    .fill('Verificação da captura com uma câmera de teste.');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Adicione uma fotografia');
  await page.getByRole('button', { name: 'Usar câmera' }).click();
  await page.waitForFunction(() => (document.querySelector('video')?.videoWidth || 0) > 0);
  await page.getByRole('button', { name: 'Capturar foto' }).click();
  await expect(page.getByAltText('Fotografia selecionada para a ocorrência')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByLabel('Endereço ou ponto de referência').fill('Rua de teste, 100');
  await page.getByRole('button', { name: 'Registrar ocorrência' }).click();
  await expect(page.getByRole('alert')).toContainText('Capture o GPS');
  await page.getByRole('button', { name: 'Informar coordenadas manualmente' }).click();
  await page.getByLabel('Latitude', { exact: true }).fill('-25,44');
  await page.getByLabel('Longitude', { exact: true }).fill('-49,27');
  await page.getByRole('button', { name: 'Registrar ocorrência' }).click();
  await expect(
    page.getByRole('button', { name: 'Ver ocorrência: Fotografia de teste' }),
  ).toBeVisible();
});

test('mapa navegável, notificações e tela mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Nova ocorrência' })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.getByRole('button', { name: 'Notificações, há novidades' }).click();
  await page.getByRole('button', { name: 'Marcar todas como lidas' }).click();
  await expect(page.getByRole('button', { name: 'Todas as notificações lidas' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.locator('.report-card').first().click();
  await page.getByRole('button', { name: 'Ver no mapa' }).click();
  await expect(page.getByRole('heading', { name: 'Mapa de ocorrências' })).toBeVisible();
  await expect(page.locator('.urban-marker')).toHaveCount(6);
  await page.getByRole('button', { name: 'Detalhes', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Buraco na pavimentação');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Visão geral', exact: true }).click();
  await page.getByRole('button', { name: 'Filtros', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Filtrar ocorrências' })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
});
