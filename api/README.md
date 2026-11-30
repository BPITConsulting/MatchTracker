# Aanmeldpagina: mail via Microsoft 365 (Azure Function)

De pagina [`aanmelden.html`](../aanmelden.html) stuurt een aanmelding naar deze Azure Function. De Function mailt ze via **Microsoft Graph** vanuit de gedeelde mailbox **matchtracker@bpitconsulting.be** naar **hello@bpitconsulting.be**, met het adres van de aanvrager als *Antwoorden aan*. Daarna krijgt de aanvrager een **bevestiging** in de Match Tracker-stijl (generiek logo als inline afbeelding uit `src/assets/logo.png`, *Antwoorden aan* hello@). Lukt die bevestiging niet, dan is de aanmelding zelf toch binnen.

```
aanmelden.html ──POST /api/aanmelden──► Azure Function ──Graph sendMail──► matchtracker@ → hello@
(GitHub Pages)                          (bewaart het geheim)
```

Zolang `API_URL` in `aanmelden.html` leeg is (of als versturen mislukt), opent de pagina een ingevulde mail in de mail-app van de aanvrager. De pagina werkt dus ook al vóór de Function bestaat.

## Bestanden

| Bestand | Wat |
|---|---|
| `src/functions/aanmelden.js` | De Function: herkomst controleren, rem per IP-adres, nakijken, mailen. |
| `src/lib.js` | De logica (nakijken, mail opbouwen, token + sendMail), zonder Azure-afhankelijkheden. |
| `src/assets/logo.png` | Generiek logo (kopie van `brand/icon-192.png`) voor de bevestigingsmail. |
| `test.mjs` | Test van de logica met nagebootste Microsoft-diensten: `node api/test.mjs`. Met een bestandsnaam erachter (`node api/test.mjs voorbeeld.html`) bewaart hij ook een voorbeeld van de bevestigingsmail. |
| `local.settings.example.json` | Voorbeeld van de instellingen om lokaal te draaien (kopieer naar `local.settings.json`, die niet in git komt). |

## Beveiliging

- **Het geheim** (client secret) staat enkel in de instellingen van de Function, nooit in de pagina of de repo.
- **De app mag enkel mailen vanuit matchtracker@**: via *RBAC for Applications* in Exchange Online, beperkt tot die ene mailbox. Geef de app daarom **geen** `Mail.Send`-toestemming in Entra ID: die geldt voor alle mailboxen en komt bovenop de beperking.
- **Enkel de eigen website** mag aanvragen sturen (CORS + controle van `Origin`).
- **Spam**: een verborgen lokveld, een minimum invultijd (3 s) en max. 5 aanvragen per uur per IP-adres.
- **Invoer** wordt afgekapt en ontsmet; de mail bevat enkel platte tekst.
- **Bevestiging naar de aanvrager**: vaste tekst (enkel naam en club worden overgenomen), en max. 50 per dag, zodat het formulier niet als mailrelais misbruikt kan worden.

## Eenmalig instellen

Vereist: [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli), [Azure Functions Core Tools v4](https://learn.microsoft.com/azure/azure-functions/functions-run-local) en de PowerShell-module `ExchangeOnlineManagement`. Alle commando's in PowerShell.

### 1. App registration (zonder API-rechten)

```powershell
az login
$app = az ad app create --display-name "Match Tracker aanmelden" --sign-in-audience AzureADMyOrg | ConvertFrom-Json
$sp  = az ad sp create --id $app.appId | ConvertFrom-Json
$secret = az ad app credential reset --id $app.appId --display-name "function" --years 1 --query password -o tsv
$tenant = az account show --query tenantId -o tsv
"AppId: $($app.appId)  SP ObjectId: $($sp.id)  Tenant: $tenant"
```

Bewaar `$secret` (enkel nu zichtbaar). **Voeg geen API-rechten toe** en geef geen admin consent.

### 2. Enkel mailen vanuit matchtracker@ (Exchange Online)

```powershell
Connect-ExchangeOnline
New-ServicePrincipal -AppId $app.appId -ObjectId $sp.id -DisplayName "Match Tracker aanmelden"
New-ManagementScope -Name "Match Tracker mailbox" -RecipientRestrictionFilter "PrimarySmtpAddress -eq 'matchtracker@bpitconsulting.be'"
New-ManagementRoleAssignment -App $app.appId -Role "Application Mail.Send" -CustomResourceScope "Match Tracker mailbox"
# controle: matchtracker@ = True, een andere mailbox = False
Test-ServicePrincipalAuthorization -Identity $app.appId -Resource matchtracker@bpitconsulting.be
Test-ServicePrincipalAuthorization -Identity $app.appId -Resource hello@bpitconsulting.be
```

Het kan 30 minuten tot 2 uur duren voor de rechten actief zijn.

### 3. Function App (Flex Consumption, West-Europa)

Kies een unieke naam, bv. met je initialen of een paar cijfers.

```powershell
$rg = "rg-matchtracker"; $loc = "westeurope"; $st = "stmatchtracker123"; $fn = "func-matchtracker-123"
az group create -n $rg -l $loc
az storage account create -n $st -g $rg -l $loc --sku Standard_LRS --allow-blob-public-access false
az functionapp create -g $rg -n $fn --storage-account $st --flexconsumption-location $loc --runtime node --runtime-version 22
az functionapp config appsettings set -g $rg -n $fn --settings `
  TENANT_ID=$tenant CLIENT_ID=$($app.appId) CLIENT_SECRET=$secret `
  MAIL_SENDER=matchtracker@bpitconsulting.be MAIL_RECIPIENT=hello@bpitconsulting.be `
  ALLOWED_ORIGINS=https://matchtracker.bpitconsulting.be
az functionapp cors add -g $rg -n $fn --allowed-origins https://matchtracker.bpitconsulting.be
```

Liever het geheim in Key Vault: zet `CLIENT_SECRET` dan als Key Vault-referentie (`@Microsoft.KeyVault(SecretUri=...)`) en geef de Function een managed identity met leesrecht.

### 4. Publiceren

Met de Azure Functions Core Tools (`winget install Microsoft.Azure.FunctionsCoreTools`, daarna een nieuw PowerShell-venster):

```powershell
cd api
npm install
func azure functionapp publish $fn
```

Of zonder Core Tools, als zip via de Azure CLI. Gebruik `tar` en **niet** `Compress-Archive`: Windows PowerShell 5.1 zet backslashes in de paden, waardoor de Function (op Linux) haar code niet vindt en de lijst met functies leeg blijft.

```powershell
cd api
npm install --omit=dev
tar -a -c -f ..\api.zip host.json package.json src node_modules
az functionapp deployment source config-zip -g $rg -n $fn --src ..\api.zip
Remove-Item ..\api.zip
```

Controle (toont de functie `aanmelden` en haar adres):

```powershell
az functionapp function list -g $rg -n $fn --query "[].{naam:name, adres:invokeUrlTemplate}" -o table
```

Bij een nieuw abonnement eerst eenmalig de diensten activeren, anders volgt een misleidende fout *SubscriptionNotFound*:

```powershell
az provider register --namespace Microsoft.Storage
az provider register --namespace Microsoft.Web
az provider register --namespace Microsoft.Insights
az provider register --namespace Microsoft.OperationalInsights
```

### 5. De pagina koppelen

Zet in `aanmelden.html` het adres van de Function:

```js
const API_URL = 'https://<defaultHostName>/api/aanmelden';
```

Commit en push; GitHub Pages publiceert de pagina opnieuw.

### 6. Testen

Vul het formulier in op <https://matchtracker.bpitconsulting.be/aanmelden.html>. Of via PowerShell:

```powershell
$body = @{ name="Test"; email="test@example.com"; club="Testclub"; website="www.example.com"; consent=$true } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "https://<defaultHostName>/api/aanmelden" -Body $body -ContentType "application/json" -Headers @{ Origin = "https://matchtracker.bpitconsulting.be" }
```

Logboek bekijken: Azure-portaal → de Function App → *Log stream*, of Application Insights.

## Onderhoud

- **Geheim vernieuwen** voor het na 1 jaar vervalt: `az ad app credential reset --id <appId> --years 1`, en de nieuwe waarde in `CLIENT_SECRET` zetten.
- **Andere afzender of ontvanger**: pas `MAIL_SENDER` (en de management scope) of `MAIL_RECIPIENT` aan.
- **Kosten**: Flex Consumption rekent per uitvoering; een handvol aanmeldingen valt ruim binnen de gratis hoeveelheid. Het opslagaccount kost enkele cent per maand.
