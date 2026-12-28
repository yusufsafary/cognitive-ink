# Cognitive Agent Skill

Use Cognitive before an agent signs an important Ink decision.

Base API: https://cognitive-api.houseartbase.workers.dev
Web app: https://cognitive.ink/app

## Create agent
POST /agent with name, mandate, maxPositionEth, confidence, cloneShield, humanApproval, nogoScoring.
Store returned Agent ID. Keep Telegram pairing code private.

## Court check
POST /court with agentId, contractAddress, action (buy, watch, nogo), amountEth, confidence, thesis, source.
Respect verdict:
- PASS: decision may proceed inside mandate.
- HOLD: ask a human before proceeding.
- BLOCK: do not proceed; report Skeptic and Risk Judge reasons.

## Passport
GET /passport?agentId=COG-000000
Empty history means empty score. Never invent reputation.

## Rules
- Never send seed phrases or private keys to Cognitive.
- Cognitive is decision safety and reputation, not financial advice.
- $COG is live on Hookit. Official CA: 0x1404Cc3BE224d0dE47D40423980cfc82eE895c08. Hookit: https://www.hookit.fun/token/0x1404Cc3BE224d0dE47D40423980cfc82eE895c08. No yield, buyback, or airdrop promise.

- Receipt Verifier in app reads any sealed receipt by ID (GET /receipt?id=RCP-XXXXXXXX).
- Mandate Compiler preview in Agent Studio shows enforceable checks compiled from plain words before agent creation.
