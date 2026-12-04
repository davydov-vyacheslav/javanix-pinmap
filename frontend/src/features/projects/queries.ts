import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { ApiError } from '../../api/problems'
import type { components } from '../../api/schema'

export type Project = components['schemas']['Project']
export type ProjectColor = components['schemas']['ProjectColor']
export type ProjectWithPins = components['schemas']['ProjectWithPins']
export type Pin = components['schemas']['Pin']
export type PinInput = components['schemas']['PinInput']
export type Connection = components['schemas']['Connection']
export type ConnectionInput = components['schemas']['ConnectionInput']
export type ShareLink = components['schemas']['ShareLink']

export const PROJECTS_KEY = ['projects'] as const
export const projectKey = (id: string) => ['project', id] as const
export const shareKey = (id: string) => ['share', id] as const
export const sharedKey = (token: string) => ['shared', token] as const

/** The body of a successful answer, or the thrown problem. */
function ok<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (result.data === undefined) throw new ApiError(result.error, result.response.status)
  return result.data
}

export function useProjects() {
  return useQuery({
    queryKey: PROJECTS_KEY,
    queryFn: async () => ok(await api.GET('/api/v1/projects')),
  })
}

export function useProject(id: string) {
  return useQuery({
    queryKey: projectKey(id),
    queryFn: async () => ok(await api.GET('/api/v1/projects/{projectId}', { params: { path: { projectId: id } } })),
  })
}

/** PUT /projects/{id}: creates with a client id, or renames. */
export function useUpsertProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { id: string; name: string; description?: string | null; color?: ProjectColor }) =>
      ok(
        await api.PUT('/api/v1/projects/{projectId}', {
          params: { path: { projectId: v.id } },
          body: { name: v.name, description: v.description ?? null, color: v.color },
        }),
      ),
    onSuccess: (project) => {
      void qc.invalidateQueries({ queryKey: PROJECTS_KEY })
      void qc.invalidateQueries({ queryKey: projectKey(project.id) })
    },
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await api.DELETE('/api/v1/projects/{projectId}', {
        params: { path: { projectId: id } },
      })
      if (!response.ok) throw new ApiError(error, response.status)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PROJECTS_KEY }),
  })
}

export function useCloneProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { id: string; newProjectId: string; name?: string }) =>
      ok(
        await api.POST('/api/v1/projects/{projectId}/clone', {
          params: { path: { projectId: v.id } },
          body: { newProjectId: v.newProjectId, name: v.name },
        }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: PROJECTS_KEY }),
  })
}

/** After a change of the pins or the connections the project is read again; the list shows the pin count. */
function refresh(qc: ReturnType<typeof useQueryClient>, projectId: string) {
  void qc.invalidateQueries({ queryKey: projectKey(projectId) })
  void qc.invalidateQueries({ queryKey: PROJECTS_KEY })
}

/** PUT /projects/{id}/pins/{pinId}: creates a pin, or changes its place. */
export function useUpsertPin(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { pinId: string; input: PinInput }) =>
      ok(
        await api.PUT('/api/v1/projects/{projectId}/pins/{pinId}', {
          params: { path: { projectId, pinId: v.pinId } },
          body: v.input,
        }),
      ),
    onSuccess: () => refresh(qc, projectId),
  })
}

/** DELETE a pin that has at most one connection; the server deletes that connection with it. */
export function useDeletePin(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (pinId: string) => {
      const { error, response } = await api.DELETE('/api/v1/projects/{projectId}/pins/{pinId}', {
        params: { path: { projectId, pinId } },
      })
      if (!response.ok) throw new ApiError(error, response.status)
    },
    onSuccess: () => refresh(qc, projectId),
  })
}

/** PUT /projects/{id}/connections/{connectionId}: creates a connection between two pins, or changes its mode. */
export function useUpsertConnection(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { connectionId: string; input: ConnectionInput }) =>
      ok(
        await api.PUT('/api/v1/projects/{projectId}/connections/{connectionId}', {
          params: { path: { projectId, connectionId: v.connectionId } },
          body: v.input,
        }),
      ),
    onSuccess: () => refresh(qc, projectId),
  })
}

/** DELETE a connection; both pins stay. */
export function useDeleteConnection(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (connectionId: string) => {
      const { error, response } = await api.DELETE('/api/v1/projects/{projectId}/connections/{connectionId}', {
        params: { path: { projectId, connectionId } },
      })
      if (!response.ok) throw new ApiError(error, response.status)
    },
    onSuccess: () => refresh(qc, projectId),
  })
}

/**
 * Records in the caches that a project has, or no longer has, an active share link, so that the badge in the lists follows the
 * share dialog at once, and then asks the server for the truth (the flag is written there, with the link).
 */
export function markShared(qc: QueryClient, projectId: string, shared: boolean) {
  qc.setQueryData<Project[]>(PROJECTS_KEY, (list) => list?.map((p) => (p.id === projectId ? { ...p, shared } : p)))
  qc.setQueryData<ProjectWithPins>(projectKey(projectId), (read) =>
    read ? { ...read, project: { ...read.project, shared } } : read,
  )
  void qc.invalidateQueries({ queryKey: PROJECTS_KEY })
  void qc.invalidateQueries({ queryKey: projectKey(projectId) })
}
