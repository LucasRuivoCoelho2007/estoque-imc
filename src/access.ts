export const rolePagePermissions: Record<string, string[]> = {
  admin: ['dashboard', 'estoque', 'produtos', 'entradas', 'alertas', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'pendentes', 'entregas', 'historico', 'relatorios', 'administracao', 'usuarios', 'setores'],
  stock_manager: ['dashboard', 'estoque', 'produtos', 'entradas', 'alertas', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'pendentes', 'entregas', 'historico', 'relatorios'],
  requester: ['dashboard', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'historico'],
}

export function canAccessPage(role: string, page: string) {
  const allowedPages = rolePagePermissions[role] ?? rolePagePermissions.requester
  return allowedPages.includes(page)
}
