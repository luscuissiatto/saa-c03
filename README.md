# SAA-C03 · estudo rápido

Material gratuito, em português, para a certificação **AWS Certified Solutions Architect – Associate (SAA-C03)**.

**🔗 Acesse: [luscuissiatto.github.io/saa-c03](https://luscuissiatto.github.io/saa-c03/)**

[Plano](https://luscuissiatto.github.io/saa-c03/plano.html) · [Resumos](https://luscuissiatto.github.io/saa-c03/resumos.html) · [Aulas animadas](https://luscuissiatto.github.io/saa-c03/aulas.html) · [Flashcards](https://luscuissiatto.github.io/saa-c03/flashcards.html) · [Quiz](https://luscuissiatto.github.io/saa-c03/flashcards.html#quiz)

A ideia é simples: quase toda questão da prova se decide por uma ou duas palavras no enunciado, como "menor sobrecarga operacional", "UDP" ou "sem passar pela internet". Este site treina a ligação entre esse gatilho e o serviço certo.

## O que tem aqui

| | |
|---|---|
| **Plano até a prova** | Escolha a data da prova e os dias da semana: o site monta as sessões até lá (aprender, revisar, reforçar o domínio de maior peso e simulados no fim) e marca o que você já fez. |
| **Resumos** | Os 4 domínios do exame explicados em texto curto, com tabela “como decidir” e as pegadinhas de cada tema. |
| **Aula interativa** | “Por que meu Allow não funcionou?”: avaliação de políticas IAM em 19 telas, com simulador e prática com feedback. |
| **Aulas animadas** | 19 aulas de cerca de um minuto. O diagrama se monta cena a cena, cada cena tem um título com a ideia principal, e a aula termina com uma cola “para a prova” e uma pergunta. |
| **Flashcards** | 104 cartões com a pergunta na frente e o serviço certo, com o porquê, no verso. 57 estão marcados como essenciais. Revisão espaçada: o cartão que você acerta volta em 1, 3, 7, 14 e 30 dias; o que você erra volta amanhã. Filtro por domínio do exame. |
| **Quiz** | Os mesmos cartões em múltipla escolha, com as alternativas que mais confundem. |

Temas das aulas:

- **Segurança:** IAM (usuários, roles, políticas e SCP) · security group vs. NACL · criptografia com KMS, ACM e Secrets Manager · CloudTrail, Config, CloudWatch, GuardDuty e Inspector
- **Rede:** gateways de rede · endpoints · ALB, NLB e GWLB · CloudFront vs. Global Accelerator · políticas do Route 53 · API Gateway, Storage Gateway e Gateway Load Balancer
- **Resiliência:** RDS Multi-AZ vs. read replica · estratégias de DR · SQS e SNS · Kinesis, Firehose ou SQS · Auto Scaling
- **Armazenamento e custo:** EBS, EFS, FSx ou S3 · classes do S3 · opções de compra do EC2 · migração com DataSync, Snowball, DMS e Transfer Family

O progresso (revisão dos cartões, aulas feitas e plano) fica salvo no `localStorage` do navegador. Não há servidor, login nem coleta de dados.

## Como usar

- **Online:** abra [luscuissiatto.github.io/saa-c03](https://luscuissiatto.github.io/saa-c03/).
- **Local:** baixe o repositório e abra o `index.html` no navegador. Não precisa instalar nada.

### Publicar a sua própria cópia (fork)

1. Envie os arquivos para um repositório público.
2. Em **Settings → Pages**, escolha **Deploy from a branch**, a branch `main` e a pasta `/ (root)`.
3. Em um ou dois minutos o site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

## Estrutura

```
index.html            página inicial (mostra a sessão de hoje do plano)
plano.html            plano até a prova
resumos.html          resumos dos 4 domínios e pegadinhas
aulas.html            player das aulas animadas
aulas/politicas-iam.html  aula interativa (arquivo único, gerado)
flashcards.html       flashcards e quiz (quiz em flashcards.html#quiz)
assets/style.css      estilo compartilhado
assets/cards.js       banco de cartões (edite aqui para adicionar)
assets/flashcards.js  lógica dos flashcards e do quiz
assets/lessons-data.js  roteiro e diagramas das aulas (formato explicado no topo do arquivo)
assets/aulas.js       player das aulas
assets/study.js       domínios, unidades de estudo, revisão espaçada e geração do plano
assets/plano.js       página do plano
```

## Como contribuir com um cartão

Abra `assets/cards.js` e adicione um objeto no mesmo formato:

```js
{
  "tema": "Rede e borda",
  "dominio": "desempenho",  // seguro, resiliente, desempenho ou custo
  "pergunta": "Qual serviço ...?",
  "opcoes": ["Alternativa A", "Alternativa B", "Alternativa C"],
  "correta": 1,            // índice da opção certa, começando em 0
  "explicacao": "Por que B está certa e por que as outras não servem.",
  "essencial": false
}
```

Algumas regras:

- **Escreva com suas palavras.** Não copie questões de simulados pagos nem de cursos.
- **Nunca publique questões da prova oficial.** Isso viola o contrato de confidencialidade da AWS Certification e pode cancelar a certificação de quem fez.
- A explicação deve dizer por que a certa é certa e por que a alternativa mais tentadora está errada.

## Aviso

Projeto independente de estudo, sem vínculo com a Amazon Web Services. AWS e os nomes de serviços citados são marcas da Amazon.com, Inc. ou de suas afiliadas. Os diagramas são simplificações para memorização; confira os detalhes na [documentação da AWS](https://docs.aws.amazon.com/) e no [guia oficial do exame](https://aws.amazon.com/certification/certified-solutions-architect-associate/).

## Licença

Código sob a licença MIT (veja `LICENSE`).
