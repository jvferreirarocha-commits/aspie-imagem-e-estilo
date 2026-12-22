// Lógica pura da base do front (api.js, sessao.js, cpf.js, login/conta.js). Rodar na raiz do front: node --test
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const api=require('../api.js')
const sessao=require('../sessao.js')
const cpf=require('../cpf.js')
const conta=require('../login/conta.js')

test('lê o cookie XSRF-TOKEN decodificado e ignora os outros', ()=>{
 assert.equal(api.lerCookie('a=1; XSRF-TOKEN=abc%3D%3D; laravel_session=x','XSRF-TOKEN'),'abc==')
 assert.equal(api.lerCookie('XSRF-TOKEN-2=x','XSRF-TOKEN'),null)
 assert.equal(api.lerCookie('','XSRF-TOKEN'),null)
 assert.equal(api.lerCookie('XSRF-TOKEN=%E0%A4%A','XSRF-TOKEN'),null)
})

test('monta erros por campo com a primeira mensagem de cada campo', ()=>{
 const corpo={message:'x',errors:{senha:['Fraca.','Outra.'],'endereco.cep':['CEP inválido.']}}
 assert.deepEqual(api.errosPorCampo(corpo),{senha:'Fraca.','endereco.cep':'CEP inválido.'})
 assert.deepEqual(api.errosPorCampo(null),{})
})

test('mensagem de erro amigável por código', ()=>{
 assert.equal(api.mensagemErro(422,{message:'The given data (and 1 more error)',errors:{identificador:['E-mail, CPF ou senha incorretos.']}}),'E-mail, CPF ou senha incorretos.')
 assert.equal(api.mensagemErro(403,{message:'Acesso negado.'}),'Você não tem permissão para fazer isso.')
 assert.equal(api.mensagemErro(403,{message:'Acesso bloqueado. Fale com a diretoria da ASPIE.'}),'Acesso bloqueado. Fale com a diretoria da ASPIE.')
 assert.match(api.mensagemErro(500,{message:'SQLSTATE[...]'}),/do nosso lado/)
 assert.match(api.mensagemErro(429,null),/Muitas tentativas/)
 assert.match(api.mensagemErro(0,null),/conectar/)
 assert.match(api.mensagemErro(404,{message:'No query results for model'}),/Não encontramos/)
})

test('o erro da API carrega status, mensagem e erros por campo', ()=>{
 const erro=new api.ApiErro(422,{errors:{email:['E-mail inválido.']}})
 assert.equal(erro.status,422)
 assert.equal(erro.message,'E-mail inválido.')
 assert.deepEqual(erro.errors,{email:'E-mail inválido.'})
 assert.ok(erro instanceof Error)
})

test('retorno só aceita caminho do próprio site', ()=>{
 assert.equal(api.caminhoSeguro('/plataforma/#aulas'),'/plataforma/#aulas')
 for(const ruim of ['//mal.com/x','/\\mal.com','https://mal.com','javascript:alert(1)','plataforma/','/a\nb',null,undefined,42])
  assert.equal(api.caminhoSeguro(ruim),null,String(ruim))
})

test('valida CPF pelo dígito verificador', ()=>{
 assert.equal(cpf.valido('529.982.247-25'),true)
 assert.equal(cpf.valido('52998224725'),true)
 assert.equal(cpf.valido('529.982.247-24'),false)
 assert.equal(cpf.valido('111.111.111-11'),false)
 assert.equal(cpf.valido('1234'),false)
})

test('formata CPF enquanto a pessoa digita', ()=>{
 assert.equal(cpf.formatar('5299'),'529.9')
 assert.equal(cpf.formatar('5299822'),'529.982.2')
 assert.equal(cpf.formatar('52998224725999'),'529.982.247-25')
 assert.equal(cpf.pareceCpf('529.982.247-25'),true)
 assert.equal(cpf.pareceCpf('ana@x.com'),false)
})

const associada={nome:'Ana Lima',cargo:null,permissoes:{},associada:{numero:42,apelido:'',modalidade:'Estudante',emDia:true}}
const vencida={...associada,associada:{...associada.associada,emDia:false}}
const diretor={nome:'Bia Souza',cargo:{slug:'eventos'},permissoes:{calendario:'editar',associados:'ver',financeiro:'sem_acesso'},associada:null}

test('estado da tela por área e pessoa', ()=>{
 assert.equal(sessao.estadoSessao(associada,'plataforma'),'1')
 assert.equal(sessao.estadoSessao(vencida,'plataforma'),'overdue')
 assert.equal(sessao.estadoSessao(diretor,'plataforma'),null)
 // Sem registro de associada não há prévia: a API da área dela responde 403 (EnsureMember).
 assert.equal(sessao.estadoSessao(diretor,'plataforma','board',true),null)
 assert.equal(sessao.estadoSessao({...diretor,associada:associada.associada},'plataforma','board'),'1')
 assert.equal(sessao.estadoSessao(diretor,'diretoria'),'board')
 assert.equal(sessao.estadoSessao(associada,'diretoria'),null)
 assert.equal(sessao.estadoSessao(diretor,'configuracoes'),'board')
 assert.equal(sessao.estadoSessao({...diretor,associada:associada.associada},'configuracoes','board'),'board')
 assert.equal(sessao.estadoSessao({...diretor,associada:associada.associada},'configuracoes','1'),'1')
 assert.equal(sessao.estadoSessao(null,'plataforma'),null)
})

test('motivo da falta de acesso vem da situação, não só de emDia', ()=>{
 assert.equal(sessao.semAcesso({associada:{situacao:'vencida',emDia:false}}),'vencida')
 for(const s of ['pendente','suspensa','cancelada'])assert.equal(sessao.semAcesso({associada:{situacao:s,emDia:false}}),s)
 assert.equal(sessao.semAcesso(vencida),'vencida')
})

test('dados das telas no localStorage são apagados na troca de conta; preferências ficam', ()=>{
 for(const k of ['aspie-demo-nickname','aspie-demo-photo','aspie-demo-email','aspie-demo-tel','aspie-demo-address','aspie-demo-note-01.12.2026','aspie:mensagens:1','aspie:002:board:1:photo',
  'aspie:002:members:v1','aspie:002:board:1','aspie:002:finance:v1','aspie:000:aulas:1','aspie:000:revista:3','aspie:000:revista:real','aspie-fav:/fotos/a.webp','aspie:agenda:1','aspie:club:v1','aspie-fav:aulas','aspie:admin:requests','aspie:admin:config','aspie-board-x'])assert.equal(sessao.chavePessoal(k),true,k)
 for(const k of ['aspie-lang','aspie-cookies','aspie-demo-text','aspie-board-text','aspie-demo-notifications','aspie-board-notifications','aspie-sessao-fim','aspie-dono','outro-site','aspiexyz'])assert.equal(sessao.chavePessoal(k),false,k)
})

test('destino depois do login respeita a área da pessoa', ()=>{
 assert.equal(sessao.destino(associada,null),'/plataforma/')
 assert.equal(sessao.destino(diretor,null),'/diretoria/')
 assert.equal(sessao.destino({nome:'X',cargo:null,associada:null},null),'/cadastro/')
 assert.equal(sessao.destino(associada,'/plataforma/#aulas'),'/plataforma/#aulas')
 assert.equal(sessao.destino(associada,'/diretoria/'),'/plataforma/')
 assert.equal(sessao.destino(diretor,'/plataforma/'),'/diretoria/')
 assert.equal(sessao.destino(diretor,'/plataforma/configuracoes/'),'/plataforma/configuracoes/')
 assert.equal(sessao.destino(diretor,'/login/'),'/diretoria/')
 assert.equal(sessao.destino(diretor,'/login/senha/'),'/login/senha/')
 assert.equal(sessao.destino(diretor,'//mal.com/'),'/diretoria/')
 assert.equal(sessao.destino(associada,'/site/plataforma/','/site/'),'/site/plataforma/')
 assert.equal(sessao.destino(associada,'/outro/','/site/'),'/site/plataforma/')
})

test('permissões, nome, iniciais, número e modalidade', ()=>{
 assert.equal(sessao.podeVer(diretor,'associados'),true)
 assert.equal(sessao.podeVer(diretor,'financeiro'),false)
 assert.equal(sessao.podeVer(diretor,'galeria'),false)
 assert.equal(sessao.podeEditar(diretor,'calendario'),true)
 assert.equal(sessao.podeEditar(diretor,'associados'),false)
 assert.equal(sessao.primeiroNome(associada),'Ana')
 assert.equal(sessao.primeiroNome({nome:'Ana',associada:{apelido:'Aninha'}}),'Aninha')
 assert.equal(sessao.iniciais('Maria da Silva Costa'),'MC')
 assert.equal(sessao.iniciais('Presidência (local)'),'PL')
 assert.equal(sessao.numeroFormatado(42),'000 042')
 assert.equal(sessao.numeroFormatado(1234567),'1234 567')
 assert.equal(sessao.numeroFormatado(undefined),'')
 assert.equal(sessao.indiceModalidade(associada),1)
 assert.equal(sessao.indiceModalidade({associada:{modalidade:'Honorário'}}),3)
 assert.equal(sessao.indiceModalidade(diretor),-1)
})

test('regra de senha igual à da API', ()=>{
 assert.equal(conta.problemaSenha('abc12345','abc12345'),'')
 assert.match(conta.problemaSenha('',''),/Digite/)
 assert.match(conta.problemaSenha('abcdefgh','abcdefgh'),/número/)
 assert.match(conta.problemaSenha('12345678','12345678'),/letra/)
 assert.match(conta.problemaSenha('abc1','abc1'),/8 caracteres/)
 assert.match(conta.problemaSenha('abc12345','abc12346'),/não são iguais/)
})

test('monta o endereço de confirmação de e-mail só com parâmetros válidos', ()=>{
 const ok=new URLSearchParams({id:'7',hash:'a'.repeat(40),expires:'1767000000',signature:'b'.repeat(64)})
 assert.equal(conta.urlVerificacao(ok),'/api/auth/verificar-email/7/'+'a'.repeat(40)+'?expires=1767000000&signature='+'b'.repeat(64))
 assert.equal(conta.urlVerificacao(new URLSearchParams({...Object.fromEntries(ok),id:'7/../x'})),null)
 assert.equal(conta.urlVerificacao(new URLSearchParams({id:'7'})),null)
})
