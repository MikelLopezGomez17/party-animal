#!/usr/bin/env bash
# CoCo Party: deja listo el proyecto de Google Cloud. Se ejecuta una vez en Cloud Shell (https://shell.cloud.google.com), con la cuenta
# dueña del proyecto y con el plan Blaze ya activado. Se puede repetir sin miedo: lo que ya está hecho se salta.
# No crea ninguna contraseña ni llave: GitHub entra con un permiso que Google comprueba cada vez y que solo vale para este repositorio (ramas main y pruebas).
set -euo pipefail
P=${PROYECTO:-party-animal-23df5}; REPO=${REPO:-mikellopezgomez17/party-animal}; REGION=europe-west1
paso() { printf '\n\033[1m— %s\033[0m\n' "$1"; }
gcloud config set project "$P" --quiet 2>/dev/null
N=$(gcloud projects describe "$P" --format='value(projectNumber)')

paso "1 de 6 · Comprobando el plan"
if [ "$(gcloud billing projects describe "$P" --format='value(billingEnabled)')" != "True" ]; then
  echo "El proyecto aún no tiene el plan Blaze. Actívalo en https://console.firebase.google.com/project/$P/usage/details y vuelve a ejecutar esto."; exit 1
fi

paso "2 de 6 · Encendiendo lo que hace falta (tarda un par de minutos)"
gcloud services enable cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com eventarc.googleapis.com \
  pubsub.googleapis.com cloudscheduler.googleapis.com firebasehosting.googleapis.com firebasedatabase.googleapis.com identitytoolkit.googleapis.com \
  androidpublisher.googleapis.com cloudbilling.googleapis.com billingbudgets.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  firebaseextensions.googleapis.com cloudresourcemanager.googleapis.com --quiet

usuario() { gcloud iam service-accounts describe "$1@$P.iam.gserviceaccount.com" >/dev/null 2>&1 || gcloud iam service-accounts create "$1" --display-name="$2" --quiet; }
# Un usuario recién creado tarda unos segundos en existir para todo Google
da() { for i in 1 2 3 4 5 6; do gcloud projects add-iam-policy-binding "$P" --member="$1" --role="$2" --condition=None --quiet >/dev/null 2>&1 && return; sleep 5; done; echo "No se ha podido dar $2 a $1"; exit 1; }

paso "3 de 6 · El usuario del servidor (solo puede lo justo)"
usuario coco-servidor "CoCo Party: servidor"
S="serviceAccount:coco-servidor@$P.iam.gserviceaccount.com"
# datos, borrar cuentas, recibir avisos y, si el gasto se dispara, desconectar la tarjeta de este proyecto
for r in roles/firebasedatabase.admin roles/firebaseauth.admin roles/eventarc.eventReceiver roles/run.invoker roles/logging.logWriter roles/billing.projectManager; do da "$S" $r; done

# quien construye el servidor por dentro (en los proyectos nuevos no siempre trae el permiso puesto)
da "serviceAccount:$N-compute@developer.gserviceaccount.com" roles/cloudbuild.builds.builder

paso "4 de 6 · Los avisos de Google Play y del gasto"
for t in compras-play gasto; do gcloud pubsub topics describe $t >/dev/null 2>&1 || gcloud pubsub topics create $t --quiet; done
gcloud pubsub topics add-iam-policy-binding compras-play --member=serviceAccount:google-play-developer-notifications@system.gserviceaccount.com --role=roles/pubsub.publisher --quiet >/dev/null
gcloud beta services identity create --service=pubsub.googleapis.com --quiet >/dev/null 2>&1 || true
da "serviceAccount:service-$N@gcp-sa-pubsub.iam.gserviceaccount.com" roles/iam.serviceAccountTokenCreator

paso "5 de 6 · El permiso para que GitHub suba las versiones"
usuario coco-subidas "CoCo Party: subidas desde GitHub"
G="serviceAccount:coco-subidas@$P.iam.gserviceaccount.com"
for r in roles/firebase.admin roles/cloudfunctions.admin roles/run.admin roles/artifactregistry.admin roles/cloudscheduler.admin roles/eventarc.admin roles/pubsub.admin roles/iam.serviceAccountUser roles/serviceusage.serviceUsageConsumer; do da "$G" $r; done
gcloud iam workload-identity-pools describe github --location=global >/dev/null 2>&1 || gcloud iam workload-identity-pools create github --location=global --display-name=GitHub --quiet
COND="assertion.repository=='$REPO' && assertion.ref in ['refs/heads/main', 'refs/heads/pruebas']"
if gcloud iam workload-identity-pools providers describe coco --location=global --workload-identity-pool=github >/dev/null 2>&1; then
  gcloud iam workload-identity-pools providers update-oidc coco --location=global --workload-identity-pool=github --attribute-condition="$COND" --quiet
else
  gcloud iam workload-identity-pools providers create-oidc coco --location=global --workload-identity-pool=github --issuer-uri=https://token.actions.githubusercontent.com \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" --attribute-condition="$COND" --quiet
fi
gcloud iam service-accounts add-iam-policy-binding "coco-subidas@$P.iam.gserviceaccount.com" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" --quiet >/dev/null

paso "6 de 6 · El tope de gasto: aviso al 50 % y corte al llegar a ${TOPE:-20} €"
CTA=$(gcloud billing projects describe "$P" --format='value(billingAccountName)' | sed 's#billingAccounts/##')
if gcloud billing budgets list --billing-account="$CTA" --format='value(displayName)' 2>/dev/null | grep -qx 'CoCo Party'; then echo "Ya estaba puesto"
else gcloud billing budgets create --billing-account="$CTA" --display-name='CoCo Party' --budget-amount="${TOPE:-20}" --filter-projects="projects/$N" \
  --threshold-rule=percent=0.5 --threshold-rule=percent=1.0 --notifications-rule-pubsub-topic="projects/$P/topics/gasto" --quiet >/dev/null && echo "Puesto"; fi

printf '\n\033[1mTodo listo.\033[0m Copia estas dos líneas y pásaselas a Claude (no son secretas):\n\n  proyecto: %s · número: %s\n  usuario del servidor: coco-servidor@%s.iam.gserviceaccount.com\n\n' "$P" "$N" "$P"
