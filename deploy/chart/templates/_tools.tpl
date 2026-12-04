{{/*
  Helpers for the tiles nginx and the ops Jobs. The tiles pods must not carry the labels of the app pods
  (app.kubernetes.io/name = chart name): the app Service selects by them. They get their own name label.
*/}}

{{- define "pinmap.tilesName" -}}
{{ include "portal-lib.name" . }}-tiles
{{- end }}

{{/* labels of a part (tiles, geonames, tiles-load): dict "context" <root .> "part" <string> */}}
{{- define "pinmap.partLabels" -}}
app.kubernetes.io/name: {{ .context.Chart.Name }}-{{ .part }}
app.kubernetes.io/instance: {{ .context.Release.Name }}
app.kubernetes.io/part-of: {{ .context.Chart.Name }}
app.kubernetes.io/version: {{ .context.Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .context.Release.Service }}
{{- end }}

{{- define "pinmap.partSelector" -}}
app.kubernetes.io/name: {{ .context.Chart.Name }}-{{ .part }}
app.kubernetes.io/instance: {{ .context.Release.Name }}
{{- end }}

{{- define "pinmap.toolsImage" -}}
{{ .Values.tools.image.repository }}:{{ .Values.tools.image.tag | default .Chart.AppVersion }}
{{- end }}

{{/* the database login as files /secrets/db/username and /secrets/db/password (pgpass.sh builds PGPASSFILE from them) */}}
{{- define "pinmap.dbSecretVolume" -}}
- name: db
  secret:
    secretName: {{ .Values.database.existingSecret }}
    defaultMode: 288
    items:
      - {key: username, path: username}
      - {key: password, path: password}
{{- end }}

{{/* hardened pod-level and container-level settings of the Job pods and the tiles pod (uid 10001, as the app) */}}
{{- define "pinmap.podSecurityContext" -}}
runAsNonRoot: true
runAsUser: 10001
runAsGroup: 10001
fsGroup: 10001
seccompProfile:
  type: RuntimeDefault
{{- end }}

{{- define "pinmap.containerSecurityContext" -}}
allowPrivilegeEscalation: false
readOnlyRootFilesystem: true
capabilities:
  drop: [ALL]
{{- end }}

{{/* the pod spec of a tools Job: dict "context" <root .> "part" <string> "script" <path> "env" <yaml list> "resources" <map> "mounts" <yaml list> "volumes" <yaml list> */}}
{{- define "pinmap.toolsPod" -}}
metadata:
  labels:
    {{- include "pinmap.partLabels" (dict "context" .context "part" .part) | nindent 4 }}
spec:
  restartPolicy: Never
  automountServiceAccountToken: false
  securityContext:
    {{- include "pinmap.podSecurityContext" . | nindent 4 }}
  containers:
    - name: {{ .part }}
      image: {{ include "pinmap.toolsImage" .context | quote }}
      imagePullPolicy: {{ .context.Values.tools.image.pullPolicy | default "IfNotPresent" }}
      command: [{{ .script | quote }}]
      env:
        {{- .env | nindent 8 }}
        {{- /* retries and timeouts of every download (net.sh) */}}
        {{- with .context.Values.tools.network }}
        - {name: NET_RETRIES, value: {{ .retries | toString | quote }}}
        - {name: NET_RETRY_DELAY, value: {{ .retryDelaySeconds | toString | quote }}}
        - {name: NET_CONNECT_TIMEOUT, value: {{ .connectTimeoutSeconds | toString | quote }}}
        - {name: NET_MAX_TIME, value: {{ .maxTimeSeconds | toString | quote }}}
        {{- end }}
      resources:
        {{- toYaml .resources | nindent 8 }}
      securityContext:
        {{- include "pinmap.containerSecurityContext" . | nindent 8 }}
      volumeMounts:
        - name: tmp
          mountPath: /tmp
        {{- with .mounts }}
        {{- . | nindent 8 }}
        {{- end }}
  volumes:
    - name: tmp
      emptyDir:
        sizeLimit: 1Gi
    {{- with .volumes }}
    {{- . | nindent 4 }}
    {{- end }}
{{- end }}
