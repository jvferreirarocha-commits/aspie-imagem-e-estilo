// Cadastro e planos: endereço, cupom, formulário, acompanhamento da solicitação e preços. Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const require=createRequire(import.meta.url)
const endereco=require('../endereco.js')
const cupom=require('../cupons.js')
const cadastro=require('../login/forms.js')
const solicitacao=require('../cadastro/solicitacao.js')
const valores=require('../planos/valores.js')

const efetivo={slug:'efetivo',nome:'Efetivo',precoAnual:49990,precoMensal:4990,cobra:true,exigeDocumento:true,documentos:[{slug:'cert',nome:'Certificado'}]}
const estudante={slug:'estudante',nome:'Estudante',precoAnual:39990,precoMensal:3990,cobra:true,exigeDocumento:true,documentos:[{slug:'mat',nome:'Declaração de matrícula'}]}
const afiliado={slug:'afiliado',nome:'Afiliado',precoAnual:35000,precoMensal:3500,cobra:true,exigeDocumento:false,documentos:[]}
const honorario={slug:'honorario',nome:'Honorário',precoAnual:0,precoMensal:0,cobra:false,exigeDocumento:false,documentos:[]}
const planos=[{slug:'anual',nome:'Anual'},{slug:'recorrente',nome:'Recorrente'}]

test('endereço vai para a API com CEP só em dígitos, UF maiúscula e complemento vazio como null', ()=>{
 assert.deepEqual(endereco.paraApi({cep:'80010-000',street:' Rua X ',number:'1',complement:' ',bairro:'Centro',cidade:'Curitiba',uf:'pr'}),
  {pais:'BR',cep:'80010000',logradouro:'Rua X',numero:'1',complemento:null,bairro:'Centro',cidade:'Curitiba',uf:'PR'})
})

test('endereço fora do Brasil vai com o código postal como veio, sem UF e com bairro vazio como null', ()=>{
 assert.deepEqual(endereco.paraApi({pais:'us',cep:' SW1A 1AA ',street:'5th Avenue',number:'350',complement:'',bairro:' ',cidade:'New York',uf:'SP'}),
  {pais:'US',cep:'SW1A 1AA',logradouro:'5th Avenue',numero:'350',complemento:null,bairro:null,cidade:'New York',uf:null})
 assert.equal(endereco.paraApi({pais:'PT',cep:''}).cep,null)
 assert.equal(endereco.exterior('BR'),false)
 assert.equal(endereco.exterior('br'),false)
 assert.equal(endereco.exterior(''),false)
 assert.equal(endereco.exterior('US'),true)
 assert.ok(endereco.PAISES.includes('BR')&&endereco.PAISES.includes('US')&&endereco.PAISES.every(c=>/^[A-Z]{2}$/.test(c)))
 assert.equal(endereco.nomePais('US','pt-BR'),'Estados Unidos')
})

test('endereço da API (ou no formato antigo) volta para os campos da tela', ()=>{
 assert.deepEqual(endereco.daApi({cep:'80010000',logradouro:'Rua X',numero:'1',complemento:null,bairro:'Centro',cidade:'Curitiba',uf:'PR'}),
  {pais:'BR',cep:'80010-000',street:'Rua X',number:'1',complement:'',bairro:'Centro',cidade:'Curitiba',uf:'PR'})
 // Código postal estrangeiro não ganha o hífen do CEP.
 assert.deepEqual(endereco.daApi({pais:'US',cep:'10001234'}).cep,'10001234')
 assert.equal(endereco.daApi({street:'Rua Antiga',cep:'80010-000'}).street,'Rua Antiga')
 assert.deepEqual(endereco.daApi(null),{})
})

test('resposta do ViaCEP preenche rua, bairro, cidade e UF; CEP inexistente devolve null', ()=>{
 assert.deepEqual(endereco.viaCep({logradouro:'Rua X',bairro:'Centro',localidade:'Curitiba',uf:'PR'}),{street:'Rua X',bairro:'Centro',cidade:'Curitiba',uf:'PR'})
 assert.equal(endereco.viaCep({erro:true}),null)
 assert.equal(endereco.viaCep({logradouro:'',localidade:'X',uf:'ZZ'}).uf,'')
})

test('texto do cupom mostra o valor a pagar e o desconto só do plano escolhido', ()=>{
 const d={anual:44991,mensal:4491,descontoAnual:4999,descontoMensal:499}
 assert.match(cupom.textoCupom(d,'anual'),/^Anuidade com o cupom: R\$\s449,91 \(desconto de R\$\s49,99\)\.$/)
 assert.match(cupom.textoCupom(d,'recorrente'),/^Primeira parcela com o cupom \(as outras sem desconto\): R\$\s44,91 \(desconto de R\$\s4,99\)\.$/)
 assert.match(cupom.textoCupom({...d,descontoCiclo:true},'recorrente'),/^Cada uma das 12 parcelas do ano com o cupom: R\$\s44,91/)
 assert.doesNotMatch(cupom.textoCupom({anual:44991,mensal:4491},'anual'),/desconto de|NaN/)
 assert.equal(cupom.textoCupom(null),'')
 assert.equal(cupom.normalizar(' bemvinda '),'BEMVINDA')
})

test('escolha inicial vem do link de Planos só se a modalidade e o plano existirem', ()=>{
 const p=q=>new URLSearchParams(q)
 assert.deepEqual(cadastro.escolhaInicial(p('modalidade=efetivo&plano=recorrente'),[efetivo],planos),{modalidade:'efetivo',plano:'recorrente'})
 assert.deepEqual(cadastro.escolhaInicial(p('modalidade=full&plano=x'),[efetivo],planos),{modalidade:'',plano:'anual'})
})

test('preço do plano e aviso de documentos saem da modalidade', ()=>{
 assert.match(cadastro.precoPlano(efetivo,'anual'),/499,90 por ano/)
 assert.match(cadastro.precoPlano(efetivo,'recorrente'),/12 parcelas mensais de R\$\s49,90/)
 assert.match(cadastro.precoPlano(honorario,'anual'),/não tem cobrança/)
 assert.equal(cadastro.precoPlano(undefined,'anual'),'')
 assert.match(cadastro.avisoDocumentos(estudante),/Declaração de matrícula/)
 assert.equal(cadastro.avisoDocumentos(afiliado),'')
})

test('corpo do cadastro da estrangeira: sem CPF e com a marca estrangeira; sem a marca, CPF continua', ()=>{
 const campos={nome:'Joan',sobrenome:'Smith',email:'joan@exemplo.com',cpf:'',estrangeira:true,telefone:'+1 202 555 0123',endereco:{pais:'US'},
  modalidade:'efetivo',plano:'anual',senha:'senha123',aceiteTermos:true,maiorDeIdade:true}
 const corpo=cadastro.montar(campos,efetivo)
 assert.equal(corpo.estrangeira,true)
 assert.equal('cpf' in corpo,false)
 assert.equal(corpo.telefone,'12025550123')
 assert.equal('estrangeira' in cadastro.montar({...campos,estrangeira:'on'},efetivo),false)
 assert.equal(cadastro.montar({...campos,estrangeira:false,cpf:'529.982.247-25'},efetivo).cpf,'52998224725')
})

test('corpo do cadastro: só dígitos no CPF e telefone, cupom só com cobrança, aceite booleano', ()=>{
 const campos={nome:' Ana ',sobrenome:'Lima',email:' Ana@Exemplo.com ',cpf:'529.982.247-25',telefone:'(41) 99999-8888',endereco:{cep:'80010000'},
  modalidade:'efetivo',plano:'anual',cupom:' bemvinda ',senha:' senha123 ',aceiteTermos:true,maiorDeIdade:true,precoAnual:1}
 const corpo=cadastro.montar(campos,efetivo)
 assert.deepEqual(corpo,{nome:'Ana',sobrenome:'Lima',email:'ana@exemplo.com',cpf:'52998224725',telefone:'41999998888',endereco:{cep:'80010000'},
  modalidade:'efetivo',plano:'anual',cupom:'BEMVINDA',senha:' senha123 ',aceiteTermos:true,maiorDeIdade:true})
 assert.equal(cadastro.montar({...campos,modalidade:'honorario'},honorario).cupom,null)
 assert.equal(cadastro.montar({...campos,cupom:''},efetivo).cupom,null)
 assert.equal(cadastro.montar({...campos,aceiteTermos:'on'},efetivo).aceiteTermos,false)
 // Maioridade: só true conta; caixa desmarcada ou ausente vai false (a API recusa).
 assert.equal(cadastro.montar({...campos,maiorDeIdade:'on'},efetivo).maiorDeIdade,false)
 assert.equal(cadastro.montar({...campos,maiorDeIdade:undefined},efetivo).maiorDeIdade,false)
})

test('senha fraca: menos de 8, sem letra ou sem número', ()=>{
 for(const s of ['abc123','abcdefgh','12345678'])assert.equal(cadastro.senhaFraca(s),true,s)
 assert.equal(cadastro.senhaFraca('senha1234'),false)
})

const doc=situacao=>({slug:'cert',nome:'Certificado',documento:situacao?{situacao,motivos:[]}:null})

test('envio de documento: livre em "documentos"; em "correcao" só os recusados ou com reenvio pedido', ()=>{
 assert.equal(solicitacao.podeEnviar('documentos',doc(null)),true)
 assert.equal(solicitacao.podeEnviar('documentos',doc('pendente')),true)
 assert.equal(solicitacao.podeEnviar('correcao',doc('reprovado')),true)
 assert.equal(solicitacao.podeEnviar('correcao',doc('correcao')),true)
 assert.equal(solicitacao.podeEnviar('correcao',doc('analise_manual')),false)
 assert.equal(solicitacao.podeEnviar('correcao',doc('aprovado')),false)
 for(const etapa of ['email_pendente','validando','pagamento','analise','aprovada','recusada'])assert.equal(solicitacao.podeEnviar(etapa,doc(null)),false,etapa)
})

test('situação do documento e da etapa em português', ()=>{
 assert.equal(solicitacao.situacaoDoc(doc(null)),'Ainda não enviado')
 assert.equal(solicitacao.situacaoDoc(doc('analise_manual')),'Em análise pela diretoria')
 assert.equal(solicitacao.etapaInfo({etapa:'correcao'}).titulo,'Correção pedida')
 assert.match(solicitacao.etapaInfo({etapa:'analise',pago:true}).texto,/^Pagamento confirmado/)
 assert.equal(solicitacao.etapaInfo({etapa:'nova'}).titulo,'Sua solicitação')
})

test('volta do Asaas: texto de confirmação só na etapa de pagamento, e a consulta para depois de 2 minutos', ()=>{
 assert.equal(solicitacao.etapaInfo({etapa:'pagamento'},true).titulo,'Estamos confirmando seu pagamento')
 assert.equal(solicitacao.etapaInfo({etapa:'pagamento'}).titulo,'Falta o pagamento')
 assert.equal(solicitacao.etapaInfo({etapa:'documentos'},true).titulo,'Envie seus documentos')
 assert.equal(solicitacao.consultaPagamento(29),'agendar')
 assert.equal(solicitacao.consultaPagamento(30),'esgotou')
})

test('link da API só abre se for https ou do próprio site', ()=>{
 const origem='http://localhost:8092'
 assert.equal(solicitacao.urlSegura('https://sandbox.asaas.com/i/123',origem),'https://sandbox.asaas.com/i/123')
 assert.equal(solicitacao.urlSegura('http://localhost:8092/api/arquivos/1?x=1',origem),'http://localhost:8092/api/arquivos/1?x=1')
 // A API manda o arquivo como caminho relativo.
 assert.equal(solicitacao.urlSegura('/api/arquivos/1?expires=1&signature=ab',origem),'http://localhost:8092/api/arquivos/1?expires=1&signature=ab')
 for(const ruim of ['javascript:alert(1)','http://mal.com/x','//mal.com/x','data:text/html,x',null,''])assert.equal(solicitacao.urlSegura(ruim,origem),null,String(ruim))
})

test('valor da solicitação segue o plano e mostra o cupom', ()=>{
 const s={modalidade:{cobra:true},plano:'anual',valor:{anual:44991,mensal:4491,desconto:4999,cupom:'BEMVINDA'}}
 assert.match(solicitacao.valorTexto(s),/Anuidade: R\$\s449,91 \(com o cupom BEMVINDA\)/)
 assert.match(solicitacao.valorTexto({...s,plano:'recorrente'}),/Primeira parcela: R\$\s44,91/)
 assert.equal(solicitacao.valorTexto({...s,valor:null}),'')
 assert.equal(solicitacao.valorTexto({...s,modalidade:{cobra:false}}),'')
})

test('linha do tempo pula documentos e pagamento quando a modalidade não exige', ()=>{
 const base={modalidade:{cobra:true},documentosExigidos:[doc(null)],pago:false}
 const estados=s=>solicitacao.passos(s).map(p=>p.id+':'+p.estado).join(' ')
 assert.equal(estados({...base,etapa:'correcao'}),'email:feito documentos:atual pagamento:falta aprovada:falta')
 // Análise manual: diretoria analisa antes do pagamento.
 assert.equal(estados({...base,etapa:'analise'}),'email:feito documentos:feito analise:atual pagamento:falta aprovada:falta')
 assert.equal(estados({...base,etapa:'analise',pago:true}),'email:feito documentos:feito pagamento:feito analise:atual aprovada:falta')
 // Pagou, entrou: sem passo de análise depois.
 assert.equal(estados({...base,etapa:'aprovada',pago:true}),'email:feito documentos:feito pagamento:feito aprovada:feito')
 assert.equal(estados({modalidade:{cobra:false},documentosExigidos:[],etapa:'aprovada'}),'email:feito analise:feito aprovada:feito')
 assert.deepEqual(solicitacao.passos({...base,etapa:'recusada'}),[])
})

test('arquivo aceito: PDF, JPG ou PNG até 10 MB', ()=>{
 assert.equal(solicitacao.arquivoAceito({type:'application/pdf',size:1000}),true)
 assert.equal(solicitacao.arquivoAceito({type:'image/png',size:10*1024*1024}),true)
 assert.equal(solicitacao.arquivoAceito({type:'image/png',size:10*1024*1024+1}),false)
 assert.equal(solicitacao.arquivoAceito({type:'image/webp',size:10}),false)
 assert.equal(solicitacao.arquivoAceito(null),false)
})

test('consulta automática: agenda até 20 vezes em "validando", depois avisa; fora dela para', ()=>{
 assert.equal(solicitacao.proximaConsulta('validando',0),'agendar')
 assert.equal(solicitacao.proximaConsulta('validando',19),'agendar')
 assert.equal(solicitacao.proximaConsulta('validando',20),'esgotou')
 for(const etapa of ['documentos','correcao','pagamento','analise'])assert.equal(solicitacao.proximaConsulta(etapa,20),'parar',etapa)
})

test('assinatura da solicitação ignora a URL assinada e muda com a situação do documento', ()=>{
 const s=url=>({etapa:'validando',pago:false,documentosExigidos:[{slug:'cert',documento:{situacao:'pendente',motivos:[],arquivo:{nome:'a.pdf',url}}}]})
 assert.equal(solicitacao.assinatura(s('https://x/1?expires=1')),solicitacao.assinatura(s('https://x/1?expires=2')))
 const aprovado=s('u');aprovado.documentosExigidos[0].documento.situacao='aprovado'
 assert.notEqual(solicitacao.assinatura(aprovado),solicitacao.assinatura(s('u')))
 assert.notEqual(solicitacao.assinatura({...s('u'),etapa:'pagamento'}),solicitacao.assinatura(s('u')))
})

test('preço dos cartões de Planos vem das modalidades; Estudante ou Afiliado mostra o menor', ()=>{
 assert.deepEqual(valores.precoCartao([efetivo,estudante,afiliado,honorario],'effective'),{annual:49990,monthly:4990})
 assert.deepEqual(valores.precoCartao([efetivo,estudante,afiliado],'student'),{annual:35000,monthly:3500})
 assert.equal(valores.precoCartao([honorario],'student'),null)
 assert.equal(valores.precoCartao(null,'effective'),null)
 assert.equal(valores.linkCadastro('effective',true),'../cadastro/?modalidade=efetivo&plano=recorrente')
 assert.equal(valores.linkCadastro('student',false),'../cadastro/?plano=anual')
})

// Página do cadastro no "navegador" (vm): sem login abre o formulário; conta sem solicitação mostra aviso.
function pagina(get,sessao={},search=''){
 const elemento=()=>({hidden:true,textContent:'',append(...f){(this.filhos??=[]).push(...f)},setAttribute(){},classList:{toggle(){}},replaceChildren(){}})
 const els={'#request':elemento(),'#carregando':elemento(),'#requestStatus':elemento(),'h1':elemento(),'.lead':elemento()}
 const chamadas=[]
 const ctx={document:{querySelector:s=>els[s]??null,createElement:elemento,createElementNS:elemento},location:{origin:'http://localhost',pathname:'/cadastro/',search},URL,URLSearchParams,setTimeout,clearTimeout,
  aspieApi:{get,raiz:new URL('http://localhost/')},aspieCadastro:{abrir:()=>chamadas.push('abrir')},
  aspieSessao:{sair:()=>chamadas.push('sair'),limpar:()=>chamadas.push('limpar'),login:()=>'http://localhost/login/',guardar:()=>chamadas.push('guardar'),destino:p=>p.cargo?'/diretoria/':'/plataforma/',...sessao}}
 ctx.location.replace=u=>chamadas.push('ir:'+u)
 vm.createContext(ctx)
 vm.runInContext(readFileSync(new URL('../cadastro/solicitacao.js',import.meta.url),'utf8'),ctx)
 return {els,chamadas}
}
const esperar=()=>new Promise(r=>setTimeout(r,0))
const falha=status=>async()=>{throw Object.assign(new Error('x'),{status})}

test('cadastro sem login (401) abre o formulário', async()=>{
 const p=pagina(falha(401))
 await esperar()
 assert.deepEqual(p.chamadas,['abrir'])
})

test('volta do Asaas: sem sessão vai para o login e retorna; com o pagamento confirmado entra na plataforma', async()=>{
 const semSessao=pagina(falha(401),{},'?pagamento=ok')
 await esperar()
 assert.deepEqual(semSessao.chamadas,['ir:http://localhost/login/?retorno=%2Fcadastro%2F%3Fpagamento%3Dok'])
 const associada={id:2,cargo:null,associada:{emDia:true}}
 const paga=pagina(async url=>({data:url==='/api/auth/eu'?associada:{etapa:'aprovada'}}),{},'?pagamento=ok')
 await esperar();await esperar()
 assert.deepEqual(paga.chamadas,['guardar','ir:/plataforma/'])
})

test('conta logada sem solicitação (404) avisa e oferece sair', async()=>{
 const p=pagina(falha(404))
 await esperar()
 assert.deepEqual(p.chamadas,[])
 assert.match(p.els['#carregando'].textContent,/não tem solicitação/)
})

test('conta da diretoria sem solicitação (404) ganha link para a área dela, além de sair', async()=>{
 const diretora={id:1,nome:'Diretora Teste',cargo:'presidencia',associada:null}
 const p=pagina(async url=>{if(url==='/api/auth/eu')return {data:diretora};throw Object.assign(new Error('x'),{status:404})})
 await esperar();await esperar()
 const link=p.els['#carregando'].filhos.find(f=>f.href)
 assert.equal(link.href,'/diretoria/')
 assert.equal(link.textContent,'Ir para o painel da diretoria')
 assert.ok(p.els['#carregando'].filhos.some(f=>f.textContent==='Sair'))
})

test('conta bloqueada (403) limpa a sessão e vai para o login explicar', async()=>{
 const p=pagina(falha(403))
 await esperar()
 assert.deepEqual(p.chamadas,['limpar','ir:http://localhost/login/?bloqueado=1'])
})

test('autorização do validador: só com validador disponível, texto da API e documento a enviar', ()=>{
 const doc=situacao=>({slug:'rg',nome:'RG',documento:situacao?{situacao}:null})
 const base={etapa:'documentos',documentosExigidos:[doc(null)],validacaoAutomatica:{disponivel:true,texto:' Autorizo o envio ao validador. '}}
 assert.equal(solicitacao.textoAutorizacao(base),'Autorizo o envio ao validador.')
 assert.equal(solicitacao.textoAutorizacao({...base,validacaoAutomatica:{disponivel:false,texto:'x'}}),'')
 assert.equal(solicitacao.textoAutorizacao({...base,validacaoAutomatica:{disponivel:true,texto:''}}),'')
 assert.equal(solicitacao.textoAutorizacao({...base,validacaoAutomatica:undefined}),'')
 assert.equal(solicitacao.textoAutorizacao({...base,etapa:'analise'}),'')
 // Correção só da diretoria (nada a reenviar com documento aprovado): sem caixa.
 assert.equal(solicitacao.textoAutorizacao({...base,etapa:'correcao',documentosExigidos:[doc('aprovado')]}),'')
 assert.equal(solicitacao.textoAutorizacao({...base,etapa:'correcao',documentosExigidos:[doc('reprovado')]}),'Autorizo o envio ao validador.')
})

test('pedir análise da diretoria só na correção causada pelo validador', ()=>{
 const doc=situacao=>({slug:'rg',nome:'RG',documento:{situacao}})
 assert.equal(solicitacao.podePedirRevisao({etapa:'correcao',podePedirRevisao:true,documentosExigidos:[doc('reprovado')]}),true)
 assert.equal(solicitacao.podePedirRevisao({etapa:'correcao',podePedirRevisao:false,documentosExigidos:[doc('reprovado')]}),false)
 assert.equal(solicitacao.podePedirRevisao({etapa:'correcao',podePedirRevisao:'1'}),false)
 assert.equal(solicitacao.podePedirRevisao({etapa:'correcao',documentosExigidos:[doc('reprovado')]}),false)
 assert.equal(solicitacao.podePedirRevisao(null),false)
})

test('telefone: guarda os dígitos do número estrangeiro digitado antes de escolher o país', ()=>{
 const tel=cadastro.telefone
 // No Brasil: máscara de DDD.
 assert.deepEqual(tel('11987654321',false),{valor:'(11) 98765-4321',erro:''})
 assert.deepEqual(tel('1133334444',false),{valor:'(11) 3333-4444',erro:''})
 assert.deepEqual(tel('119876',false).erro,'ddd')
 // Celular tem 9 dígitos e começa com 9; fixo tem 8 e começa de 2 a 5.
 assert.equal(tel('4133334444',false).erro,'')
 for(const errado of ['4198765432','41887654321','41333344445'])assert.equal(tel(errado,false).erro,'ddd',errado)
 // Número de fora digitado com o país ainda no Brasil: nenhum dígito some, e o campo pede o DDD.
 assert.deepEqual(tel('+44 20 7946 0958',false),{valor:'+442079460958',erro:'ddd'})
 assert.deepEqual(tel('4420794609581',false),{valor:'4420794609581',erro:'ddd'})
 // Um dígito a mais no número brasileiro aparece, para ela apagar.
 assert.deepEqual(tel('(11) 98765-43215',false),{valor:'119876543215',erro:'ddd'})
 assert.deepEqual(tel('+',false),{valor:'+',erro:'ddd'})
 // Depois de escolher o país, o mesmo valor vale inteiro.
 assert.deepEqual(tel('+442079460958',true),{valor:'+442079460958',erro:''})
 assert.deepEqual(tel('+1 202 555 0123',true),{valor:'+12025550123',erro:''})
 assert.equal(tel('1234567890123456789',true).valor,'+123456789012345')
 assert.deepEqual(tel('+351 21',true).erro,'pais')
 assert.deepEqual(tel('',false),{valor:'',erro:'ddd'})
 assert.deepEqual(tel('',true),{valor:'',erro:'pais'})
})
