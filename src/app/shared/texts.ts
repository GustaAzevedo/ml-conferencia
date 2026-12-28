/** Every sentence of the screens. The compiler refuses a language with a missing one. */
const EN = {
  language: 'Language',
  close: 'Close',
  back: 'All checks',
  titles: { checks: 'Checks', newCheck: 'New check', check: 'Check', team: 'Team', signIn: 'Sign in' },
  menu: { label: 'Main', checks: 'Checks', team: 'Team', leave: 'Sign out' },
  roles: { MANAGER: 'Manager', OPERATOR: 'Operator' },
  account: {
    title: 'Sign in', username: 'Username', password: 'Password', enter: 'Sign in', help: 'No account yet? A manager creates it for you.',
    pitch: 'Every package, accounted for.', about: 'Scan, and see right away what matches the list, what is missing and what should not be there.',
  },
  list: {
    title: 'Checks', new: 'New check', open: 'In progress', closed: 'Finished', continue: 'Continue',
    of: (done: string, all: string) => `${done} of ${all}`, matched: 'matched', missing: (n: string) => `${n} missing`, toScan: (n: string) => `${n} to scan`, extras: (n: string) => `${n} extra`,
    noList: 'Waiting for the list', none: 'No checks yet', noneManager: 'Import the list of expected packages to start the first one.', noneOperator: 'When a manager starts one, it shows up here.',
    noneOpen: 'Nothing in progress right now.', when: 'When', result: 'Result', complete: 'Complete',
  },
  new: {
    title: 'New check', drop: 'Drop the spreadsheet here', or: 'Excel or CSV, up to 10,000 packages', choose: 'Choose a file', change: 'Choose another file',
    format: 'How the file should look', formatAbout: 'The first line has the titles. The code goes in column A and the reason, if there is one, in column C.', sample: 'Download a sample',
    code: 'Code', note: 'Note', reason: 'Reason', found: (n: string) => `${n} ${n === '1' ? 'package' : 'packages'} found`, line: 'Line', first: (n: number) => `The first ${n} lines`,
    ignored: (lines: string) => `${lines.includes(',') ? 'Lines' : 'Line'} ${lines} skipped: the code is not a number.`, repeated: (n: string) => (n === '1' ? 'One repeated code was counted once.' : `${n} repeated codes were counted once.`),
    start: (n: string) => `Start with ${n} ${n === '1' ? 'package' : 'packages'}`, empty: 'No package found. Check that the codes are in column A, starting on the second line.',
    unreadable: 'This file could not be read. Save it again as .xlsx or .csv.', tooMany: 'The list has more than 10,000 packages. Split it in two.', tooLong: 'One of the codes has more than 80 digits. Check column A.',
  },
  reasons: { DAMAGED_PRODUCT: 'Damaged product', RECIPIENT_ABSENT: 'Recipient absent', WRONG_ADDRESS: 'Wrong address', UNKNOWN: 'No reason' },
  check: {
    field: 'Scan or type a code', ready: 'Ready to scan', resume: 'Click to keep scanning', add: 'Check',
    waiting: 'Scan a package', waitingAbout: 'The result shows up here, large enough to read from a distance.', sending: 'Checking',
    results: { CONFIRMED: 'On the list', REPEATED: 'Already scanned', EXTRA: 'Not on the list', FAILED: 'Not saved' },
    failed: 'This code was not saved.', again: 'Send again', invalid: 'This code has characters that no label uses. Scan it again.',
    recent: 'Recent', toScan: 'To scan', remaining: 'Missing', because: (reason: string) => `Reason on the list: ${reason}`, extras: 'Extra', noRecent: 'What you scan shows up here.', noRemaining: 'Nothing is missing.', noExtras: 'No extra packages.',
    progress: (done: string, all: string) => `${done} of ${all} matched`, mute: 'Turn the sounds off', unmute: 'Turn the sounds on', soundsOff: 'Sounds off', soundsOn: 'Sounds on',
    finish: 'Finish', finishMissing: (n: string) => (n === '1' ? 'One package was not scanned. It will be recorded as missing.' : `${n} packages were not scanned. They will be recorded as missing.`), finishComplete: 'Everything on the list was found.',
    finishAbout: "A finished check can't be reopened.", finishYes: 'Finish now', keep: 'Keep scanning',
    finished: (when: string) => `Finished ${when}`, download: 'Download', lists: 'Lists', more: (n: string) => `and ${n} more`, stateColumn: 'State', states: { CONFIRMED: 'Matched', MISSING: 'Missing', PENDING: 'Missing', EXTRA: 'Extra' },
  },
  team: {
    title: 'Team', people: 'Who can sign in', add: 'Add someone', username: 'Username', usernameHelp: '3 to 40 letters, numbers, dots or hyphens', password: 'Password', passwordHelp: "Use 10 characters or more. It can't be changed later, so share it privately.",
    role: 'Role', roleAbout: { MANAGER: 'Also imports lists, finishes checks and manages the team', OPERATOR: 'Scans packages and sees past results' }, create: 'Create account',
    remove: 'Remove', removeOne: (name: string) => `Remove ${name}`, sure: (name: string) => `Remove ${name}? Access ends right away.`, keep: 'Keep', you: 'You',
    added: (name: string) => `${name} can sign in now`, removed: (name: string) => `${name} no longer has access`,
  },
  problems: {
    SESSION_FINALIZED: 'This check is already finished.', LIST_ALREADY_IMPORTED: 'This check already has a list.', LIST_NOT_IMPORTED: 'This check has no list yet.',
    DUPLICATE_PACKAGE: 'The list has a repeated code.', TOO_MANY_EXTRAS: 'There are too many packages outside the list. Check if this is the right list.',
    INVALID_CREDENTIALS: 'Wrong username or password.', INVALID_USERNAME: 'Use 3 to 40 letters, numbers, dots or hyphens in the username.',
    USERNAME_IN_USE: 'Someone already has this username. Choose another one.', WEAK_PASSWORD: 'Use a password with 10 characters or more.', PASSWORD_TOO_LONG: 'Use a shorter password.',
    OWN_ACCOUNT: 'Ask another manager to remove your account.', NOT_FOUND: 'We could not find this. It may have been removed.', CONFLICT: 'Someone changed this at the same time. Try again.',
    VALIDATION_ERROR: 'Something in the data was not accepted. Check it and try again.',
  },
  failures: {
    wait: 'Too many attempts. Wait a few minutes and try again.', offline: 'We could not reach the system. Check that it is running and try again.',
    session: 'Your session ended. Sign in again.', ours: 'Something went wrong on our side. Try again.',
  },
};

export type Texts = typeof EN;
export type Problem = keyof Texts['problems'];

const PT: Texts = {
  language: 'Idioma',
  close: 'Fechar',
  back: 'Todas as conferências',
  titles: { checks: 'Conferências', newCheck: 'Nova conferência', check: 'Conferência', team: 'Equipe', signIn: 'Entrar' },
  menu: { label: 'Principal', checks: 'Conferências', team: 'Equipe', leave: 'Sair' },
  roles: { MANAGER: 'Gerente', OPERATOR: 'Operador' },
  account: {
    title: 'Entrar', username: 'Usuário', password: 'Senha', enter: 'Entrar', help: 'Ainda não tem conta? Quem cria é o gerente.',
    pitch: 'Cada pacote no seu lugar.', about: 'Leia o código e veja na hora o que confere com a lista, o que falta e o que não deveria estar ali.',
  },
  list: {
    title: 'Conferências', new: 'Nova conferência', open: 'Em andamento', closed: 'Finalizadas', continue: 'Continuar',
    of: (done, all) => `${done} de ${all}`, matched: 'conferidos', missing: (n) => `${n} faltando`, toScan: (n) => `${n} a conferir`, extras: (n) => `${n} a mais`,
    noList: 'Esperando a lista', none: 'Nenhuma conferência ainda', noneManager: 'Importe a lista de pacotes esperados para começar a primeira.', noneOperator: 'Quando um gerente começar uma, ela aparece aqui.',
    noneOpen: 'Nada em andamento agora.', when: 'Quando', result: 'Resultado', complete: 'Completa',
  },
  new: {
    title: 'Nova conferência', drop: 'Solte a planilha aqui', or: 'Excel ou CSV, com até 10.000 pacotes', choose: 'Escolher arquivo', change: 'Escolher outro arquivo',
    format: 'Como o arquivo deve ser', formatAbout: 'A primeira linha tem os títulos. O código fica na coluna A e o motivo, se houver, na coluna C.', sample: 'Baixar um exemplo',
    code: 'Código', note: 'Observação', reason: 'Motivo', found: (n) => (n === '1' ? '1 pacote encontrado' : `${n} pacotes encontrados`), line: 'Linha', first: (n) => `As primeiras ${n} linhas`,
    ignored: (lines) => `${lines.includes(',') ? 'Linhas ignoradas' : 'Linha ignorada'}: ${lines}. O código não é um número.`, repeated: (n) => (n === '1' ? 'Um código repetido contou uma vez só.' : `${n} códigos repetidos contaram uma vez só.`),
    start: (n) => `Começar com ${n} ${n === '1' ? 'pacote' : 'pacotes'}`, empty: 'Nenhum pacote encontrado. Confira se os códigos estão na coluna A, a partir da segunda linha.',
    unreadable: 'Não deu para ler este arquivo. Salve de novo como .xlsx ou .csv.', tooMany: 'A lista tem mais de 10.000 pacotes. Divida em duas.', tooLong: 'Um dos códigos tem mais de 80 dígitos. Confira a coluna A.',
  },
  reasons: { DAMAGED_PRODUCT: 'Produto danificado', RECIPIENT_ABSENT: 'Destinatário ausente', WRONG_ADDRESS: 'Endereço incorreto', UNKNOWN: 'Sem motivo' },
  check: {
    field: 'Leia ou digite um código', ready: 'Pronto para ler', resume: 'Clique para continuar lendo', add: 'Conferir',
    waiting: 'Leia um pacote', waitingAbout: 'O resultado aparece aqui, grande o bastante para ler de longe.', sending: 'Conferindo',
    results: { CONFIRMED: 'Está na lista', REPEATED: 'Já foi lido', EXTRA: 'Fora da lista', FAILED: 'Não foi salvo' },
    failed: 'Este código não foi salvo.', again: 'Enviar de novo', invalid: 'Este código tem caracteres que nenhuma etiqueta usa. Leia de novo.',
    recent: 'Recentes', toScan: 'A conferir', remaining: 'Faltando', because: (reason) => `Motivo na lista: ${reason}`, extras: 'A mais', noRecent: 'O que você ler aparece aqui.', noRemaining: 'Não falta nada.', noExtras: 'Nenhum pacote a mais.',
    progress: (done, all) => `${done} de ${all} conferidos`, mute: 'Desligar os sons', unmute: 'Ligar os sons', soundsOff: 'Sons desligados', soundsOn: 'Sons ligados',
    finish: 'Finalizar', finishMissing: (n) => (n === '1' ? '1 pacote não foi lido. Ele fica registrado como faltando.' : `${n} pacotes não foram lidos. Eles ficam registrados como faltando.`), finishComplete: 'Tudo o que estava na lista foi encontrado.',
    finishAbout: 'Uma conferência finalizada não pode ser reaberta.', finishYes: 'Finalizar agora', keep: 'Continuar lendo',
    finished: (when) => `Finalizada ${when.charAt(0).toLowerCase()}${when.slice(1)}`, download: 'Baixar', lists: 'Listas', more: (n) => `e mais ${n}`, stateColumn: 'Situação', states: { CONFIRMED: 'Conferido', MISSING: 'Faltando', PENDING: 'Faltando', EXTRA: 'Fora da lista' },
  },
  team: {
    title: 'Equipe', people: 'Quem pode entrar', add: 'Adicionar alguém', username: 'Usuário', usernameHelp: 'De 3 a 40 letras, números, pontos ou hífens', password: 'Senha', passwordHelp: 'Use 10 caracteres ou mais. Ela não pode ser trocada depois, então entregue em particular.',
    role: 'Papel', roleAbout: { MANAGER: 'Também importa listas, finaliza conferências e cuida da equipe', OPERATOR: 'Lê os pacotes e consulta resultados anteriores' }, create: 'Criar conta',
    remove: 'Remover', removeOne: (name) => `Remover ${name}`, sure: (name) => `Remover ${name}? O acesso termina na hora.`, keep: 'Manter', you: 'Você',
    added: (name) => `${name} já pode entrar`, removed: (name) => `${name} não tem mais acesso`,
  },
  problems: {
    SESSION_FINALIZED: 'Esta conferência já foi finalizada.', LIST_ALREADY_IMPORTED: 'Esta conferência já tem uma lista.', LIST_NOT_IMPORTED: 'Esta conferência ainda não tem lista.',
    DUPLICATE_PACKAGE: 'A lista tem um código repetido.', TOO_MANY_EXTRAS: 'Há pacotes demais fora da lista. Confira se esta é a lista certa.',
    INVALID_CREDENTIALS: 'Usuário ou senha não conferem.', INVALID_USERNAME: 'No usuário, use de 3 a 40 letras, números, pontos ou hífens.',
    USERNAME_IN_USE: 'Alguém já tem esse usuário. Escolha outro.', WEAK_PASSWORD: 'Use uma senha com 10 caracteres ou mais.', PASSWORD_TOO_LONG: 'Use uma senha mais curta.',
    OWN_ACCOUNT: 'Peça a outro gerente para remover a sua conta.', NOT_FOUND: 'Não encontramos. Pode ter sido removido.', CONFLICT: 'Alguém mudou isto ao mesmo tempo. Tente de novo.',
    VALIDATION_ERROR: 'Algo nos dados não foi aceito. Confira e tente de novo.',
  },
  failures: {
    wait: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.', offline: 'Não conseguimos falar com o sistema. Confira se ele está ligado e tente de novo.',
    session: 'Sua sessão terminou. Entre de novo.', ours: 'Algo deu errado do nosso lado. Tente de novo.',
  },
};

export const TEXTS = { en: EN, pt: PT };
