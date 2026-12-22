// Aulas publicadas com data, para o calendário e a home do painel. diretoria/aulas.js preenche a lista com a API
// (GET /api/diretoria/aulas) ao abrir o painel; antes disso, e para quem não vê o módulo de aulas, fica vazia.
const catalogoAulas=[]
const lessonTime=c=>c.start.slice(11,16).replace(':','h')
