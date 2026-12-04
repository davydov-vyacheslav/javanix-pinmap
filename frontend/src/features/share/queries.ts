import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { ApiError } from '../../api/problems'
import {
  markShared,
  PROJECTS_KEY,
  shareKey,
  sharedKey,
  type Project,
  type ProjectWithPins,
  type ShareLink,
} from '../projects/queries'

/** The active share link of a project, or null when it is not shared. */
export function useShareLink(projectId: string) {
  return useQuery({
    queryKey: shareKey(projectId),
    queryFn: async (): Promise<ShareLink | null> => {
      const { data, error, response } = await api.GET('/api/v1/projects/{projectId}/share', {
        params: { path: { projectId } },
      })
      if (response.status === 404) return null
      if (!data) throw new ApiError(error, response.status)
      return data
    },
  })
}

export function useCreateShare(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (): Promise<ShareLink> => {
      const { data, error, response } = await api.PUT('/api/v1/projects/{projectId}/share', {
        params: { path: { projectId } },
      })
      if (!data) throw new ApiError(error, response.status)
      return data
    },
    onSuccess: (link) => {
      qc.setQueryData(shareKey(projectId), link)
      markShared(qc, projectId, true)
    },
  })
}

export function useRevokeShare(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { error, response } = await api.DELETE('/api/v1/projects/{projectId}/share', {
        params: { path: { projectId } },
      })
      if (!response.ok) throw new ApiError(error, response.status)
    },
    onSuccess: () => {
      qc.setQueryData(shareKey(projectId), null)
      markShared(qc, projectId, false)
    },
  })
}

/** A project read through its share token, no sign-in; null when the link is unknown or revoked. */
export function useSharedProject(token: string) {
  return useQuery({
    queryKey: sharedKey(token),
    queryFn: async (): Promise<ProjectWithPins | null> => {
      const { data, error, response } = await api.GET('/api/v1/shared/{token}', { params: { path: { token } } })
      if (response.status === 404) return null
      if (!data) throw new ApiError(error, response.status)
      return data
    },
  })
}

export function useCloneShared(token: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { newProjectId: string; name?: string }): Promise<Project> => {
      const { data, error, response } = await api.POST('/api/v1/shared/{token}/clone', {
        params: { path: { token } },
        body: v,
      })
      if (!data) throw new ApiError(error, response.status)
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: PROJECTS_KEY }),
  })
}
