#!/usr/bin/env sh
set -eu

command -v minikube >/dev/null 2>&1 || {
  echo "minikube is not installed or not on PATH"
  exit 1
}

command -v kubectl >/dev/null 2>&1 || {
  echo "kubectl is not installed or not on PATH"
  exit 1
}

if ! minikube status >/dev/null 2>&1; then
  minikube start
fi

eval "$(minikube docker-env)"

docker build -t bugtrack/auth-service:0.1.0 services/auth-service
docker build -t bugtrack/project-service:0.1.0 services/project-service
docker build -t bugtrack/ticket-service:0.1.0 services/ticket-service
docker build -t bugtrack/comment-service:0.1.0 services/comment-service
docker build -t bugtrack/api-gateway:0.1.0 services/api-gateway
docker build -t bugtrack/frontend:0.1.0 frontend

kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/services.yaml
kubectl apply -f k8s/api-gateway.yaml
kubectl apply -f k8s/frontend.yaml

kubectl rollout status statefulset/postgres -n bugtrack --timeout=180s
kubectl rollout status deployment/auth-service -n bugtrack --timeout=180s
kubectl rollout status deployment/project-service -n bugtrack --timeout=180s
kubectl rollout status deployment/ticket-service -n bugtrack --timeout=180s
kubectl rollout status deployment/comment-service -n bugtrack --timeout=180s
kubectl rollout status deployment/api-gateway -n bugtrack --timeout=180s
kubectl rollout status deployment/frontend -n bugtrack --timeout=180s

echo ""
echo "Deployment complete."
echo ""
echo "With the Minikube Docker driver, each service URL command keeps a tunnel open."
echo "Run the command you need in a separate terminal and keep that terminal running:"
echo "  minikube service frontend -n bugtrack --url"
echo "  minikube service api-gateway -n bugtrack --url"
