#!/usr/bin/env sh
set -eu

kubectl delete -f k8s/frontend.yaml --ignore-not-found=true
kubectl delete -f k8s/api-gateway.yaml --ignore-not-found=true
kubectl delete -f k8s/services.yaml --ignore-not-found=true
kubectl delete -f k8s/postgres.yaml --ignore-not-found=true
kubectl delete -f k8s/secrets.yaml --ignore-not-found=true
kubectl delete -f k8s/configmap.yaml --ignore-not-found=true
kubectl delete -f k8s/namespace.yaml --ignore-not-found=true
